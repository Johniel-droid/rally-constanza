import { PI, abs, cos, exp, floor, lerp, max, min, rng, sin, sqrt, ss, vn } from '../nucleo/mate.js';

/* ═════════ SONIDO: todo se sintetiza aquí, sin archivos ═════════ */
export const FS = 32000;
export const ar = rng(4242);
export const rz = () => ar() * 2 - 1;
const buf = (s) => new Float32Array(Math.round(s * FS));
export const filtro = (t, f, q = 0.7) => {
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
export const norm = (o, rms, pk = 0.95) => {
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
export const GEN = {};
/* petardo del escape: tres que no suenan iguales */
const petardo = (n) => {
  const o = buf(0.3),
    D = [118, 151, 97][n];
  ruido(o, 0, 1.4, 0.0005, 0.007 + n * 0.003, filtro('lp', 5200 - n * 900));
  bum(o, 0, 300 - n * 50, 84 - n * 10, 1, 0.02 + n * 0.007);
  if (n === 2) ruido(o, 0.026, 0.8, 0.0006, 0.009, filtro('bp', 1500, 0.7));
  for (let i = D; i < o.length; i++) o[i] -= 0.62 * o[i - D];
  ruido(o, 0.012, 0.16, 0.01, 0.045, filtro('bp', 800, 0.6));
  return norm(
    pasar(o, (x) => Math.tanh(x * 2.2)),
    0,
    0.92,
  );
};
/* bocina: lengüetas que vibran dentro de una trompa. `L` son las notas y cuándo entra cada una */
const corneta = (L, dur, luz, nasal) => {
  const fin = max(...L.map((q) => q[1])) + dur + 0.14,
    o = buf(fin),
    f = filtro('lp', luz),
    g = filtro('bp', 1180, nasal),
    h = filtro('bp', 2350, nasal),
    sola = L.some((q) => q[1] > 0),
    ps = L.map(() => 0);
  for (let i = 0; i < o.length; i++) {
    const t = i / FS;
    let x = 0;
    L.forEach(([q, t0], k) => {
      const u = t - t0;
      if (u < 0) return;
      const hasta = sola && k < L.length - 1 ? L[k + 1][1] - t0 : dur + (sola ? 0.25 : 0),
        a = min(1, u / 0.014) * (1 - ss(hasta - 0.012, hasta + 0.02, u));
      ps[k] += (q * (1 - 0.1 * exp(-u / 0.02)) * (1 + 0.002 * sin(u * 37))) / FS;
      const v = ps[k] % 1;
      x += (v < 0.28 ? 1 : -0.39) * a; // pulso angosto: muchos armónicos
    });
    x = Math.tanh(x * 1.1);
    o[i] = f(x) * 0.4 + g(x) * 0.7 + h(x) * 0.4;
  }
  return norm(o, 0, 0.7);
};
// nombre → función que devuelve la muestra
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
  /* modo Carnaval */
  premio() {
    const o = buf(0.5);
    [
      [0, 1047],
      [0.05, 1319],
      [0.1, 1568],
    ].forEach(([t, f]) => modos(o, t, [f, f * 2], 0.5, 0.07));
    ruido(o, 0, 0.35, 0.001, 0.05, filtro('hp', 3500));
    return norm(o, 0, 0.6);
  },
  pon() {
    const o = buf(0.3);
    modos(o, 0, [784, 1568, 2352], 0.6, 0.07);
    return norm(o, 0, 0.6);
  },
  soplo() {
    const o = buf(1.1),
      f = filtro('bp', 900, 0.5),
      g = filtro('hp', 2600);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        w = rz();
      p += (170 + 320 * ss(0, 0.35, t)) / FS;
      o[i] =
        (f(w) * 1.3 + g(w) * 0.5 * ss(0, 0.2, t) + sin(2 * PI * p) * 0.35) *
        min(1, t * 40) *
        exp(-max(0, t - 0.25) / 0.28);
    }
    return norm(o, 0, 0.85);
  },
  boom() {
    const o = buf(1.5),
      f = filtro('lp', 900, 0.7),
      g = filtro('lp', 150, 0.9);
    bum(o, 0, 130, 34, 1.4, 0.22);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        w = rz();
      o[i] += f(w) * exp(-t / 0.16) * 1.6 + g(w) * exp(-t / 0.5) * 2.4;
    }
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.8)),
      0,
      0.95,
    );
  },
  escudo() {
    const o = buf(0.9);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      let x = 0;
      for (const k of [1, 1.5, 2.02]) x += sin(2 * PI * 330 * k * t + 2.5 * sin(t * 21)) / k;
      o[i] = x * ss(0, 0.12, t) * exp(-max(0, t - 0.15) / 0.22);
    }
    return norm(o, 0, 0.55);
  },
  resbala() {
    const o = buf(0.8),
      f = filtro('bp', 1500, 2.2);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      p += (980 - 420 * ss(0.1, 0.75, t) + 60 * sin(t * 90)) / FS;
      o[i] = ((p % 1) * 2 - 1) * 0.35 + f(rz()) * 1.1;
      o[i] *= ss(0, 0.03, t) * (1 - ss(0.45, 0.78, t));
    }
    return norm(o, 0, 0.6);
  },
  apaga() {
    const o = buf(1.2);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS;
      p += (340 * exp(-t / 0.34) + 24) / FS;
      o[i] = (((p % 1) * 2 - 1) * 0.6 + sin(2 * PI * p) * 0.7) * min(1, t * 90) * (1 - ss(0.8, 1.18, t));
    }
    return norm(o, 0, 0.7);
  },
  tiro() {
    const o = buf(0.4);
    bum(o, 0, 420, 120, 1, 0.07);
    ruido(o, 0, 0.5, 0.001, 0.05, filtro('bp', 1200, 0.7));
    return norm(o, 0, 0.8);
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
    // primero el golpe sordo, enseguida la lata que se arruga en muchos quiebres y al final lo que cae
    const o = buf(1.7);
    bum(o, 0, 118, 34, 1.2, 0.11);
    bum(o, 0.035, 76, 30, 0.7, 0.13);
    ruido(o, 0, 1, 0.0008, 0.035, filtro('lp', 3600));
    for (let k = 0; k < 26; k++) {
      const t = 0.008 + ar() ** 1.7 * 0.3,
        a = 0.75 * exp(-t * 4);
      ruido(o, t, a, 0.0006, 0.006 + ar() * 0.014, filtro('bp', 700 + ar() * 2600, 1.1));
      modos(o, t, [240 + ar() * 500, 800 + ar() * 1200], a * 0.24, 0.02 + ar() * 0.05);
    }
    modos(o, 0.004, [163, 297, 511, 872, 1390], 0.42, 0.14);
    for (let k = 0; k < 9; k++)
      modos(o, 0.45 + ar() * 0.9, [1400 + ar() * 3600, 2600 + ar() * 3000], 0.1, 0.012 + ar() * 0.02);
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.9)),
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
    // goma que se agarra y se suelta: dos llantas que no chillan igual, con la frecuencia temblando
    const o = buf(2.2),
      B1 = [filtro('bp', 880, 3), filtro('bp', 1650, 3), filtro('bp', 2700, 2.5)],
      no = filtro('bp', 1900, 0.8),
      hp = filtro('hp', 420);
    let p = 0,
      q = 0,
      j = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        w = rz();
      j += 0.02 * (w - j); // temblor rápido de la goma
      p += (610 + 120 * vn(t * 7, 5) + 420 * j) / FS;
      q += (742 + 150 * vn(t * 5.3, 9) + 520 * j) / FS;
      const s =
        Math.tanh(4 * ((p % 1) * 2 - 1)) * (0.5 + 0.6 * vn(t * 19, 8)) +
        Math.tanh(4 * ((q % 1) * 2 - 1)) * (0.3 + 0.7 * vn(t * 11, 3));
      o[i] = hp(B1[0](s) + B1[1](s) * 0.8 + B1[2](s) * 0.35 + no(w) * 0.5);
    }
    return norm(lazo(o, 0.4), 0.13);
  },
  choque() {
    const o = buf(0.42);
    bum(o, 0, 175, 66, 0.8, 0.035);
    ruido(o, 0, 0.9, 0.0008, 0.016, filtro('bp', 1400, 0.7));
    for (let k = 0; k < 7; k++) ruido(o, 0.006 + ar() * 0.07, 0.4, 0.0006, 0.007, filtro('bp', 900 + ar() * 2400, 1.1));
    modos(o, 0, [232, 541, 980, 1730], 0.42, 0.035);
    modos(o, 0.05, [430, 1290], 0.24, 0.022);
    return norm(o, 0, 0.87);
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
    // las suspensiones llegan al tope: goma, resorte y todo lo suelto que va adentro
    const o = buf(0.7);
    bum(o, 0, 104, 36, 1.1, 0.085);
    bum(o, 0.07, 82, 40, 0.5, 0.06);
    ruido(o, 0, 0.7, 0.002, 0.03, filtro('lp', 700));
    ruido(o, 0.014, 0.42, 0.01, 0.08, filtro('bp', 1500, 0.6));
    modos(o, 0.01, [94, 188, 301], 0.25, 0.09);
    for (let k = 0; k < 6; k++) modos(o, 0.03 + ar() * 0.16, [700 + ar() * 1900], 0.07, 0.018);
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
  pop0: () => petardo(0),
  pop1: () => petardo(1),
  pop2: () => petardo(2),
  aleteo() {
    // el aire que el turbo devuelve a golpes
    const o = buf(0.11),
      f = filtro('bp', 1500, 1.1),
      g = filtro('bp', 520, 1.2);
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        w = rz();
      o[i] = (f(w) + g(w) * 0.9) * min(1, t * 260) * exp(-t / 0.021);
    }
    return norm(o, 0, 0.6);
  },
  piedra() {
    const o = buf(0.14);
    modos(o, 0, [640, 1480, 2630, 4100], 0.5, 0.009);
    bum(o, 0, 240, 120, 0.5, 0.014);
    ruido(o, 0, 0.5, 0.0006, 0.005, filtro('bp', 3000, 0.7));
    return norm(o, 0, 0.7);
  },
  arrastre() {
    // las cuatro gomas arando la tierra: grano grueso sobre un fondo que late
    const o = buf(2.6),
      f = filtro('bp', 620, 0.55),
      g = filtro('bp', 1700, 0.6),
      h = filtro('hp', 170);
    let e = 0,
      e2 = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / FS,
        w = rz();
      if (ar() < 0.0035) e = 0.4 + ar() * 0.9;
      if (ar() < 0.016) e2 = ar() ** 2;
      e *= 0.9972;
      e2 *= 0.988;
      o[i] = h(f(w) * (0.5 + 0.5 * vn(t * 27, 4) + e) + g(w) * (0.22 + 0.9 * e2));
    }
    return norm(lazo(o, 0.4), 0.17);
  },
  mojado() {
    const o = buf(2),
      f = filtro('hp', 2400),
      g = filtro('bp', 5200, 0.6);
    let e = 0;
    for (let i = 0; i < o.length; i++) {
      const w = rz();
      if (ar() < 0.006) e = ar();
      e *= 0.993;
      o[i] = f(w) * 0.5 + g(w) * (0.5 + e);
    }
    return norm(lazo(o, 0.3), 0.1);
  },
  cambio() {
    // palanca de siempre: entra el engranaje y golpea el tope
    const o = buf(0.24);
    modos(o, 0, [180, 430, 1120, 2100], 0.4, 0.014);
    ruido(o, 0, 0.4, 0.001, 0.008, filtro('bp', 1900, 0.8));
    bum(o, 0.052, 170, 75, 0.9, 0.022);
    modos(o, 0.052, [260, 690, 1540], 0.35, 0.02);
    return norm(o, 0, 0.65);
  },
  cambioS() {
    // caja secuencial: un martillazo seco y el soplido del pistón
    const o = buf(0.26);
    bum(o, 0, 210, 82, 1, 0.02);
    modos(o, 0, [330, 870, 1760, 3350], 0.5, 0.019);
    ruido(o, 0, 0.7, 0.0005, 0.006, filtro('bp', 2900, 0.8));
    ruido(o, 0.035, 0.3, 0.008, 0.032, filtro('hp', 3200));
    return norm(
      pasar(o, (x) => Math.tanh(x * 1.6)),
      0,
      0.75,
    );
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
  bocina: () =>
    corneta(
      [
        [392, 0],
        [494, 0],
      ],
      0.9,
      3600,
      1.5,
    ), // dos notas, la de cualquier carro de hoy
  bocinaP: () => corneta([[466, 0]], 0.55, 4200, 2.6), // pito de una sola nota, corto y nasal
  bocinaA: () =>
    corneta(
      [
        [155.6, 0],
        [196, 0],
        [233, 0],
      ],
      1.3,
      2300,
      1.1,
    ), // de aire, como la de un camión
  bocinaM: () =>
    corneta(
      [
        [392, 0],
        [392, 0.13],
        [523, 0.26],
        [659, 0.42],
      ],
      0.13,
      3400,
      1.5,
    ), // la de guagua, con musiquita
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
