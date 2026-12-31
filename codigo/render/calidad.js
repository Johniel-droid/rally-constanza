import { verMontones } from '../mundo/bandas.js';
import * as T from 'three';
import { placeCam } from '../camara/camara.js';
import { D, EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, clamp, coarse, max, min } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { clima } from './clima.js';
import { R, S, cam, sun } from './escena.js';
import { gravaT, roadM } from './materiales.js';
import { clod, conf, drop, dust, fire } from './particulas.js';
import { dibujar } from './postproceso.js';
import { size } from './tamano.js';

/* ── calidad gráfica: se mide el equipo al cargar y se ajusta sola ── */
export const CAL = [
  { n: 'Alta', pr: 1.5, fx: 1, sh: 2048, far: 1, ye: 1 },
  { n: 'Media', pr: 1, fx: 1, sh: 1536, far: 0.85, ye: 0.9 },
  { n: 'Fluida', pr: 1, fx: 0, sh: 1024, far: 0.68, ye: 0.75 },
  { n: 'Ligera', pr: 0.8, fx: 0, sh: 1024, far: 0.5, ye: 0.55 },
  { n: 'Mínima', pr: 0.62, fx: 0, sh: 768, far: 0.4, ye: 0 },
];
/* la pantalla de un celular tiene muchos más puntos por centímetro: ahí la nitidez se reparte distinto */
if (coarse) [1.9, 1.55, 1.3, 1.05, 0.8].forEach((v, i) => (CAL[i].pr = v));
const FX0 = EST.FX;
export let cal = -1;
export const calidad = (q) => {
  q = clamp(q, 0, 4);
  if (q === cal) return;
  const c = CAL[q],
    fx = c.fx ? FX0 : null,
    muda = fx !== EST.FX;
  cal = q;
  EST.FX = fx;
  EST.prB = min(devicePixelRatio || 1, c.pr);
  if (sun.shadow.mapSize.x !== c.sh && !(coarse && c.sh > 1024)) {
    sun.shadow.mapSize.set(c.sh, c.sh);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  {
    EST.SR = coarse || q > 0 ? 30 : 38;
    const v = sun.shadow.camera;
    if (v.right !== EST.SR) {
      v.left = v.bottom = -EST.SR;
      v.right = v.top = EST.SR;
      v.updateProjectionMatrix();
    }
    for (const [m, t] of [[roadM, gravaT]]) {
      const z = q < 2 ? t.normalMap : null;
      if (m.normalMap !== z) {
        m.normalMap = z;
        m.needsUpdate = true;
      }
    }
  }
  if (muda) {
    R.shadowMap.type = q < 1 ? T.PCFSoftShadowMap : T.PCFShadowMap;
    R.toneMapping = EST.FX ? T.NoToneMapping : T.ACESFilmicToneMapping;
    $('vig').hidden = !!EST.FX || q > 2;
    S.traverse((o) => {
      if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true));
    });
    for (const p of [dust, clod, fire, drop, conf]) p.m.material.uniforms.g.value = EST.FX ? 1 : 0;
    if (clima) clima.material.uniforms.g.value = EST.FX ? 1 : 0;
  }
  if (TH) {
    S.fog.far = TH.fogD[1] * c.far;
    S.fog.near = TH.fogD[0] * c.far;
  }
  size();
};
const _fr = new T.Frustum();
const _pm = new T.Matrix4();
const _s2 = new T.Sphere();
/* `ojo` es la cámara que mira: la de siempre o la del retrovisor */
export const ver = (todo, ojo = cam) => {
  const c = CAL[max(0, cal)],
    f = ojo === cam ? S.fog.far + 15 : min(ojo.far, S.fog.far + 15);
  ojo.updateMatrixWorld();
  _fr.setFromProjectionMatrix(
    _pm.multiplyMatrices(ojo.projectionMatrix, ojo.matrixWorldInverse.copy(ojo.matrixWorld).invert()),
  );
  const p = ojo.position,
    q = sun.target.position;
  const ve = (e, alc, som) => {
      const d = e.center.distanceTo(p) - e.radius;
      if (todo) return true;
      if (d >= (alc < 100 ? alc * c.ye : min(f, alc * (c.far * 0.6 + 0.4)))) return false;
      if (d <= 12) return true;
      _s2.copy(e);
      if (som) _s2.radius += 9; // lo que está fuera de cuadro puede echar su sombra dentro
      return _fr.intersectsSphere(_s2);
    },
    da = (e) => todo || e.center.distanceTo(q) - e.radius < EST.SR * 1.15;
  for (const b2 of EST.bands) {
    const v = ve(b2.s, b2.mx, b2.cs.length);
    b2.o.visible = v;
    if (v && b2.cs.length) {
      const z = da(b2.s);
      if (z !== b2.on) {
        b2.on = z;
        for (const m of b2.cs) m.castShadow = z;
      }
    }
  }
  verMontones(ve, da);
};
/* sube todo a la gráfica antes de empezar, para que no dé tirones al avanzar */
const _px = new Uint8Array(4);
const fin3 = () => {
  const g = R.getContext();
  g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, _px);
};
export const precalentar = () => {
  ver(true);
  for (const q of EST.bands) for (const m of q.cs) m.castShadow = true;
  R.setSize(64, 64, false);
  if (EST.FX) EST.FX.size(64, 64);
  dibujar();
  fin3();
  for (const q of EST.bands) q.on = null;
  size();
  ver();
};
export const medir = () => {
  if (sv.cal >= 0) {
    calidad(sv.cal);
    return;
  }
  calidad(sv.aut2 ?? (coarse ? 2 : 1));
  for (;;) {
    placeCam(1);
    cam.fov = 60;
    cam.updateProjectionMatrix();
    ver();
    for (let i = 0; i < 3; i++) dibujar();
    fin3();
    // la gráfica de un celular arranca a media marcha para ahorrar batería: se cuenta la mejor de tres tandas
    let ms = 1e3;
    for (let k = coarse ? 3 : 1; k--;) {
      const t0 = performance.now();
      for (let i = 0; i < 6; i++) dibujar();
      fin3();
      ms = min(ms, (performance.now() - t0) / 6);
    }
    rally.ms = ms;
    const tope = coarse ? 11 : 7.5;
    if (ms > tope && cal < 4 && !D.fijo) calidad(ms > tope * 2.3 ? min(4, cal + 2) : cal + 1);
    else break;
  }
  sv.aut2 = cal;
  save();
};
/* holgado: segundos con todo al máximo y sin perder cuadros. techo: la mejor calidad que ya no aguantó, más uno */
export const MARGEN = { holgado: 0, techo: 0 };
/* si la carrera anterior fue sobrada, la siguiente empieza un nivel mejor. Nunca a mitad de carrera: subir da un tirón */
export const subirSiSobra = () => {
  if (sv.cal != null || MARGEN.holgado < 40 || cal <= MARGEN.techo || cal < 1) return;
  MARGEN.holgado = 0;
  calidad(cal - 1);
  sv.aut2 = cal;
  save();
};
