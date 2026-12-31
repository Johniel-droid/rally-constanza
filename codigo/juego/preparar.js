import { DANO, DT, fresh, recolocar } from '../fisica/base.js';
import { step } from '../fisica/carro.js';
import { bot } from '../fisica/piloto.js';
import { textoGo } from '../interfaz/arrancar.js';
import { ficha } from '../interfaz/ficha.js';
import { pintarMini } from '../interfaz/mapa.js';
import { ancha, claveP } from './garaje.js';
import { cieloDe } from './normas.js';
import { VER } from './duelo.js';
import { aBytes, aGrabacion, b64, de64, vigente } from './reto_datos.js';
import { fogL, fogatas } from '../mundo/lugares.js';
import { mundo, reflejos } from '../mundo/mundo.js';
import { DIA, deHoy } from '../datos/tramos.js';
import { EST } from '../nucleo/estado.js';
import { foto } from '../nucleo/foto.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, max } from '../nucleo/mate.js';
import { cuaderno } from '../pistas/notas.js';
import { SP, ST, START, TH, cargarTrazo, near } from '../pistas/pista.js';
import { PISTA } from '../pistas/trazador.js';
import { CAL, cal, medir, precalentar } from '../render/calidad.js';
import { armarClima, borrarHuella, huellaM } from '../render/clima.js';
import { S, col, sun } from '../render/escena.js';
import { BM, PINTAS, REBOTE } from '../vehiculos/pintura.js';

/* tiempos de medalla: los marca un piloto automático en cada tramo */
let cal0 = 0;
export let oroP = [];
export const ritmoG = () => {
  const r = vigente() || sv.t[ST.id];
  if (!r || !r.rec) return EST.oroS;
  if (EST.recS) return EST.recS;
  let i = START;
  return (EST.recS = r.rec.map((f) => {
    const n = near(f[0], f[2], i, 45);
    i = n.i;
    return n.s;
  }));
};
/* si el piloto de oro choca o pide ayuda, prueba con un ritmo algo menor y vale la vuelta más rápida */
const correrOro = () => {
  let m = null;
  for (const ritmo of [1, 0.975, 0.95]) {
    const r = vueltaOro(ritmo);
    if (!m || r.t < m.t) m = { ...r, P: oroP, R: EST.oroR, S: EST.oroS };
    if (r.limpia) break;
  }
  [oroP, EST.oroR, EST.oroS] = [m.P, m.R, m.S];
  return m.t;
};
const vueltaOro = (ritmo) => {
  const q = fresh(START, 0, {}),
    P = SP();
  oroP = [];
  EST.oroR = [];
  EST.oroS = [];
  const no = DANO.no;
  DANO.real = DANO.no = false;
  let s = 0,
    limpia = true;
  while (q.s < EST.FIN && s < 400) {
    if (oroP.length < 3 && q.s > P[oroP.length]) oroP.push(s);
    if (EST.oroR.length <= (s * 10) / 0.99 + 1e-6) {
      EST.oroR.push(foto(q));
      EST.oroS.push(q.s);
    }
    step(q, bot(q, ritmo));
    if (q.golpes.some((g) => g.vi > 6)) limpia = false;
    q.golpes.length = 0;
    if (q.pide) {
      q.pide = limpia = false;
      recolocar(q);
      s += 5;
    }
    s += DT;
  }
  DANO.real = sv.dano === 'real';
  DANO.no = no;
  return { t: s * 0.99, limpia };
};
/* la vuelta de oro se corre una sola vez por tramo y versión; después se lee de lo guardado, junto con su fantasma */
const CAJON = 'rally-oro';
const LLENO = 60; // tramos que se recuerdan
const cajon = () => {
  try {
    const c = JSON.parse(localStorage.getItem(CAJON));
    if (c && c.v === VER && c.m && typeof c.m === 'object') return c;
  } catch (e) {}
  return { v: VER, m: {} };
};
const leerOro = () => {
  const q = cajon().m[ST.id];
  try {
    if (!q || !(q.t > 5) || !Array.isArray(q.p) || q.p.length !== 3 || typeof q.b !== 'string') return 0;
    const rec = aGrabacion(de64(q.b));
    let i = START;
    EST.oroS = rec.map((f) => {
      const n = near(f[0], f[2], i, 45);
      i = n.i;
      return n.s;
    });
    EST.oroR = rec;
    oroP = q.p;
    return q.t;
  } catch (e) {
    return 0;
  }
};
const guardarOro = (t) => {
  try {
    const c = cajon(),
      k = Object.keys(c.m);
    if (k.length >= LLENO) delete c.m[k[0]];
    c.m[ST.id] = { t, p: oroP, b: b64(aBytes(EST.oroR)) };
    localStorage.setItem(CAJON, JSON.stringify(c));
  } catch (e) {} // sin espacio: se vuelve a correr la próxima vez
};
const cronometrar = () => {
  let t = leerOro();
  if (!t) guardarOro((t = correrOro()));
  return t;
};
/* `luego`: la carrera va a calentar todo con los carros puestos; no hace falta hacerlo dos veces */
export function preparar(i, luego) {
  sv.stage = i;
  save();
  PISTA.ancha = ancha() ? 1 : 0;
  EST.pistaK = claveP();
  EST.pistaT = i;
  const cielo = cieloDe();
  cargarTrazo({
    ...EST.STAGES[i],
    cielo,
    id: EST.STAGES[i].id + (PISTA.ancha ? '-ancha' : '') + (cielo ? '-' + cielo : ''),
  });
  reflejos();
  armarClima();
  for (const k in BM) {
    BM[k].envMap = EST.env;
    BM[k].envMapIntensity = k === 'c' || k === 'i' ? 0.35 : k === 'm' ? 1.3 : k === 'v' ? 0.9 : 0.7;
    BM[k].needsUpdate = true;
  }
  REBOTE.value = TH.night ? 0.08 : 0.42;
  for (const o of PINTAS) o.g.envMap = o.gf.envMap = EST.env;
  mundo();
  cuaderno();
  {
    const c = CAL[max(0, cal)];
    S.fog.far = TH.fogD[1] * c.far;
    S.fog.near = TH.fogD[0] * c.far;
  }
  pintarMini();
  huellaM.uniforms.c.value.copy(col(TH.liso ? 0x0c0c0d : TH.road[3])).multiplyScalar(TH.night ? 0.12 : 0.38);
  if (!EST.FX) huellaM.uniforms.c.value.convertLinearToSRGB();
  borrarHuella();
  EST.oro = cronometrar();
  EST.b = fresh(START, 0);
  EST.riv = [];
  EST.state = 'menu';
  EST.camH = EST.b.h;
  EST.last = 0;
  sun.target.position.copy(EST.b.P);
  fogL.visible = fogatas.length > 0;
  if (!cal0) medir();
  cal0 = 1;
  if (!luego) precalentar();
  ficha();
}
export const cambiar = (i) => {
  EST.reto = null;
  if (!i) EST.STAGES[0] = deHoy(DIA); // un reto o una sala pudieron traer el de otra fecha
  $('go').disabled = $('race').disabled = true;
  $('go').firstElementChild.textContent = 'Preparando tramo…';
  document.querySelectorAll('.st').forEach((q, j) => q.setAttribute('aria-pressed', i === j));
  setTimeout(() => {
    preparar(i);
    $('go').disabled = $('race').disabled = false;
    textoGo();
  }, 40);
};
/* después de la meta cada carro se detiene en su puesto */
export const alto = (q) => {
  if (q.meta == null) {
    q.meta = [EST.b, ...EST.riv].filter((o) => o !== q && o.meta != null).length;
    q.lane = q.meta % 2 ? 1.8 : -1.8;
  }
  const d = EST.FIN + 64 - 6.5 * (q.meta >> 1) - q.s;
  return q.vel < 1.4 && d < 6
    ? { quieto: true }
    : { steer: bot(q).steer, gas: q.vel < 6 && d > 4 ? 0.5 : 0, brake: q.vel ** 2 / 11 > max(0.3, d) ? 1 : 0 };
};
