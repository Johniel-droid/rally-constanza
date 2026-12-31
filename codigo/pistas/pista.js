import { real } from '../datos/reales.js';
import { TEMAS } from '../datos/temas.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, clamp, cos, exp, fbm, floor, hypot, lerp, max, min, sin, ss, vn, sq } from '../nucleo/mate.js';
import { SMX, trazarMX } from './circuitos.js';
import { armarPiso, dato, sectores } from './piso.js';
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
export let anc = [];
export let pueb = [];
export const enPueblo = (s, m = 0) => pueb.some((p) => s > p.s - m && s < p.s + p.l + m);
/* sectores sin monte: siembras, salinas, sabana */
const enClaro = (s) => {
  const f = s / EST.N;
  let v = 0;
  for (const [a, b] of ST.claro || []) v = max(v, ss(a - 0.012, a + 0.012, f) * (1 - ss(b - 0.012, b + 0.012, f)));
  return v;
};
export const bosque = (s, e) =>
  enPueblo(s, 12) ? 0.05 : (1 - 0.93 * enClaro(s)) * ss(0.27, 0.47, vn(s * 0.0085 + e * 7 + 40, (ST.seed % 71) + 0.5));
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
        const d = 1 / sq(sq(x - X[k]) + sq(z - Z[k]) + 500);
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
/* cerros y hondonadas puestos a mano en los circuitos, y llanos donde van las salinas */
const cerros = (x, z) => {
  let y = 0;
  for (const [a, b, h, r] of ST.cerros || []) y += h * exp(-(sq(x - a) + sq(z - b)) / sq(r));
  return y;
};
export let llanos = [];
const nat = (x, z) => {
  let y = nat0(x, z);
  for (const q of llanos) {
    const d = hypot(x - q.x, z - q.z);
    if (d < q.r * 1.7) y = lerp(q.y, y, ss(q.r, q.r * 1.7, d));
  }
  return y;
};
const nat0 = (x, z) =>
  ST.seed === -1
    ? 0
    : ST.mx
      ? (ST.alt || 1) *
          (9 * (fbm(x * 0.0075 + (ST.seed % 97), z * 0.0075) - 0.5) + 1.3 * (vn(x * 0.035, z * 0.035 + 5) - 0.5)) +
        cerros(x, z)
      : (RL ? altR(x, z) : z * (ST.sube || 0)) +
        TH.amp *
          ((fbm(x * 0.011 + (ST.seed % 97), z * 0.011) - 0.5) * (RL ? 2 : 3) +
            (vn(x * 0.045, z * 0.045 + 5) - 0.5) * 0.55) +
        min(TH.amp, 9) * (RL ? 2 : 4.4) * (vn(x * 0.0052 + (ST.seed % 31), z * 0.0072) - 0.5) +
        // dunas: lomo largo de barlovento y cresta afilada
        (TH.duna ? TH.duna * (1 - abs(2 * vn(x * 0.017 + z * 0.006, z * 0.011 - x * 0.003) - 1)) ** 2 : 0);
export function cargarTrazo(st) {
  ST = st;
  TH = TEMAS[st.tema];
  const qT = st.mx ? trazarMX(st) : trazar(st.seed, st.tema, st.real);
  ({ N: EST.N, K, X, Z, H, bump, hole, curves: EST.curves, pads, lips: EST.lips, notes: EST.notes, lag } = qT);
  // listas de números puros: el motor las recorre bastante más rápido
  [X, Z, H, K] = [X, Z, H, K].map((A) => Float64Array.from(A));
  armarReja();
  per = [];
  llanos = [];
  rios = [];
  armarPiso(EST.N, st.pisos, st.tema, K, st.seed === -1, st.mx ? { ini: SMX, largo: qT.L } : null);
  EST.FIN = EST.N - 86;
  obstacles.length = 0;
  EST.obIdx = null;
  let E = null;
  RL = null;
  if (st.real != null) {
    E = real(st.real).E;
    relieve(E);
  }
  const raw = E ? E.slice() : Array.from(X, (x, i) => nat(x, Z[i]));
  base = raw.map((_, i) => {
    let t = 0;
    for (let j = -34; j <= 34; j++) t += raw[clamp(i + j, 0, EST.N - 1)];
    return t / 69;
  });
  {
    // un camino real no pasa de cierta pendiente: se limita y se vuelve a suavizar
    const g = E ? 0.125 : st.mx ? 0.17 : 0.085 + abs(st.sube || 0) * 0.45,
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
        [
          [0.24, 0.46],
          [0.58, 0.82],
        ],
        [],
        [[0.32, 0.66]],
        [
          [0.14, 0.28],
          [0.4, 0.56],
          [0.68, 0.86],
        ],
      ][st.pueblos != null ? st.pueblos + 1 : EST.N > 4800 ? 3 : 0]) {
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
  if (lag > 0) rios.push({ s: lag, w: 8.5, h: 1.5, vado: 1 });
  if (E && st.puente) {
    const s = buscarRio(st.puente);
    if (s) {
      rios.push({ s, w: 9, h: 3.4 });
      // el tablero es recto: el camino entra y sale derecho
      const a = base[s - 15],
        b = base[s + 15];
      base = base.map((v, i) =>
        abs(i - s) < 40 ? lerp(v, a + ((b - a) * (i - s + 15)) / 30, 1 - ss(15, 40, abs(i - s))) : v,
      );
    }
  }
  if (E && st.salinas) {
    // las salinas necesitan un llano a un lado del camino
    const s = floor(EST.N * st.salinas);
    for (const [o, e] of [
      [0, 1],
      [95, 1],
    ]) {
      const h = H[s + o],
        d = -78 * e;
      llanos.push({ x: X[s + o] - cos(h) * d, z: Z[s + o] + sin(h) * d, r: 46, y: base[s + 48] - 1.1 });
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
      if (!PISTA.ancha) for (const q of rios) if (!q.vado && abs(i - q.s) < 26) v = min(v, 0.66);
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
    base = base.map((v, i) => lerp(v, b0, 1 - ss(15, 120, abs(i - lag))));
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
    const q = new Array(EST.N).fill(0.011);
    for (const c of EST.curves) {
      const f = clamp(34 / (c.l / ((abs(c.a) * PI) / 180)), 0.4, 1.6);
      for (let i = c.s - 30; i < c.s + 5; i++)
        if (q[i] != null) q[i] = max(q[i], 0.034 * f * ss(c.s - 30, c.s - 10, i));
      for (let i = c.s + c.l - 6; i < c.s + c.l + 20; i++)
        if (q[i] != null) q[i] = max(q[i], 0.024 * f * (1 - ss(c.s + c.l + 4, c.s + c.l + 20, i)));
    }
    chA = q.map((v, i) =>
      i < START + 14 || i > EST.FIN - 6 || hole[i] > 0
        ? 0
        : v * dato('bac', i) * (1 - min(1, (bump[max(0, i - 3)] + bump[i] + bump[min(EST.N - 1, i + 3)]) * 4)),
    );
  }
  bkL = [];
  bkR = [];
  for (let i = 0; i < EST.N; i++) {
    const e = (1 - min(1, abs(K[i]) * 18)) * (1 - 0.7 * min(1, bump[i])) * (TH.calle ? 0 : enPueblo(i, 6) ? 0.15 : 1);
    bkL.push((0.25 + 1.35 * ss(0.3, 0.8, vn(i * 0.05, 3 + st.seed))) * e);
    bkR.push((0.25 + 1.35 * ss(0.3, 0.8, vn(i * 0.05, 43 + st.seed))) * e);
  }
  riel = [];
  if (rios.some((q) => !q.vado)) riel = new Array(EST.N).fill(0);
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
  for (const q of rios) if (!q.vado) for (let i = q.s - 13; i <= q.s + 13; i++) riel[i] = 3;
  if (E) avisosDePiso();
  if (st.mx) cerrarMX(qT);
  [base, bump, hole, cre, lad, anc, chA, bkL, bkR] = [base, bump, hole, cre, lad, anc, chA, bkL, bkR].map((A) =>
    Float64Array.from(A),
  );
}
/* ───────── ríos: el camino pasa por un puente y el terreno se hunde a los lados ───────── */
export let rios = [];
export const rio = (s, a) => {
  let y = 0;
  for (const q of rios) {
    const u = (s - q.s) / q.w;
    if (abs(u) < 3) y += q.h * exp(-u * u) * ss(5.25, 6.5, a) * (1 - ss(95, 125, a));
  }
  return y;
};
const buscarRio = (f) => {
  let m = 1e9,
    p = 0;
  for (let s = floor(EST.N * (f - 0.13)); s < EST.N * (f + 0.13); s += 3) {
    let t = 0;
    for (let i = s - 46; i <= s + 46; i += 2)
      t +=
        abs(K[i]) * (abs(i - s) < 24 ? 3 : 0.6) +
        (bump[i] > 0.02 ? (abs(i - s) < 28 ? 3 : 0.3) : 0) +
        (hole[i] > 0 ? 9 : 0);
    if (enPueblo(s, 40)) t += 50;
    if (t < m) {
      m = t;
      p = s;
    }
  }
  return m < 9 ? p : 0;
};
/* el copiloto también canta los cambios de piso, los puentes y los pasos angostos */
const avisosDePiso = () => {
  const N0 = [];
  for (const q of sectores.slice(1))
    if (q.s > START + 60 && q.s < EST.FIN - 60) N0.push({ s: q.s - 6, f: 'piso', t: 'Cambia a ' + q.p.n });
  for (const q of rios) if (!q.vado) N0.push({ s: q.s - 13, f: 'puente' });
  let u = -300,
    n = 0;
  for (let i = START + 90; i < EST.FIN - 60 && n < 5; i++) {
    if (anc[i] > 0.625 || i - u < 260 || rios.some((q) => abs(q.s - i) < 60)) continue;
    let l = 0;
    while (l < 60 && anc[i + l] < 0.66) l++;
    if (l < 22) continue;
    N0.push({ s: i, f: 'estrecho', l });
    u = i;
    n++;
  }
  // si coincide con otra nota se corre un poco antes, para que no se pisen
  for (const q of N0) while (EST.notes.some((v) => abs(v.s - q.s) < 9)) q.s -= 9;
  EST.notes.push(...N0.filter((q) => q.s > START + 20));
  EST.notes.sort((a, b) => a.s - b.s);
};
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
    (clamp(o, -4.4, 4.4) / 4.4) * min(0.24, abs(k) * 7) * (1 - ss(4.6, 8, a)) + // lomo del camino y peralte
    (TH.calle ? 0.12 * ss(4.9, 5.15, a) : -(ST.mx ? 0.08 : 0.26) * exp(-sq((a - 4.95) / 0.42))) + // acera o cuneta
    (ST.mx ? berma(s, d) : 0) +
    at(d > 0 ? bkR : bkL, s) * 0.55 * ss(5, 6.6, a) +
    (l > 0 ? l * ss(5.2, 8.6, a) : l * ss(5.3, 15.5, a))
  );
};
// corte y barranco
export const chop = (s, d) =>
  s < 0 ? 0 : at(chA, s) * (sin(s * 2.17 + d * 0.25) + 0.55 * sin(s * 1.37 + d * 0.9)) * (1 - ss(3.5, 4.7, abs(d)));
/* rejilla del camino: para saber qué metro queda cerca de un punto sin repasar los miles que tiene el tramo */
const CEL = 48;
let reja = new Map();
let rx0 = 0;
let rz0 = 0;
const armarReja = () => {
  reja = new Map();
  rx0 = min(...X);
  rz0 = min(...Z);
  for (let i = 0; i < X.length; i += 8) {
    const k = floor((X[i] - rx0) / CEL) * 4096 + floor((Z[i] - rz0) / CEL);
    const l = reja.get(k);
    l ? l.push(i) : reja.set(k, [i]);
  }
};
/* el más cercano de cada ocho; a igual distancia, el primero del recorrido */
const cerca = (x, z) => {
  let b = 1e9,
    j = 0;
  const cx = floor((x - rx0) / CEL),
    cz = floor((z - rz0) / CEL),
    prueba = (i) => {
      const u = x - X[i],
        v = z - Z[i],
        q = u * u + v * v;
      if (q < b || (q === b && i < j)) {
        b = q;
        j = i;
      }
    };
  for (let r = 0; r < 5; r++) {
    // lo que falte por mirar está al menos a r - 1 celdas: si ya hay algo más cerca, es ese
    if (r > 1 && b < ((r - 1) * CEL) ** 2) return j;
    for (let u = -r; u <= r; u++)
      for (let v = -r; v <= r; v += abs(u) === r ? 1 : max(1, 2 * r)) {
        const l = reja.get((cx + u) * 4096 + cz + v);
        if (l) for (const i of l) if (i < EST.N) prueba(i);
      }
  }
  for (let i = 0; i < EST.N; i += 8) prueba(i);
  return j;
};
export const near = (x, z, i0, r) => {
  let b = 1e9,
    j = 0;
  const from = r ? max(0, i0 - r) : 0,
    to = r ? min(EST.N - 1, i0 + r) : EST.N - 1;
  if (r)
    for (let i = from; i <= to; i++) {
      const u = x - X[i],
        v = z - Z[i],
        q = u * u + v * v;
      if (q < b) {
        b = q;
        j = i;
      }
    }
  else return near(x, z, cerca(x, z), 8);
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
  const y = w ? lerp(surf(n.s, n.d), nat(x, z) + max(0, a - 50) * 0.16 * (TH.val ?? 1), w) : surf(n.s, n.d);
  return rios.length && a > 5.2 ? y - rio(n.s, a) : y;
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
