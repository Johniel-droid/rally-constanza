import { verMontones } from '../mundo/bandas.js';
import * as T from 'three';
import { placeCam } from '../camara/camara.js';
import { D, EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, clamp, coarse, max, min } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { clima } from './clima.js';
import { R, S, cam, sun } from './escena.js';
import { gravaT, roadM } from './materiales.js';
import { clod, conf, drop, dust, fire } from './particulas.js';
import { dibujar } from './postproceso.js';
import { size } from './tamano.js';
import { BAJO, anotar, claveEquipo, estimar } from './equipo.js';

/* ── calidad gráfica: se mide el equipo al cargar y se ajusta sola ── */
export const CAL = [
  { n: 'Alta', pr: 1.5, fx: 1, sh: 2048, far: 1, ye: 1, den: 1, lod: 60 },
  { n: 'Media', pr: 1, fx: 1, sh: 1536, far: 0.85, ye: 0.9, den: 1, lod: 40 },
  { n: 'Fluida', pr: 1, fx: 0, sh: 1024, far: 0.68, ye: 0.75, den: 0.85, lod: 26 },
  { n: 'Ligera', pr: 0.8, fx: 0, sh: 768, far: 0.5, ye: 0.55, den: 0.6, lod: 14 },
  { n: 'Mínima', pr: 0.62, fx: 0, sh: 0, far: 0.4, ye: 0, den: 0.4, lod: 7 },
];
/* solo para equipos sobrados: más nitidez, sombras finas y el paisaje entero */
const ALTA = CAL[0];
const LUJO = { n: 'Máxima', pr: coarse ? 2.6 : 2, fx: 1, sh: 4096, far: 1.15, ye: 1.3, den: 1, lod: 90 };
/* la pantalla de un celular tiene muchos más puntos por centímetro: ahí la nitidez se reparte distinto */
if (coarse) [1.9, 1.55, 1.3, 1.05, 0.8].forEach((v, i) => (CAL[i].pr = v));
const FX0 = EST.FX;
export let cal = -1;
let lujo = false;
/* el nivel puesto: 5 Máxima, 0 Alta … 4 Mínima. Para el resto del juego, Máxima es Alta con más de todo */
export const nivel = () => (lujo ? 5 : cal);
const puesto = (q = nivel()) => (q === 5 ? -1 : q);
export const peor = (n = 1) => clamp(puesto() + n, 0, 4);
export const mejor = () => (puesto() <= 0 ? 5 : puesto() - 1);
export const calidad = (q) => {
  const l = q === 5;
  q = l ? 0 : clamp(q, 0, 4);
  if (q === cal && l === lujo) return;
  lujo = l;
  CAL[0] = l ? LUJO : ALTA;
  const c = CAL[q],
    fx = c.fx ? FX0 : null,
    muda = fx !== EST.FX;
  cal = q;
  EST.FX = fx;
  EST.prB = min(devicePixelRatio || 1, c.pr);
  // en Mínima no hay mapa de sombras: cada carro lleva la suya pintada en el suelo (vehiculos/sombra.js)
  sun.castShadow = c.sh > 0;
  EST.den = c.den;
  EST.lod = c.lod;
  if (c.sh && sun.shadow.mapSize.x !== c.sh && !(coarse && c.sh > 1024)) {
    sun.shadow.mapSize.set(c.sh, c.sh);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  {
    EST.SR = l ? 46 : coarse || q > 0 ? 30 : 38;
    const v = sun.shadow.camera;
    if (v.right !== EST.SR) {
      v.left = v.bottom = -EST.SR;
      v.right = v.top = EST.SR;
      v.updateProjectionMatrix();
    }
    const z = q < 2 ? gravaT.normalMap : null;
    if (!BAJO && roadM.normalMap !== z) {
      roadM.normalMap = z;
      roadM.needsUpdate = true;
    }
  }
  if (EST.FX) EST.FX.muestras(q ? 2 : 4);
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
/* cuánto tarda la gráfica en dibujar un cuadro de los de verdad, en ms */
const costo = (tandas = 1, n = 6) => {
  let ms = 1e3;
  fin3();
  for (let k = tandas; k--;) {
    const t0 = performance.now();
    for (let i = 0; i < n; i++) dibujar();
    fin3();
    ms = min(ms, (performance.now() - t0) / n);
  }
  return ms;
};
const TOPE = coarse ? 11 : 7.5; // ms por cuadro en el menú; en carrera hay más que dibujar
/* ── AUTOMÁTICA ── empieza por lo que sugiere el equipo, mide, y baja o sube hasta donde aguante con holgura */
export const medir = (deNuevo) => {
  if (sv.cal != null) {
    calidad(sv.cal);
    return;
  }
  const k = claveEquipo(),
    visto = !deNuevo && sv.autK === k && sv.aut2 != null;
  calidad(visto ? sv.aut2 : estimar());
  // ya se midió este mismo equipo: se confía en eso, y si algo cambió se corrige en carrera
  if (visto) return;
  let subio = false;
  for (let v = 0; v < 8; v++) {
    placeCam(1);
    cam.fov = 60;
    cam.updateProjectionMatrix();
    ver();
    for (let i = 0; i < 3; i++) dibujar();
    // la gráfica de un celular arranca a media marcha para ahorrar batería: se cuenta la mejor de tres tandas
    const ms = (rally.ms = costo(coarse ? 3 : 1));
    if (D.fijo) break;
    if (ms > TOPE) {
      if (nivel() === 4) break;
      calidad(subio ? peor() : peor(ms > TOPE * 2.3 ? 2 : 1));
      if (subio) break; // el de arriba no aguantó: se queda en el anterior, que ya se midió
    } else if (ms < TOPE * 0.4 && nivel() !== 5) {
      subio = true;
      calidad(mejor());
    } else break;
  }
  anotar(nivel(), true);
};
/* holgado: segundos con todo al máximo y sin perder cuadros. techo: el mejor nivel que se puede intentar (-1 Máxima) */
export const MARGEN = { holgado: 0, techo: -1 };
/* no aguantó en carrera: un nivel menos, y no se vuelve a intentar este en la visita */
export const bajar = () => {
  MARGEN.techo = puesto() + 1;
  MARGEN.holgado = 0;
  calidad(peor());
  anotar(nivel());
};
/* si la carrera anterior fue sobrada, la siguiente prueba un nivel más. Nunca a mitad de carrera: subir da un tirón */
export const subirSiSobra = () => {
  EST.mitad = false;
  if (sv.cal != null || MARGEN.holgado < 40 || puesto() <= MARGEN.techo || D.hold) return;
  MARGEN.holgado = 0;
  calidad(mejor());
  for (let i = 0; i < 2; i++) dibujar();
  if (costo(1, 4) > TOPE) return bajar();
  anotar(nivel());
};
/* la pantalla va a 30 porque el equipo ahorra batería, no porque la gráfica no pueda: bajar la calidad no serviría de nada */
export const limitada = (paso) => costo(1, 3) < paso * 450;
