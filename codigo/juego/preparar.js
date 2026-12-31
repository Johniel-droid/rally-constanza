import { DANO, DT, fresh, recolocar } from '../fisica/base.js';
import { step } from '../fisica/carro.js';
import { bot } from '../fisica/piloto.js';
import { textoGo } from '../interfaz/arrancar.js';
import { ficha } from '../interfaz/ficha.js';
import { pintarMini } from '../interfaz/mapa.js';
import { ESP, ancha, claveP } from './garaje.js';
import { vigente } from './reto_datos.js';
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
const cronometrar = () => {
  const q = fresh(START, 0, EST.VEH ? { moto: 1, mm: 0, guia: 1 } : {}),
    P = SP();
  oroP = [];
  EST.oroR = [];
  EST.oroS = [];
  DANO.real = false;
  let s = 0;
  while (q.s < EST.FIN && s < 400) {
    if (oroP.length < 3 && q.s > P[oroP.length]) oroP.push(s);
    if (EST.oroR.length <= (s * 10) / 0.99 + 1e-6) {
      EST.oroR.push(foto(q));
      EST.oroS.push(q.s);
    }
    step(q, bot(q, 1));
    q.golpes.length = 0;
    if (q.pide) {
      q.pide = false;
      recolocar(q);
      s += 5;
    }
    s += DT;
  }
  DANO.real = sv.dano === 'real';
  return s * 0.99;
};
export function preparar(i) {
  sv.stage = i;
  save();
  PISTA.moto = EST.VEH;
  PISTA.ancha = ancha() ? 1 : 0;
  EST.pistaK = claveP();
  EST.pistaT = i;
  cargarTrazo({ ...EST.STAGES[i], id: EST.STAGES[i].id + (EST.VEH ? '-moto' : '') + (PISTA.ancha ? '-ancha' : '') });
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
  EST.b = fresh(START, 0, ESP());
  EST.riv = [];
  EST.state = 'menu';
  EST.camH = EST.b.h;
  EST.last = 0;
  sun.target.position.copy(EST.b.P);
  if (!cal0) medir();
  cal0 = 1;
  precalentar();
  ficha();
}
export const cambiar = (i) => {
  EST.reto = null;
  if (!i) EST.STAGES[0] = deHoy(EST.VEH, DIA); // un reto o una sala pudieron traer el de otra fecha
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
