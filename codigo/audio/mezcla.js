import { PASOS, RPM, muestraMotor, pedirMotor, tieneMotor } from './motores.js';
import { FS, GEN, MU, ar, cola, rz } from './sintesis.js';
import { sv } from '../nucleo/guardado.js';
import { VOL } from '../datos/ajustes.js';
import { callado } from '../nucleo/callado.js';
import { EST } from '../nucleo/estado.js';
import { BAJO } from '../render/equipo.js';
import { PI, clamp, coarse, cos, exp, min, sin, sqrt } from '../nucleo/mate.js';

// se generan de a poco, sin trabar la página
/* mezcla */
export let ac = null;
export let B = {};
export let AB = {};
export let VC = null;
export let LZ = {};
export let listo = false;
export const hora = () => ac.currentTime;
export const sua = (p, v, k = 0.05) => p.setTargetAtTime(v, hora(), k);
export const G = (v, ...d) => {
  const g = ac.createGain();
  g.gain.value = v;
  d.forEach((x) => g.connect(x));
  return g;
};
const lazar = (k, dst, rate = 1) => {
  const s = ac.createBufferSource();
  s.buffer = AB[k];
  s.loop = true;
  s.playbackRate.value = rate;
  const g = G(0, dst);
  s.connect(g);
  s.start(0, ar() * AB[k].duration * 0.9);
  return { s, g: g.gain, r: s.playbackRate };
};
/* la grabación de un motor, lista para sonar */
const discoMotor = (k) => {
  if (!AB[k]) {
    const o = muestraMotor(k);
    AB[k] = ac.createBuffer(1, o.length, FS);
    AB[k].getChannelData(0).set(o);
  }
};
const olvida = (k) => delete AB[k];
export class Motor {
  // dos familias de bucles: con gas y sin gas
  constructor(dst, todo, t) {
    this.pan = ac.createStereoPanner ? ac.createStereoPanner() : G(1);
    this.lp = ac.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 12000;
    this.out = G(0, this.lp);
    this.lp.connect(this.pan);
    this.pan.connect(dst);
    this.eco = B.eco ? G(0, B.eco) : { gain: { value: 0, setTargetAtTime() {} } };
    if (B.eco) this.lp.connect(this.eco);
    this.todo = todo;
    this.ids = todo ? PASOS.completo : PASOS.rival;
    this.a = [];
    this.c = null;
    if (t != null) this.poner(t);
  }
  /* cambia de motor; si el que le piden no está listo, lo encarga y sigue con el que tiene */
  poner(t) {
    if (t === this.t) return;
    if (!tieneMotor(t, this.todo)) return pedirMotor(t, this.todo, false, olvida);
    const fuera = [...this.a, ...(this.c || [])];
    for (const q of fuera) {
      sua(q.g, 0, 0.03);
      q.s.stop(hora() + 0.2);
    }
    const arma = (pre) =>
      this.ids.map((i) => {
        const k = `${pre}${i}_${t}`;
        discoMotor(k);
        return lazar(k, this.out);
      });
    this.a = arma('g');
    this.c = this.todo ? arma('c') : null;
    this.t = t;
  }
  set(rpm, gas, vol, pan = 0, dop = 1, corte = 14000) {
    if (!this.a.length) return;
    const R2 = this.ids.map((i) => RPM[i]),
      n = R2.length;
    let k = 0;
    while (k < n - 2 && rpm > R2[k + 1]) k++;
    const u = clamp(Math.log(rpm / R2[k]) / Math.log(R2[k + 1] / R2[k]), 0, 1);
    for (let i = 0; i < n; i++) {
      const w = i === k ? cos((u * PI) / 2) : i === k + 1 ? sin((u * PI) / 2) : 0,
        q = (rpm * dop) / R2[i];
      this.a[i].r.setTargetAtTime(q, hora(), 0.012);
      sua(this.a[i].g, w * (this.c ? sqrt(gas) : 0.45 + 0.55 * gas), 0.025);
      if (this.c) {
        this.c[i].r.setTargetAtTime(q, hora(), 0.012);
        sua(this.c[i].g, w * sqrt(1 - gas) * 0.62, 0.03);
      }
    }
    sua(this.out.gain, vol, 0.03);
    sua(this.lp.frequency, corte, 0.05);
    sua(this.eco.gain, 0.22, 0.1);
    if (this.pan.pan) sua(this.pan.pan, pan, 0.04);
  }
}
export const mezclar = () => {
  if (!ac || !B.motor) return;
  for (const k in VOL) if (B[k]) sua(B[k].gain, VOL[k] ** 1.4 * 1.35, 0.05);
  // mientras un amigo habla, el juego baja para que se le entienda
  sua(B.todo.gain, EST.sound && !callado() ? (EST.hablan ? 0.3 : 0.6) : 0, EST.hablan ? 0.06 : 0.16);
};
export function montarAudio(ctx) {
  ac = ctx;
  while (cola.length) {
    const k = cola.shift();
    MU[k] = GEN[k]();
  }
  for (const k in MU) {
    const b = ac.createBuffer(1, MU[k].length, FS);
    b.getChannelData(0).set(MU[k]);
    AB[k] = b;
  }
  const lim = ac.createDynamicsCompressor();
  lim.threshold.value = -5;
  lim.ratio.value = 8;
  lim.knee.value = 8;
  lim.attack.value = 0.004;
  lim.release.value = 0.16;
  lim.connect(G(0.8, ac.destination));
  B.lim = lim;
  B.todo = G(0.6, lim);
  // el eco es lo más caro del sonido: en equipos de bajos recursos no se monta
  if (!BAJO) eco();
  for (const k of ['motor', 'efectos', 'ambiente', 'musica']) B[k] = G(0, B.todo);
  B.baja = G(1, B.motor);
  B.mus = G(1);
  B.mf = ac.createBiquadFilter();
  B.mf.type = 'lowpass';
  B.mf.frequency.value = 16000;
  B.mus.connect(B.mf);
  B.bomba = G(1, B.musica);
  B.mus2 = G(1, B.bomba);
  B.mf.connect(B.mus2);
  pedirMotor(sv.mod, true, true);
  VC = new Motor(B.baja, true, sv.mod);
  EST.VM = VC;
  EST.VR = (BAJO ? [0] : coarse ? [0, 1] : [0, 1, 2]).map(() => new Motor(B.motor, false));
  const pano = (d) => {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : G(1);
    p.connect(d);
    return p;
  };
  for (const [k, b] of [
    ['grava', 'efectos'],
    ['rugido', 'efectos'],
    ['viento', 'ambiente'],
    ['lluvia', 'ambiente'],
    ['grillos', 'ambiente'],
    ['fuego', 'ambiente'],
    ['silba', 'motor'],
    ['engrane', 'motor'],
    ['chilla', 'efectos'],
    ['mojado', 'efectos'],
  ])
    LZ[k] = lazar(k, B[b]);
  LZ.derrape = lazar('arrastre', B.efectos);
  LZ.brisa = lazar('viento', B.ambiente, 0.55);
  LZ.pub = [];
  listo = true;
  mezclar();
}
const eco = () => {
  // eco de valle: rebotes tempranos y cola corta
  const ir = ac.createBuffer(2, (ac.sampleRate * 1.7) | 0, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / ac.sampleRate;
      lp += (0.5 - 0.25 * min(1, t)) * (rz() - lp);
      d[i] = lp * exp(-t / 0.3) * (t > 0.02 ? 1 : 0) * 0.5;
    }
    for (const [t, a] of [
      [0.031, 0.5],
      [0.058, 0.4],
      [0.11, 0.34],
      [0.27, 0.3],
      [0.52, 0.18],
    ])
      d[((t + c * 0.006) * ac.sampleRate) | 0] += a;
  }
  const cv = ac.createConvolver();
  cv.buffer = ir;
  cv.connect(G(0.5, B.todo));
  B.eco = G(1, cv);
};
/* cierra el motor de sonido para armar otro: el iPhone a veces lo deja trabado y ya no vuelve */
export const rehacer = () => {
  try {
    ac.close().catch(() => {});
  } catch (e) {}
  ac = null;
  listo = false;
  B = {};
  AB = {};
  LZ = {};
};
export const audio = () => {
  if (ac) {
    // el iPhone, además de «suspended», usa «interrupted»
    if (ac.state !== 'running') {
      const p = ac.resume();
      if (p) p.catch(() => {});
    }
    return;
  }
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    montarAudio(new C());
  } catch (e) {
    console.error('sonido', e); // callado de verdad no se encuentra nunca
    rehacer();
  }
};
export const sfx = (k, { v = 1, r = 1, pan = 0, t = 0, bus = 'efectos', eco = 0.12 } = {}) => {
  if (!listo || !EST.sound) return;
  const s = ac.createBufferSource();
  s.buffer = AB[k];
  s.playbackRate.value = r;
  const g = G(v);
  s.connect(g);
  let o = g;
  if (pan && ac.createStereoPanner) {
    o = ac.createStereoPanner();
    o.pan.value = clamp(pan, -1, 1);
    g.connect(o);
  }
  o.connect(B[bus]);
  if (eco && B.eco) o.connect(G(eco, B.eco));
  s.start(hora() + t);
};
export const agachar = (s = 1) => {
  if (!listo) return;
  const n = hora();
  for (const [g, v] of [
    [B.baja.gain, 0.55],
    [B.mus.gain, 0.45],
  ]) {
    g.cancelScheduledValues(n);
    g.setTargetAtTime(v, n, 0.06);
    g.setTargetAtTime(1, n + s, 0.25);
  }
};
