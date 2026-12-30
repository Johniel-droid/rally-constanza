import { real } from '../datos/reales.js';
import { TEMAS } from '../datos/temas.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, clamp, cos, exp, fbm, floor, hypot, lerp, max, min, sin, ss, vn } from '../nucleo/mate.js';
import { SMX, trazarMX } from './circuitos.js';
import { PISTA, trazar } from './trazador.js';

export let chA = [];
export let ST;
export let TH;
export let K;
export let X;
export let Z;
export let H;
export let bump;
export let hole;
export let base;
let bkL;
let bkR;
export let pads;
export let lag;
export const START = 44;
export const obstacles = [];
export let cre = [];
export let riel = [];
export let lad = [];
let anc = [];
export let pueb = [];
export const enPueblo = (s, m = 0) => pueb.some((p) => s > p.s - m && s < p.s + p.l + m);
export const bosque = (s, e) =>
  enPueblo(s, 12) ? 0.05 : ss(0.27, 0.47, vn(s * 0.0085 + e * 7 + 40, (ST.seed % 71) + 0.5));
const HW = 3.7;
/* relieve: la altura real del camino se extiende alrededor y encima van las ondulaciones del terreno */
export let RL = null;
const relieve = (E) => {
  const C = 30,
    x0 = min(...X) - 330,
    z0 = min(...Z) - 330,
    w = Math.ceil((max(...X) + 330 - x0) / C) + 1,
    h = Math.ceil((max(...Z) + 330 - z0) / C) + 1,
    A = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + i * C,
        z = z0 + j * C;
      let t = 0,
        q = 0;
      for (let k = 0; k < EST.N; k += 20) {
        const d = 1 / ((x - X[k]) ** 2 + (z - Z[k]) ** 2 + 500) ** 2;
        t += d;
        q += d * E[k];
      }
      A[j * w + i] = q / t;
    }
  RL = { A, C, x0, z0, w, h };
};
const altR = (x, z) => {
  const u = clamp((x - RL.x0) / RL.C, 0, RL.w - 1.001),
    v = clamp((z - RL.z0) / RL.C, 0, RL.h - 1.001),
    i = floor(u),
    j = floor(v),
    a = u - i,
    b = v - j,
    k = j * RL.w + i,
    A = RL.A;
  return lerp(lerp(A[k], A[k + 1], a), lerp(A[k + RL.w], A[k + RL.w + 1], a), b);
};
const nat = (x, z) =>
  ST.seed === -1
    ? 0
    : ST.mx
      ? (ST.alt || 1) *
        (9 * (fbm(x * 0.0075 + (ST.seed % 97), z * 0.0075) - 0.5) + 1.3 * (vn(x * 0.035, z * 0.035 + 5) - 0.5))
      : (RL ? altR(x, z) : z * (ST.sube || 0)) +
        TH.amp *
          ((fbm(x * 0.011 + (ST.seed % 97), z * 0.011) - 0.5) * (RL ? 2 : 3) +
            (vn(x * 0.045, z * 0.045 + 5) - 0.5) * 0.55) +
        min(TH.amp, 9) * (RL ? 2 : 4.4) * (vn(x * 0.0052 + (ST.seed % 31), z * 0.0072) - 0.5);
export function cargarTrazo(st) {
  ST = st;
  TH = TEMAS[st.tema];
  const qT = st.mx ? trazarMX(st) : trazar(st.seed, st.tema, st.real);
  ({ N: EST.N, K, X, Z, H, bump, hole, curves: EST.curves, pads, lips: EST.lips, notes: EST.notes, lag } = qT);
  per = [];
  EST.FIN = EST.N - 86;
  obstacles.length = 0;
  EST.obIdx = null;
  let E = null;
  RL = null;
  if (st.real != null) {
    E = real(st.real).E;
    relieve(E);
  }
  const raw = E ? E.slice() : X.map((x, i) => nat(x, Z[i]));
  base = raw.map((_, i) => {
    let t = 0;
    for (let j = -34; j <= 34; j++) t += raw[clamp(i + j, 0, EST.N - 1)];
    return t / 69;
  });
  {
    // un camino real no pasa de cierta pendiente: se limita y se vuelve a suavizar
    const g = E ? 0.125 : 0.085 + abs(st.sube || 0) * 0.45,
      A = base.slice(),
      B = base.slice();
    for (let i = 1; i < EST.N; i++) A[i] = clamp(A[i], A[i - 1] - g, A[i - 1] + g);
    for (let i = EST.N - 2; i >= 0; i--) B[i] = clamp(B[i], B[i + 1] - g, B[i + 1] + g);
    const M2 = A.map((v, i) => (v + B[i]) / 2);
    base = M2.map((_, i) => {
      let t = 0;
      for (let j = -26; j <= 26; j++) t += M2[clamp(i + j, 0, EST.N - 1)];
      return t / 53;
    });
  }
  if (E) {
    const o = TH.ond || 0;
    base = base.map(
      (v, i) =>
        v +
        o *
          ((vn(i * 0.0145, (st.seed % 41) + 0.5) - 0.5) * 2.2 + (vn(i * 0.031, (st.seed % 29) + 0.5) - 0.5) * 0.7) *
          (1 - 0.55 * ss(0.018, 0.045, max(abs(K[i]), abs(K[min(EST.N - 1, i + 18)])))) *
          ss(START + 20, START + 90, i) *
          (1 - ss(EST.FIN - 70, EST.FIN - 20, i)),
    );
  }
  {
    // dos caseríos por tramo, donde el camino va más derecho
    pueb = [];
    if (E)
      for (const [a, b] of [
        [0.24, 0.46],
        [0.58, 0.82],
      ]) {
        let m = 1e9,
          p = 0;
        for (let s = floor(EST.N * a); s < EST.N * b; s += 6) {
          let t = 0;
          for (let i = s; i < s + 105; i += 3) t += abs(K[i]) + (hole[i] > 0 ? 1 : 0) + (bump[i] > 0.6 ? 0.02 : 0);
          if (t < m) {
            m = t;
            p = s;
          }
        }
        pueb.push({ s: p, l: 105 });
      }
  }
  {
    // el ancho cambia: angosto en el monte y en los pasos, amplio en las horquillas
    const f = PISTA.ancha ? (PISTA.moto ? 1.2 : 1.16) : PISTA.moto ? 0.98 : TH.liso ? 0.8 : 0.71,
      A = [];
    for (let i = 0; i < EST.N; i++) {
      let v =
        f +
        (PISTA.ancha ? 0.08 : TH.liso ? 0.09 : PISTA.moto ? 0.16 : 0.26) *
          (vn(i * 0.013, (st.seed % 37) + 0.5) - 0.5) *
          1.5;
      v = max(v, lerp(v, max(f + 0.04, 0.94), ss(0.028, 0.055, abs(K[i]))));
      if (hole[i] > 0) v = PISTA.ancha ? 1.1 : 0.8;
      A.push(
        E
          ? lerp(
              max(0.92, f),
              clamp(v, 0.58, 1.32),
              ss(START + 20, START + 70, i) * (1 - ss(EST.FIN - 60, EST.FIN - 25, i)),
            )
          : f,
      );
    }
    anc = A.map((_, i) => {
      let t = 0;
      for (let j = -14; j <= 14; j++) t += A[clamp(i + j, 0, EST.N - 1)];
      return t / 29;
    });
  }
  if (lag > 0) {
    const b0 = base[lag];
    base = base.map((v, i) => lerp(v, b0, 1 - ss(15, 44, abs(i - lag))));
  } // el vado queda a nivel
  if (E) {
    let u = -200;
    for (let i = 70; i < EST.FIN - 40; i++) {
      const g1 = (base[i] - base[i - 16]) / 16,
        g2 = (base[i + 16] - base[i]) / 16;
      if (
        g1 - g2 > 0.075 &&
        i - u > 130 &&
        abs(K[i]) < 0.02 &&
        !EST.notes.some((q) => q.f && q.s - i < 45 && i - q.s < 95)
      ) {
        u = i;
        EST.lips.push({ s: i, f: 'cresta' });
        EST.notes.push({ s: i - 14, f: 'cresta' });
      }
    }
    EST.notes.sort((a, b) => a.s - b.s);
  }
  cre = base.map((v, i) => max(0, (v - base[max(0, i - 12)] - (base[min(EST.N - 1, i + 12)] - v)) / 144));
  lad = base.map((_, i) => {
    const q = vn(i * 0.0095, (st.seed % 53) + 0.5) * 2 - 1;
    return (
      clamp(q * 1.9, -1, 1) *
      (TH.lad || 0) *
      ss(START + 30, START + 75, i) *
      (1 - ss(EST.FIN - 60, EST.FIN - 25, i)) *
      (lag > 0 ? ss(24, 50, abs(i - lag)) : 1) *
      (1 - pueb.reduce((m, p) => max(m, ss(p.s - 34, p.s - 4, i) * (1 - ss(p.s + p.l + 4, p.s + p.l + 34, i))), 0))
    );
  }); // + corte a la derecha y barranco a la izquierda
  if (st.seed === -1) lad.fill(0);
  {
    // cuánto bache hay en cada metro: mucho al frenar, algo al salir de la curva
    const q = new Array(EST.N).fill(TH.liso ? 0.001 : 0.011);
    for (const c of EST.curves) {
      const f = clamp(34 / (c.l / ((abs(c.a) * PI) / 180)), 0.4, 1.6);
      for (let i = c.s - 30; i < c.s + 5; i++)
        if (q[i] != null) q[i] = max(q[i], 0.034 * f * (TH.liso ? 0.05 : 1) * ss(c.s - 30, c.s - 10, i));
      for (let i = c.s + c.l - 6; i < c.s + c.l + 20; i++)
        if (q[i] != null)
          q[i] = max(q[i], 0.024 * f * (TH.liso ? 0.05 : 1) * (1 - ss(c.s + c.l + 4, c.s + c.l + 20, i)));
    }
    chA = q.map((v, i) =>
      i < START + 14 || i > EST.FIN - 6 || hole[i] > 0
        ? 0
        : v * (1 - min(1, (bump[max(0, i - 3)] + bump[i] + bump[min(EST.N - 1, i + 3)]) * 4)),
    );
  }
  bkL = [];
  bkR = [];
  for (let i = 0; i < EST.N; i++) {
    const e = (1 - min(1, abs(K[i]) * 18)) * (1 - 0.7 * min(1, bump[i])) * (enPueblo(i, 6) ? 0.15 : 1);
    bkL.push((0.25 + 1.35 * ss(0.3, 0.8, vn(i * 0.05, 3 + st.seed))) * e);
    bkR.push((0.25 + 1.35 * ss(0.3, 0.8, vn(i * 0.05, 43 + st.seed))) * e);
  }
  riel = [];
  if (TH.riel) {
    riel = new Array(EST.N).fill(0);
    for (const c of EST.curves)
      for (let i = c.s - 14; i < c.s + c.l + 14; i++)
        if (i > START + 20 && i < EST.FIN - 10 && !(hole[i] > 0)) riel[i] |= c.a > 0 ? 1 : 2;
    for (let i = START + 22; i < EST.FIN - 10; i++) {
      if (lad[i] < -1) riel[i] |= 1;
      if (lad[i] > 1) riel[i] |= 2;
    }
  }
  if (st.mx) cerrarMX(qT);
}
export const at = (A, s) => {
  s = clamp(s, 0, EST.N - 1.001);
  const i = floor(s);
  return A[i] + (A[i + 1] - A[i]) * (s - i);
};
export const surf = (s, d) => {
  if (ST.seed === -1) return 0;
  const k = at(K, s),
    a = abs(d),
    o = d * (k > 0 ? 1 : -1),
    l = at(lad, s) * (d > 0 ? 1 : -1);
  return (
    at(base, s) -
    at(hole, s) +
    at(bump, s) * (1 - ss(5, 8.5, a)) -
    0.022 * min(a, HW) +
    (clamp(o, -4.4, 4.4) / 4.4) * min(0.24, abs(k) * 7) * (1 - ss(4.6, 8, a)) - // lomo del camino y peralte
    (ST.mx ? 0.08 : 0.26) * exp(-(((a - 4.95) / 0.42) ** 2)) +
    (ST.mx ? berma(s, d) : 0) + // cuneta
    at(d > 0 ? bkR : bkL, s) * 0.55 * ss(5, 6.6, a) +
    (l > 0 ? l * ss(5.2, 7.5, a) : l * ss(5.1, 10.5, a))
  );
};
// corte y barranco
export const chop = (s, d) =>
  s < 0 ? 0 : at(chA, s) * (sin(s * 2.17 + d * 0.25) + 0.55 * sin(s * 1.37 + d * 0.9)) * (1 - ss(3.5, 4.7, abs(d)));
export const near = (x, z, i0, r) => {
  let b = 1e9,
    j = 0;
  const from = r ? max(0, i0 - r) : 0,
    to = r ? min(EST.N - 1, i0 + r) : EST.N - 1;
  if (r)
    for (let i = from; i <= to; i++) {
      const q = (x - X[i]) ** 2 + (z - Z[i]) ** 2;
      if (q < b) {
        b = q;
        j = i;
      }
    }
  else {
    for (let i = 0; i < EST.N; i += 8) {
      const q = (x - X[i]) ** 2 + (z - Z[i]) ** 2;
      if (q < b) {
        b = q;
        j = i;
      }
    }
    return near(x, z, j, 8);
  }
  const dx = x - X[j],
    dz = z - Z[j],
    sh = sin(H[j]),
    ch = cos(H[j]),
    d = -dx * ch + dz * sh;
  return { i: j, d: aCam(d, j), s: j + (dx * sh + dz * ch) / max(0.4, 1 + K[j] * d) };
};
export const terr = (x, z, n) => {
  const a = n.i === 0 || n.i === EST.N - 1 ? max(abs(n.d), hypot(x - X[n.i], z - Z[n.i]) * 0.8) : abs(n.d),
    w = ss(9, 42, a);
  return w ? lerp(surf(n.s, n.d), nat(x, z) + max(0, a - 50) * 0.16, w) : surf(n.s, n.d);
};
export const ground = (x, z, i0) => {
  const n = near(x, z, i0, 14);
  n.y = terr(x, z, n);
  return n;
};
export const ANG = (s) => (anc.length ? anc[clamp(floor(s), 0, anc.length - 1)] : 0.8);
const aReal = (d, s) => {
  const f = anc.length ? at(anc, s) : 0.8,
    a = abs(d);
  return a <= 6 ? d * f : d - Math.sign(d) * 6 * (1 - f);
};
const aCam = (d, s) => {
  const f = ANG(s),
    a = abs(d);
  return a <= 6 * f ? d / f : d + Math.sign(d) * 6 * (1 - f);
};
// ancho del camino: metros de diseño y metros reales
export const place = (s, d) => {
  d = aReal(d, s);
  s = clamp(s, 0, EST.N - 1.001);
  const h = at(H, s);
  return { x: at(X, s) - cos(h) * d, z: at(Z, s) + sin(h) * d, h };
};
export const Y = (x, z) => terr(x, z, near(x, z));
export let per = [];
export let NV = 0;
/* deja la segunda vuelta idéntica a la primera y une la recta de salida con el circuito */
function cerrarMX(q) {
  const L = q.L,
    S0 = SMX;
  per = q.per;
  ST.L = L;
  NV = S0 + L + 2;
  const can = (j) => (j < 150 ? S0 + L + j : S0 + j),
    per2 = (A) => {
      const c = [];
      for (let j = 0; j < L; j++) c.push(A[can(j)]);
      for (let i = S0; i < EST.N; i++) A[i] = c[(i - S0) % L];
    };
  for (const A of [chA, bkL, bkR, cre]) per2(A);
  {
    const o = base[S0];
    per2(base);
    const df = base[S0] - o;
    for (let i = 0; i < S0; i++) base[i] += df * ss(0, S0, i);
    for (let i = S0 - 34; i < S0; i++) {
      let m = 1e9,
        k = 0;
      for (let j = S0 + L - 60; j < S0 + L; j++) {
        const d = hypot(X[i] - X[j], Z[i] - Z[j]);
        if (d < m) {
          m = d;
          k = j;
        }
      }
      base[i] = lerp(base[i], base[k], 1 - ss(3, 13, m));
    }
  }
  lad = new Array(EST.N).fill(0);
  for (let i = 0; i < EST.N; i++) {
    bkL[i] *= 0.35;
    bkR[i] *= 0.35;
  }
  const f = PISTA.ancha ? 1.4 : 1.18;
  anc = base.map((_, i) => lerp(1.62, f, ss(S0 - 46, S0 + 14, i)));
}
export const berma = (s, d) => {
  const p = at(per, s),
    o = d * Math.sign(p);
  return p && o > 0 ? abs(p) * 1.45 * ss(0.7, 4.4, o) * (1 - ss(5.3, 8.4, o)) : 0;
};
export const numVuelta = (s) => (ST.mx ? clamp(floor((s - SMX) / ST.L) + 1, 1, 2) : 0);
export const SP = () => [0.27, 0.52, 0.77].map((f) => START + f * (EST.FIN - START));
