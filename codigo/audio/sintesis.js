import { PI, abs, cos, exp, floor, lerp, max, min, rng, sin, sqrt, ss, vn } from '../nucleo/mate.js';

/* ═════════ SONIDO: todo se sintetiza aquí, sin archivos ═════════ */
export const FS = 32000;
export const ar = rng(4242);
export const rz = () => ar() * 2 - 1;
const buf = (s) => new Float32Array(Math.round(s * FS));
const filtro = (t, f, q = 0.7) => {
  const w = (2 * PI * min(f, FS * 0.46)) / FS,
    c = cos(w),
    a = sin(w) / (2 * q),
    d = 1 + a;
  let b0, b1, b2;
  if (t === 'lp') {
    b1 = (1 - c) / d;
    b0 = b2 = b1 / 2;
  } else if (t === 'hp') {
    b1 = -(1 + c) / d;
    b0 = b2 = -b1 / 2;
  } else {
    b0 = a / d;
    b1 = 0;
    b2 = -b0;
  }
  const a1 = (-2 * c) / d,
    a2 = (1 - a) / d;
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
};
const pasar = (o, ...f) => {
  for (let i = 0; i < o.length; i++) {
    let x = o[i];
    for (const g of f) x = g(x);
    o[i] = x;
  }
  return o;
};
const norm = (o, rms, pk = 0.95) => {
  let s = 0,
    m = 0;
  for (const v of o) {
    s += v * v;
    m = max(m, abs(v));
  }
  s = sqrt(s / o.length) || 1;
  const k = rms ? min(rms / s, pk / m) : pk / (m || 1);
  for (let i = 0; i < o.length; i++) o[i] *= k;
  return o;
};
const lazo = (o, X) => {
  const n = Math.round(X * FS),
    L = o.length - n,
    r = o.slice(0, L);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    r[i] = o[i] * sqrt(u) + o[L + i] * sqrt(1 - u);
  }
  return r;
};
const modos = (o, t0, fs, am, dec) => {
  const s = Math.round(t0 * FS);
  fs.forEach((f, k) => {
    const a = (am * (0.5 + ar() * 0.5)) / (1 + k * 0.25),
      d = (dec * (0.6 + ar() * 0.8)) / (1 + k * 0.15),
      p = ar() * 6;
    for (let i = s; i < min(o.length, s + d * 7 * FS); i++) {
      const t = (i - s) / FS;
      o[i] += a * exp(-t / d) * sin(2 * PI * f * t + p);
    }
  });
};
const bum = (o, t0, f0, f1, a, d) => {
  const s = Math.round(t0 * FS);
  let p = 0;
  for (let i = s; i < min(o.length, s + d * 6 * FS); i++) {
    const t = (i - s) / FS;
    p += (2 * PI * (f1 + (f0 - f1) * exp(-t / (d * 0.35)))) / FS;
    o[i] += a * exp(-t / d) * sin(p);
  }
};
const ruido = (o, t0, a, at0, d, ...f) => {
  const s = Math.round(t0 * FS);
  for (let i = s; i < min(o.length, s + (at0 + d * 6) * FS); i++) {
    const t = (i - s) / FS;
    let x = rz();
    for (const g of f) x = g(x);
    o[i] += a * x * min(1, t / at0) * exp(-max(0, t - at0) / d);
  }
};
/* Motor turbo de 4 cilindros: cada explosión excita el escape (guía de onda). Los cilindros no suenan igual entre sí,
   y de ahí sale el tono ronco. Se generan bucles a varias rpm, con gas y sin gas, y en vivo se mezclan los dos más cercanos. */
export const RPM = [950, 1700, 2700, 3800, 5000, 6300, 7600];
function motorLazo(rpm, gas) {
  const cy = (30 / rpm) * FS,
    n = max(16, Math.round(rpm / 120) * 4),
    L = Math.round(n * cy),
    o = new Float32Array(L),
    e = new Float32Array(L),
    A = [1, 0.74, 0.93, 0.66],
    F = [0, 0.055, -0.03, 0.04];
  for (let k = 0; k < n; k++) {
    const c = k % 4,
      am = A[c] * (gas ? 1 + rz() * 0.09 : (ar() < 0.12 ? 0.4 : 0.72) + rz() * 0.18),
      p0 = k * cy + F[c] * cy + rz() * cy * (gas ? 0.012 : 0.03),
      t1 = gas ? 0.0008 : 0.0012,
      t2 = gas ? 0.0036 : 0.005;
    for (let j = 0; j < 0.022 * FS; j++) {
      const t = j / FS,
        i = (((Math.round(p0) + j) % L) + L) % L;
      e[i] +=
        am * ((t / t1) * exp(1 - t / t1) - 0.42 * (t / t2) * exp(1 - t / t2)) +
        (gas ? 0.42 : 0.18) * am * rz() * exp(-t / 0.0034);
    }
    for (const m of [0.2, 0.55, 0.85]) {
      const i0 = Math.round(p0 + cy * m);
      for (let j = 0; j < 40; j++) e[(((i0 + j) % L) + L) % L] += 0.05 * exp(-j / 8) * sin(j * (1.1 + m * 0.4));
    }
  }
  const D = 148,
    ln = new Float32Array(D),
    D2 = 53,
    l2 = new Float32Array(D2);
  let i1 = 0,
    i2 = 0,
    lp = 0,
    lp3 = 0;
  const b1 = filtro('bp', 118, 1.2),
    b2 = filtro('bp', 310, 1.4),
    b3 = filtro('bp', 760, 1.3),
    b4 = filtro('bp', 1900, 1),
    hp = filtro('hp', 58),
    pz = filtro('bp', 1250, 0.5),
    pq = filtro('hp', 300),
    lo = filtro('lp', gas ? 6200 : 2100, 0.6);
  for (let v = 0; v < 2; v++)
    for (let i = 0; i < L; i++) {
      const r = ln[i1];
      lp += 0.48 * (r - lp);
      let x = e[i] - 0.62 * lp;
      ln[i1] = x;
      i1 = (i1 + 1) % D;
      const r2 = l2[i2];
      lp3 += 0.6 * (r2 - lp3);
      x += -0.34 * lp3;
      l2[i2] = x;
      i2 = (i2 + 1) % D2;
      let y = x * 0.3 + b1(x) * 0.6 + b2(x) * 1.5 + b3(x) * (gas ? 2.1 : 1) + b4(x) * (gas ? 1.7 : 0.4);
      y = Math.tanh(y * (gas ? 2.2 : 1.2));
      y = y * 0.55 + pq(y) * 0.5 + pz(y) * (gas ? 0.8 : 0.4);
      y = lo(hp(y));
      if (v) o[i] = y;
    }
  return norm(o, 0.2, 0.98);
}
/* motor de moto: un cilindro, seco y agudo */
export const RPMD = [1900, 3400, 5600, 8200, 11300];
export const RPMM = [1700, 2600, 3900, 5500, 7300, 9300, 11400];
function motorMoto(rpm, gas, dos) {
  const cy = ((dos ? 60 : 120) / rpm) * FS,
    n = max(8, Math.round((0.95 * rpm) / (dos ? 60 : 120))),
    L = Math.round(n * cy),
    o = new Float32Array(L),
    e = new Float32Array(L);
  for (let k = 0; k < n; k++) {
    const am = gas ? 1 + rz() * 0.13 : (ar() < 0.16 ? 0.35 : 0.75) + rz() * 0.2,
      p0 = k * cy + rz() * cy * (gas ? 0.008 : 0.02),
      t1 = gas ? 0.00075 : 0.0011,
      t2 = gas ? 0.0034 : 0.005;
    for (let j = 0; j < 0.03 * FS; j++) {
      const t = j / FS,
        i = (((Math.round(p0) + j) % L) + L) % L;
      e[i] +=
        am * ((t / t1) * exp(1 - t / t1) - 0.42 * (t / t2) * exp(1 - t / t2)) +
        (gas ? 0.55 : 0.22) * am * rz() * exp(-t / 0.0042);
    }
    const q = p0 + cy * 0.52;
    for (let j = 0; j < 0.012 * FS; j++) {
      const t = j / FS,
        i = (((Math.round(q) + j) % L) + L) % L;
      e[i] += (gas ? 0.2 : 0.05) * rz() * sin((PI * t) / 0.012);
    }
    for (const m of [0.12, 0.38, 0.63, 0.87]) {
      const i0 = Math.round(p0 + cy * m);
      for (let j = 0; j < 60; j++) e[(((i0 + j) % L) + L) % L] += 0.075 * exp(-j / 9) * sin(j * (1.05 + m * 0.35));
    }
  }
  const D = dos ? 71 : 106,
    ln = new Float32Array(D),
    D2 = 39,
    l2 = new Float32Array(D2);
  let i1 = 0,
    i2 = 0,
    lp = 0,
    lp3 = 0;
  const kz = dos ? 1.55 : 1,
    b1 = filtro('bp', 165 * kz, 1.3),
    b2 = filtro('bp', 420 * kz, 1.6),
    b3 = filtro('bp', 980 * kz, 1.4),
    b4 = filtro('bp', 2300 * kz, 1.1),
    hp = filtro('hp', 70),
    pz = filtro('bp', 1500, 0.5),
    pq = filtro('hp', 330),
    lo = filtro('lp', gas ? 6800 : 2300, 0.6);
  for (let v = 0; v < 2; v++)
    for (let i = 0; i < L; i++) {
      const r = ln[i1];
      lp += 0.52 * (r - lp);
      let x = e[i] - 0.66 * lp;
      ln[i1] = x;
      i1 = (i1 + 1) % D;
      const r2 = l2[i2];
      lp3 += 0.6 * (r2 - lp3);
      x += -0.36 * lp3;
      l2[i2] = x;
      i2 = (i2 + 1) % D2;
      let y = x * 0.3 + b1(x) * 0.5 + b2(x) * 1.5 + b3(x) * (gas ? 2.3 : 1.1) + b4(x) * (gas ? 2 : 0.45);
      y = Math.tanh(y * (gas ? 2.4 : 1.3));
      y = y * 0.5 + pq(y) * 0.55 + pz(y) * (gas ? 0.9 : 0.45);
      y = lo(hp(y));
      if (v) o[i] = y;
    }
  return norm(o, 0.2, 0.98);
}
const RP2 = [3800, 6800, 10600];
export const GEN = {};
// nombre → función que devuelve la muestra
RPM.forEach((r, i) => {
  GEN['g' + i] = () => motorLazo(r, true);
  GEN['c' + i] = () => motorLazo(r, false);
});
RPMD.forEach((r, i) => {
  GEN['d' + i] = () => motorMoto(r, true, true);
  GEN['f' + i] = () => motorMoto(r, false, true);
});
RPMM.forEach((r, i) => {
  GEN['h' + i] = () => motorMoto(r, true);
  GEN['k' + i] = () => motorMoto(r, false);
});
Object.assign(GEN, {
  rasca() {
    const o = buf(0.5);
    const f = filtro('bp', 1900, 0.8),
      g = filtro('bp', 720, 1.2);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        d = abs(sin(t * PI * (92 - 40 * t))) ** 5;
      o[i] = (f(rz()) + g(rz()) * 1.3) * (0.15 + d) * ss(0, 0.02, t) * (1 - ss(0.34, 0.48, t));
    }
    modos(o, 0, [830, 1410, 2230], 0.25, 0.05);
    return norm(o, 0, 0.8);
  },
  calado() {
    const o = buf(0.8);
    [0, 0.1, 0.23, 0.4].forEach((t, k) => {
      bum(o, t, 95 - k * 14, 38, 1 - k * 0.18, 0.05);
      modos(o, t, [210, 480], 0.16, 0.03);
    });
    ruido(o, 0.42, 0.3, 0.03, 0.09, filtro('bp', 900, 0.6));
    return norm(o, 0, 0.85);
  },
  arranque() {
    const o = buf(0.75);
    const f = filtro('bp', 1100, 0.8);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        w = 0.6 + 0.4 * sin(t * 2 * PI * 9);
      p += (180 + 60 * w) / FS;
      o[i] = ((p % 1) * 2 - 1) * 0.35 * w + f(rz()) * 0.5 * w;
    }
    return norm(pasar(o, filtro('lp', 2600)), 0, 0.55);
  },
  pitido() {
    const o = buf(3.4);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      o[i] = (sin(2 * PI * 3920 * t) + 0.6 * sin(2 * PI * 3934 * t)) * ss(0, 0.12, t) * exp(-t / 0.95);
    }
    return norm(o, 0, 0.3);
  },
  vapor() {
    const o = buf(2.8);
    const f = filtro('bp', 5200, 0.6),
      g = filtro('hp', 1800);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      o[i] = (f(rz()) + g(rz()) * 0.35) * ss(0, 0.08, t) * (1 - ss(0.9, 2.7, t)) * (0.8 + 0.2 * vn(t * 14, 3));
    }
    return norm(o, 0, 0.55);
  },
  goma() {
    const o = buf(0.42);
    const f = filtro('bp', 620, 1.1),
      g = filtro('bp', 1500, 2);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      o[i] = (f(rz()) + g(rz()) * 0.5 * (1 + 0.6 * sin(t * 2 * PI * 34))) * sin(PI * min(1, t / 0.42)) ** 0.7;
    }
    return norm(o, 0, 0.5);
  },
  palanca() {
    const o = buf(0.34);
    for (let k = 0; k < 6; k++) modos(o, k * 0.026, [1500 + k * 90, 2700, 3900], 0.5 - 0.04 * k, 0.006);
    bum(o, 0.15, 150, 60, 0.6, 0.03);
    ruido(o, 0.15, 0.4, 0.001, 0.02, filtro('bp', 1500, 0.8));
    return norm(o, 0, 0.7);
  },
  vidrio() {
    const o = buf(1.1);
    ruido(o, 0, 0.8, 0.001, 0.03, filtro('hp', 3000));
    for (let k = 0; k < 34; k++) modos(o, ar() * ar() * 0.6, [2600 + ar() * 5200], 0.2, 0.012 + ar() * 0.03);
    return norm(o, 0, 0.75);
  },
  chapa() {
    const o = buf(0.7);
    modos(o, 0, [310, 547, 893, 1490, 2310], 0.5, 0.07);
    modos(o, 0.13, [420, 980, 1760], 0.22, 0.05);
    ruido(o, 0, 0.35, 0.001, 0.02, filtro('bp', 2400, 0.6));
    return norm(o, 0, 0.75);
  },
  choqueG() {
    const o = buf(1.3);
    bum(o, 0, 105, 36, 1, 0.1);
    ruido(o, 0, 1, 0.001, 0.05, filtro('lp', 3200));
    ruido(o, 0.02, 0.7, 0.01, 0.13, filtro('bp', 1300, 0.5));
    modos(o, 0.003, [187, 331, 560, 910, 1480, 2350], 0.5, 0.11);
    modos(o, 0.09, [260, 710, 1220], 0.3, 0.08);
    modos(o, 0.22, [390, 1040], 0.16, 0.06);
    return norm(
      pasar(o, (x) => Math.tanh(x * 2)),
      0,
      0.97,
    );
  },
  valvula() {
    const o = buf(0.42);
    const f = filtro('hp', 2300),
      g = filtro('bp', 4200, 0.8);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      o[i] = (f(rz()) * 0.5 + g(rz())) * min(1, t * 300) * exp(-t / 0.085) * (1 + 0.5 * sin(t * 2 * PI * 42));
    }
    return norm(o, 0, 0.6);
  },
  silba() {
    const o = buf(1.6),
      f = filtro('bp', 2300, 1.6),
      g = filtro('bp', 3400, 1.1),
      h = filtro('hp', 900);
    for (let i = 0; i < o.length; i++) {
      const w = rz();
      o[i] = h(f(w) + g(w) * 0.5) * (0.8 + 0.2 * vn((i / FS) * 17, 3));
    }
    return norm(lazo(o, 0.3), 0.12);
  }, // soplo del turbo: aire, sin tono
  engrane() {
    const o = buf(1.8),
      f = filtro('bp', 420, 1.3),
      g = filtro('bp', 830, 1.5);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      p += (300 + 26 * vn((i / FS) * 23, 5)) / FS;
      const w = rz();
      o[i] = (f(w) + g(w) * 0.45) * (0.7 + 0.3 * sin(2 * PI * p));
    }
    return norm(lazo(o, 0.3), 0.13);
  }, // rumor de la caja
  chilla() {
    const o = buf(1.6);
    let p = 0,
      q = 0;
    const f = filtro('bp', 1250, 2);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        w = vn(t * 13, 5);
      p += (960 + 130 * w) / FS;
      q += (1430 + 190 * w) / FS;
      o[i] = (sin(2 * PI * p) + 0.6 * sin(2 * PI * q)) * (0.45 + 0.5 * vn(t * 31, 8)) + f(rz()) * 1.2;
    }
    return norm(lazo(o, 0.3), 0.14);
  },
  choque() {
    const o = buf(0.3);
    ruido(o, 0, 0.9, 0.001, 0.018, filtro('bp', 1500, 0.7));
    modos(o, 0, [260, 610, 1080, 1900], 0.5, 0.03);
    modos(o, 0.045, [480, 1420], 0.3, 0.02);
    return norm(o, 0, 0.85);
  },
  verja() {
    const o = buf(0.9);
    [0, 0.07, 0.13].forEach((t, k) => {
      modos(o, t, [165, 390, 702, 1130, 1890, 2750], 0.8 / (1 + k), 0.12);
      ruido(o, t, 0.7 / (1 + k), 0.001, 0.02, filtro('bp', 2200, 0.6));
    });
    bum(o, 0, 130, 50, 0.7, 0.07);
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.5)),
      0,
      0.95,
    );
  },
  sub() {
    const o = buf(0.5);
    bum(o, 0, 88, 34, 1, 0.13);
    return norm(o, 0, 0.95);
  },
  golpe() {
    const o = buf(0.6);
    bum(o, 0, 120, 40, 1, 0.09);
    ruido(o, 0, 0.8, 0.002, 0.035, filtro('lp', 900));
    ruido(o, 0.012, 0.5, 0.01, 0.09, filtro('bp', 1700, 0.6));
    modos(o, 0.004, [287, 431, 768, 1210], 0.12, 0.05);
    modos(o, 0.05, [640, 1130], 0.05, 0.04);
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.6)),
      0,
      0.9,
    );
  },
  caida() {
    const o = buf(1.9);
    [0, 0.17, 0.4, 0.66, 0.98, 1.25].forEach((t, k) => {
      const a = 1 / (1 + k * 0.45);
      bum(o, t, 140 - ar() * 30, 45, 0.9 * a, 0.08);
      ruido(o, t, 0.8 * a, 0.001, 0.03, filtro('bp', 1300 + ar() * 1500, 0.7));
      modos(
        o,
        t + 0.004,
        [...Array(6)].map(() => 380 + ar() * ar() * 3900),
        0.3 * a,
        0.13,
      );
    });
    ruido(o, 0.1, 0.55, 0.15, 0.42, filtro('bp', 2100, 0.5));
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.5)),
      0,
      0.95,
    );
  },
  agua() {
    const o = buf(1.7);
    bum(o, 0, 90, 35, 0.8, 0.12);
    ruido(o, 0, 1, 0.012, 0.24, filtro('lp', 3800), filtro('hp', 180));
    ruido(o, 0.12, 0.6, 0.14, 0.3, filtro('bp', 3200, 0.5));
    for (let k = 0; k < 44; k++) {
      const t0 = 0.12 + ar() * 1.2,
        f = 380 + ar() * 1300,
        s = Math.round(t0 * FS),
        d = 0.018 + ar() * 0.03;
      for (let i = 0; i < d * 5 * FS && s + i < o.length; i++) {
        const t = i / FS;
        o[s + i] += 0.13 * exp(-t / d) * sin(2 * PI * (f * t + f * 3.2 * t * t));
      }
    }
    return norm(o, 0, 0.9);
  },
  charco() {
    const o = buf(0.35);
    ruido(o, 0, 1, 0.006, 0.06, filtro('bp', 2600, 0.5));
    return norm(o, 0, 0.6);
  },
  pop() {
    const o = buf(0.24);
    ruido(o, 0, 1.3, 0.0008, 0.012, filtro('lp', 4200));
    bum(o, 0, 260, 90, 0.9, 0.022);
    const D = 118;
    for (let i = D; i < o.length; i++) o[i] -= 0.6 * o[i - D];
    return norm(
      pasar(o, (x) => Math.tanh(x * 2)),
      0,
      0.9,
    );
  },
  cambio() {
    const o = buf(0.12);
    modos(o, 0, [210, 520, 1340, 2600], 0.5, 0.016);
    ruido(o, 0, 0.4, 0.001, 0.007, filtro('bp', 2400, 0.8));
    return norm(o, 0, 0.6);
  },
  turbo() {
    const o = buf(1.25);
    const f = filtro('lp', 9000);
    let a = 0,
      b2 = 0,
      p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        q = 0.03 + 0.24 * ss(0, 0.45, t);
      a += q * (f(rz()) - a - b2 * 0.9);
      b2 += q * a;
      p += (170 + 520 * ss(0, 0.7, t)) / FS;
      o[i] = (a * 1.6 + 0.12 * ((p % 1) * 2 - 1)) * ss(0, 0.05, t) * exp(-max(0, t - 0.25) / 0.3);
    }
    return norm(o, 0, 0.8);
  },
  giro() {
    const o = buf(0.55);
    let a = 0,
      b2 = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS / 0.55,
        q = 0.05 + 0.17 * sin(t * PI);
      a += q * (rz() - a * 0.5 - b2);
      b2 += q * a;
      o[i] = a * sin(t * PI) ** 2;
    }
    return norm(o, 0, 0.7);
  },
  perfecto() {
    const o = buf(1.1);
    [
      [0, 784],
      [0.06, 1175],
      [0.12, 1568],
    ].forEach(([t, f]) => modos(o, t, [f, f * 2.01, f * 3.02], 0.5, 0.16));
    return norm(o, 0, 0.6);
  },
  parcial() {
    const o = buf(0.6);
    modos(o, 0, [988, 1976], 0.5, 0.07);
    modos(o, 0.09, [1319, 2638], 0.6, 0.12);
    return norm(o, 0, 0.6);
  },
  cuenta() {
    const o = buf(0.32);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      o[i] =
        (sin(2 * PI * 520 * t) + 0.4 * sin(2 * PI * 1040 * t) + 0.25 * sin(2 * PI * 1560 * t)) *
        min(1, t * 400) *
        exp(-t / 0.09);
    }
    return norm(o, 0, 0.65);
  },
  salida() {
    const o = buf(0.95);
    modos(o, 0, [190, 417, 733, 1290, 2150], 0.7, 0.09);
    ruido(o, 0, 0.6, 0.001, 0.03, filtro('bp', 1800, 0.6));
    const f = filtro('lp', 4200);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      let x = 0;
      for (const q of [780, 784, 1170]) x += ((q * t) % 1) * 2 - 1;
      o[i] += 0.2 * f(x) * ss(0, 0.01, t) * (1 - ss(0.5, 0.8, t));
    }
    return norm(o, 0, 0.8);
  },
  clic() {
    const o = buf(0.06);
    modos(o, 0, [1500, 2900], 0.5, 0.007);
    return norm(o, 0, 0.4);
  },
  grava() {
    const o = buf(1.8);
    const fs = [filtro('bp', 900, 0.8), filtro('bp', 2100, 0.9), filtro('bp', 4300, 0.8)],
      e = [0, 0, 0];
    for (let i = 0; i < o.length; i++) {
      let y = 0;
      for (let k = 0; k < 3; k++) {
        if (ar() < 0.012 * (k + 1)) e[k] = ar() ** 3;
        e[k] *= 0.985 - 0.004 * k;
        y += fs[k](rz() * e[k]) * (1.3 - k * 0.25);
      }
      o[i] = y;
    }
    return norm(lazo(o, 0.25), 0.14);
  },
  viento() {
    const o = buf(5.5);
    const p = [0, 0, 0],
      f1 = filtro('lp', 750),
      f2 = filtro('bp', 620, 0.5),
      h1 = filtro('hp', 150);
    for (let i = 0; i < o.length; i++) {
      const w = rz();
      p[0] = 0.99765 * p[0] + w * 0.099;
      p[1] = 0.963 * p[1] + w * 0.2965;
      p[2] = 0.57 * p[2] + w * 1.0527;
      const x = p[0] + p[1] + p[2] + w * 0.1848,
        t = i / FS;
      o[i] = h1(f1(x) * 0.55 + f2(x) * 1.3) * (0.72 + 0.28 * vn(t * 3.1, 1) + 0.25 * vn(t * 9, 4));
    }
    return norm(lazo(o, 1), 0.17);
  },
  rugido() {
    const o = buf(3.2);
    const f = filtro('bp', 1500, 0.45),
      g = filtro('hp', 300);
    for (let i = 0; i < o.length; i++) o[i] = g(f(rz())) * (0.55 + 0.9 * vn((i / FS) * 17, 2));
    return norm(lazo(o, 0.4), 0.17);
  },
  lluvia() {
    const o = buf(3.4);
    const f = filtro('hp', 2600),
      g = filtro('bp', 900, 0.5);
    for (let i = 0; i < o.length; i++) o[i] = f(rz()) * 0.35 + g(rz()) * 0.12;
    for (let k = 0; k < 900; k++) {
      const s = floor(ar() * (o.length - 400)),
        q = 1300 + ar() * 4200,
        a = ar() ** 4 * 1.6;
      for (let j = 0; j < 300; j++) o[s + j] += a * exp(-j / 45) * sin((j * q * 2 * PI) / FS);
    }
    return norm(lazo(o, 0.4), 0.12);
  },
  cencerro() {
    const o = buf(0.5);
    const f = filtro('bp', 1150, 0.7);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      o[i] =
        f((sin(2 * PI * 587 * t) > 0 ? 1 : -1) + (sin(2 * PI * 869 * t) > 0 ? 1 : -1)) *
        (exp(-t / 0.018) * 0.7 + exp(-t / 0.11) * 0.3);
    }
    return norm(o, 0, 0.6);
  },
  bocina() {
    const o = buf(1.1);
    const f = filtro('lp', 3300),
      g = filtro('bp', 1250, 0.8);
    let ps = [0, 0, 0];
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        b = 1 - 0.12 * exp(-t / 0.03);
      let x = 0;
      [311, 374, 467].forEach((q, k) => {
        ps[k] += (q * b) / FS;
        x += (ps[k] % 1) * 2 - 1;
      });
      x = Math.tanh(x * 1.3);
      o[i] = (f(x) * 0.5 + g(x) * 0.8) * ss(0, 0.025, t) * (1 - ss(0.8, 1.02, t));
    }
    return norm(o, 0, 0.7);
  },
  silbido() {
    const o = buf(0.8);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        q = t < 0.32 ? 1700 + 1500 * ss(0, 0.28, t) : 3200 - 1500 * ss(0.36, 0.72, t);
      p += q / FS;
      o[i] =
        (sin(2 * PI * p) + rz() * 0.07) * ss(0, 0.03, t) * (1 - ss(0.62, 0.78, t)) * (t > 0.31 && t < 0.37 ? 0.15 : 1);
    }
    return norm(o, 0, 0.5);
  },
  ave1() {
    const o = buf(0.9);
    for (let k = 0; k < 5; k++) {
      let p = 0;
      const s = Math.round((k * 0.15 + ar() * 0.02) * FS),
        f = 3300 + ar() * 900;
      for (let i = 0; i < 0.085 * FS; i++) {
        const t = i / FS / 0.085;
        p += (f + 1300 * sin(t * PI)) / FS;
        o[s + i] += sin(2 * PI * p) * sin(t * PI) ** 1.5;
      }
    }
    return norm(o, 0, 0.5);
  },
  ave2() {
    const o = buf(1.1);
    [
      [0, 2500, 2100, 0.26],
      [0.34, 2100, 2900, 0.2],
      [0.6, 2900, 1900, 0.36],
    ].forEach(([t0, a, b, d]) => {
      let p = 0;
      const s = Math.round(t0 * FS);
      for (let i = 0; i < d * FS; i++) {
        const t = i / FS / d;
        p += (lerp(a, b, t) + 90 * sin((i / FS) * 190)) / FS;
        o[s + i] += sin(2 * PI * p) * sin(t * PI) ** 0.7;
      }
    });
    return norm(o, 0, 0.45);
  },
  coqui() {
    const o = buf(0.6);
    let p = 0;
    for (let i = 0; i < 0.1 * FS; i++) {
      const t = i / FS / 0.1;
      p += 1180 / FS;
      o[i] = sin(2 * PI * p) * sin(t * PI) * 0.7;
    }
    const s = Math.round(0.14 * FS);
    for (let i = 0; i < 0.24 * FS; i++) {
      const t = i / FS / 0.24;
      p += (1950 + 420 * t) / FS;
      o[s + i] = sin(2 * PI * p) * sin(t * PI);
    }
    return norm(o, 0, 0.4);
  },
  grillos() {
    const o = buf(2.4);
    for (let c = 0; c < 4; c++) {
      const f = 3900 + c * 330,
        r = 2.5 + Math.round(c * 1.4) / 1.2,
        ph = ar();
      for (let i = 0; i < o.length; i++) {
        const t = i / FS,
          u = (t * r + ph) % 1,
          q = u < 0.42 ? max(0, sin((u / 0.42) * PI)) * max(0, sin(t * 2 * PI * (31 + c * 2))) : 0;
        o[i] += q * sin(2 * PI * f * t) * (0.4 + 0.2 * c);
      }
    }
    return norm(lazo(o, 0.2), 0.07);
  },
  trueno() {
    const o = buf(5);
    const f = filtro('lp', 210, 0.8),
      g = filtro('lp', 1400, 0.6),
      h = [0, 0.12, 0.5, 0.9, 1.6].map((t) => [t + ar() * 0.15, 0.35 + ar() * 0.9]);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      let e = 0;
      for (const [a, d] of h) if (t > a) e += min(1, (t - a) * 30) * exp(-(t - a) / d);
      const w = rz();
      o[i] = f(w) * e * 3 + g(w) * (t < 0.35 ? exp(-t / 0.07) * 0.9 : 0);
    }
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.4)),
      0,
      0.9,
    );
  },
  fuego() {
    const o = buf(2.6);
    const f = filtro('lp', 260),
      g = filtro('bp', 2800, 0.6);
    let e = 0;
    for (let i = 0; i < o.length; i++) {
      if (ar() < 0.0009) e = 0.3 + ar();
      e *= 0.994;
      o[i] = f(rz()) * 0.9 + g(rz()) * e * 1.9;
    }
    return norm(lazo(o, 0.3), 0.12);
  },
  // música
  bombo() {
    const o = buf(0.36);
    bum(o, 0, 190, 47, 1, 0.1);
    ruido(o, 0, 0.35, 0.0005, 0.004, filtro('hp', 2000));
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.7)),
      0,
      0.95,
    );
  },
  tam1() {
    const o = buf(0.3);
    bum(o, 0, 265, 176, 1, 0.06);
    modos(o, 0, [352, 497], 0.25, 0.035);
    ruido(o, 0, 0.4, 0.0005, 0.008, filtro('bp', 1900, 0.7));
    return norm(o, 0, 0.85);
  },
  tam2() {
    const o = buf(0.42);
    bum(o, 0, 150, 92, 1, 0.11);
    ruido(o, 0, 0.28, 0.0008, 0.012, filtro('lp', 1300));
    return norm(o, 0, 0.9);
  },
  palo() {
    const o = buf(0.09);
    modos(o, 0, [1720, 2440, 3600], 0.6, 0.009);
    return norm(o, 0, 0.6);
  },
  guiL() {
    const o = buf(0.17);
    const f = filtro('hp', 3600),
      g = filtro('bp', 6800, 0.7);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        d = abs(sin(t * PI * (330 + 900 * t)));
      o[i] = (f(rz()) * 0.5 + g(rz())) * (0.3 + 0.7 * d ** 6) * ss(0, 0.02, t) * (1 - ss(0.1, 0.165, t));
    }
    return norm(o, 0, 0.6);
  },
  guiC() {
    const o = buf(0.055);
    const f = filtro('hp', 4200);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      o[i] = f(rz()) * min(1, t * 900) * exp(-t / 0.013);
    }
    return norm(o, 0, 0.55);
  },
  palma() {
    const o = buf(0.26);
    const f = filtro('bp', 1500, 0.9);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      let e = 0;
      for (const a of [0, 0.011, 0.023]) if (t >= a) e += exp(-(t - a) / 0.005);
      if (t > 0.023) e += exp(-(t - 0.023) / 0.05) * 0.7;
      o[i] = f(rz()) * e;
    }
    return norm(o, 0, 0.8);
  },
  bajo() {
    const o = buf(0.5);
    let a = 0,
      b = 0,
      p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      p += 65.41 / FS;
      const x = ((p % 1) * 2 - 1) * 0.6 + (p % 1 < 0.5 ? 0.35 : -0.35) + sin(2 * PI * p) * 0.7,
        q = 0.035 + 0.17 * exp(-t / 0.07);
      a += q * (x - b);
      b += q * (a - b);
      o[i] = b * min(1, t * 300) * exp(-t / 0.28);
    }
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.8)),
      0,
      0.9,
    );
  },
  metal() {
    const o = buf(0.62);
    const ps = [0, 0, 0, 0];
    let a = 0,
      b = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        s = 1 - 0.05 * exp(-t / 0.018) + 0.004 * sin(t * 36);
      let x = 0;
      [1, 1.006, 0.994, 2.003].forEach((k, j) => {
        ps[j] += (261.63 * k * s) / FS;
        x += ((ps[j] % 1) * 2 - 1) * (j === 3 ? 0.35 : 0.5);
      });
      const q = 0.08 + 0.5 * ss(0, 0.035, t) * exp(-t / 0.33);
      a += q * (x - a);
      b += q * (a - b);
      o[i] = b * ss(0, 0.014, t) * exp(-max(0, t - 0.09) / 0.16);
    }
    return norm(o, 0, 0.7);
  },
  acor() {
    const o = buf(0.42);
    const ps = [0, 0, 0];
    const f = filtro('bp', 1500, 0.6),
      g = filtro('hp', 240);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      let x = 0;
      [1, 1.008, 2.01].forEach((k, j) => {
        ps[j] += (261.63 * k) / FS;
        x += (ps[j] % 1 < 0.32 ? 0.7 : -0.33) * (j === 2 ? 0.5 : 1);
      });
      o[i] = g(x * 0.45 + f(x) * 0.8) * ss(0, 0.01, t) * (1 - ss(0.17, 0.34, t));
    }
    return norm(o, 0, 0.6);
  },
});
export const MU = {};
export let cola = Object.keys(GEN);
export const cocinar = (ms) => {
  const t = performance.now();
  while (cola.length && performance.now() - t < ms) {
    const k = cola.shift();
    MU[k] = GEN[k]();
  }
  if (cola.length) setTimeout(() => cocinar(12), 16);
};
