import { PI, abs, atan2, clamp, cos, hypot, lerp, max, min, rng, sin, ss, barajar } from '../nucleo/mate.js';

/* ───────── CIRCUITOS DE MOTOCROSS: trazados cerrados, inventados para el juego. Recta de salida, dos vueltas y meta ───────── */
/* cada punto: x, z y radio de la curva. Radios de 10 a 15 m son curvas de apoyo con peralte; de 24 en adelante, curvas
   rápidas que se toman a fondo. `bolsa` es la firma del circuito: qué saltos trae y en qué proporción.
   `cerros`: lomas del terreno [x, z, altura, radio] que el trazado sube y baja. */
const CIRC = [
  {
    // El Rodeo: corto, apretado y lleno de saltos, como un estadio
    P: [
      [0, 0, 14],
      [0, 178, 17],
      [38, 178, 17],
      [38, 42, 12],
      [74, 42, 12],
      [74, 206, 30],
      [146, 206, 30],
      [146, 106, 13],
      [110, 100, 12],
      [108, 14, 15],
      [146, 4, 17],
      [134, -62, 28],
    ],
    bolsa: ['doble', 'triple', 'mesa', 'dubis', 'doble', 'salto', 'ritmo'],
    cerros: [
      [110, 140, 5, 42],
      [20, 80, 3, 40],
    ],
  },
  {
    // La Cantera: rectas largas, curvas de cuarta y mesetas altas
    P: [
      [0, 0, 30],
      [0, 205, 40],
      [88, 254, 36],
      [124, 172, 30],
      [72, 98, 26],
      [112, 34, 28],
      [178, 86, 34],
      [184, 222, 30],
      [252, 222, 32],
      [248, 34, 42],
      [176, -62, 40],
    ],
    bolsa: ['meseta', 'salto', 'cumbre', 'doble', 'meseta', 'caida', 'triple'],
    cerros: [
      [90, 230, 11, 58],
      [220, 130, 9, 60],
      [100, 40, -5, 44],
    ],
  },
  {
    // Bajo Yaque: barro, horquillas encadenadas y lomos junto al río
    P: [
      [0, 0, 16],
      [0, 146, 20],
      [42, 146, 20],
      [42, 54, 11],
      [78, 54, 11],
      [78, 170, 22],
      [126, 170, 22],
      [126, 66, 13],
      [160, 66, 13],
      [160, 182, 20],
      [204, 182, 20],
      [204, 4, 34],
      [130, -50, 30],
    ],
    bolsa: ['camello', 'dubis', 'salto', 'camello', 'ritmo', 'doble'],
    cerros: [
      [102, 110, 3.5, 40],
      [180, 80, 5, 46],
    ],
  },
  {
    // Cerro Gordo: se sube a la loma y se baja, con saltos de cumbre
    P: [
      [0, 0, 20],
      [0, 178, 36],
      [80, 184, 32],
      [86, 112, 14],
      [46, 102, 12],
      [44, 38, 20],
      [114, 46, 22],
      [112, 184, 21],
      [158, 188, 21],
      [160, 102, 26],
      [210, 82, 26],
      [200, -44, 38],
    ],
    bolsa: ['cumbre', 'mesa', 'caida', 'doble', 'camello', 'salto'],
    cerros: [
      [96, 160, 19, 74],
      [30, 60, 5, 40],
      [190, 20, 6, 50],
    ],
  },
  {
    // La Nevera: curvas enlazadas y rápidas, de noche y con hielo
    P: [
      [0, 0, 28],
      [0, 150, 32],
      [64, 194, 30],
      [108, 140, 26],
      [62, 86, 24],
      [58, 34, 18],
      [114, 44, 28],
      [142, 120, 28],
      [136, 210, 22],
      [186, 214, 22],
      [194, 40, 38],
      [132, -54, 34],
    ],
    bolsa: ['dubis', 'triple', 'camello', 'doble', 'mesa', 'dubis'],
    cerros: [
      [66, 130, 7, 46],
      [170, 130, 9, 60],
    ],
  },
  {
    // El Estadio: el más corto, de noche y con un salto detrás de otro
    P: [
      [0, 0, 16],
      [0, 132, 17],
      [40, 132, 17],
      [40, 42, 13],
      [80, 42, 13],
      [80, 142, 18],
      [122, 142, 18],
      [118, -46, 30],
    ],
    bolsa: ['triple', 'dubis', 'doble', 'mesa', 'ritmo', 'doble'],
    cerros: [],
  },
  {
    // La Playa: arena honda y lomos entre cocoteros
    P: [
      [0, 0, 24],
      [0, 160, 27],
      [60, 198, 25],
      [98, 142, 20],
      [52, 94, 16],
      [66, 40, 18],
      [122, 46, 24],
      [150, 152, 26],
      [206, 152, 26],
      [200, 8, 36],
      [120, -58, 36],
    ],
    bolsa: ['dubis', 'camello', 'ritmo', 'mesa', 'dubis', 'salto'],
    cerros: [
      [120, 100, 3, 40],
      [30, 90, 2.5, 34],
    ],
  },
  {
    // Tierra Roja: rápido, con mesetas y caídas en el terreno de bauxita
    P: [
      [0, 0, 32],
      [0, 230, 38],
      [90, 272, 36],
      [150, 200, 32],
      [98, 142, 24],
      [62, 70, 24],
      [132, 30, 28],
      [202, 92, 32],
      [230, 250, 34],
      [300, 250, 34],
      [300, 40, 44],
      [210, -72, 44],
    ],
    bolsa: ['meseta', 'caida', 'salto', 'cumbre', 'triple', 'meseta'],
    cerros: [
      [110, 230, 12, 62],
      [250, 150, 10, 60],
      [60, 30, -4, 44],
    ],
  },
  {
    // El Ingenio: el más largo, llano y a fondo entre la caña
    P: [
      [0, 0, 34],
      [0, 300, 40],
      [70, 342, 36],
      [132, 290, 30],
      [132, 184, 24],
      [70, 152, 22],
      [70, 62, 24],
      [150, 40, 30],
      [204, 112, 30],
      [204, 320, 34],
      [292, 342, 36],
      [334, 250, 38],
      [272, 152, 28],
      [334, 60, 40],
      [250, -72, 46],
    ],
    bolsa: ['mesa', 'ritmo', 'doble', 'salto', 'camello', 'meseta', 'dubis'],
    cerros: [
      [110, 320, 4, 50],
      [260, 230, 5, 60],
    ],
  },
];
const LMX = {
  mesa: 36,
  doble: 36,
  salto: 27,
  triple: 47,
  dubis: 42,
  ritmo: 54,
  meseta: 50,
  cumbre: 54,
  caida: 52,
  camello: 40,
};
const LABX = {
  mesa: [10],
  doble: [9],
  salto: [9],
  triple: [10],
  ritmo: [],
  dubis: [],
  meseta: [13],
  cumbre: [9, 26],
  caida: [18],
  camello: [],
};
const perfilMX = (f, u) => {
  const c = (a, b, h) => (u <= a || u > b ? 0 : h * ((u - a) / (b - a)) * Math.sqrt((u - a) / (b - a))),
    m = (a, b, d, e, h) => h * ss(a, b, u) * (1 - ss(d, e, u));
  // recepción: baja siempre en rampa larga, para caer en bajada
  if (f === 'meseta') return u <= 13 ? c(0, 13, 2.6) : 2.6 * (1 - ss(24, 48, u));
  if (f === 'cumbre') return u <= 9 ? c(0, 9, 1.35) : max(1.35 * (1 - ss(9, 15, u)), m(12, 24, 33, 53, 2.2));
  if (f === 'caida') return 1.9 * ss(0, 13, u) * (1 - ss(18, 50, u));
  if (f === 'camello') return u > 1 && u < 39 ? 0.5 * (1 - cos(((u - 1) / 19) * 2 * PI)) : 0;
  return f === 'mesa'
    ? u <= 10
      ? c(0, 10, 1.9)
      : 1.9 * (1 - ss(20, 34, u))
    : f === 'doble'
      ? u <= 9
        ? c(0, 9, 1.65)
        : max(1.65 * (1 - ss(9, 14, u)), m(13, 19, 20, 34, 1.55))
      : f === 'salto'
        ? u <= 9
          ? c(0, 9, 1.55)
          : 1.55 * (1 - ss(9, 26, u))
        : f === 'triple'
          ? u <= 10
            ? c(0, 10, 1.95)
            : max(1.95 * (1 - ss(10, 14.5, u)), m(12.5, 16.5, 17, 21, 1), m(20, 26, 27, 45, 1.6))
          : f === 'dubis'
            ? u > 1 && u < 41
              ? 0.27 * (1 - cos(((u - 1) / 5) * 2 * PI))
              : 0
            : f === 'ritmo'
              ? u > 2 && u < 52
                ? 0.46 * (1 - cos(((u - 2) / 10) * 2 * PI))
                : 0
              : 0;
};
export const SMX = 112;
export function trazarMX(st) {
  const Q0 = CIRC[st.mx - 1];
  st.cerros = Q0.cerros.map(([x, z, h, q]) => [x * (st.esp ? -1 : 1), z, h, q]);
  const P = Q0.P.map((p) => [p[0] * (st.esp ? -1 : 1), p[1], p[2]]),
    n = P.length,
    A = [],
    C = [];
  let d = 0;
  const V = (a, b) => {
    const x = b[0] - a[0],
      z = b[1] - a[1],
      l = hypot(x, z);
    return [x / l, z / l, l];
  };
  const F = P.map((b, i) => {
    const u = V(P[(i + n - 1) % n], b),
      w = V(b, P[(i + 1) % n]),
      h0 = atan2(u[0], u[1]);
    let th = atan2(w[0], w[1]) - h0;
    th = atan2(sin(th), cos(th));
    const t = min(b[2] * Math.tan(abs(th) / 2), 0.47 * min(u[2], w[2])),
      r = t / Math.tan(abs(th) / 2);
    return {
      x0: b[0] - u[0] * t,
      z0: b[1] - u[1] * t,
      h0,
      th,
      r,
      x1: b[0] + w[0] * t,
      z1: b[1] + w[1] * t,
      h1: atan2(w[0], w[1]),
    };
  });
  // polilínea fina que empieza pasada la última curva
  const f0 = F[0],
    Q = [[f0.x1 + sin(f0.h1) * 4, f0.z1 + cos(f0.h1) * 4]],
    pon = (x, z) => {
      const q = Q[Q.length - 1];
      d += hypot(x - q[0], z - q[1]);
      Q.push([x, z, d]);
    },
    R0 = [];
  Q[0].push(0);
  for (let i = 1; i <= n; i++) {
    const f = F[i % n],
      s0 = d;
    pon(f.x0, f.z0);
    R0.push([s0, d - s0]);
    const a0 = d,
      g = Math.sign(f.th),
      cx = f.x0 + cos(f.h0) * f.r * g,
      cz = f.z0 - sin(f.h0) * f.r * g,
      m = Math.ceil(abs(f.th) * f.r * 3);
    for (let k = 1; k <= m; k++) {
      const h = f.h0 + (f.th * k) / m;
      pon(cx - cos(h) * f.r * g, cz + sin(h) * f.r * g);
    }
    C.push({
      s: a0,
      l: abs(f.th) * f.r,
      a: (f.th * 180) / PI,
      r: f.r,
      fin: i === n,
    });
  }
  pon(...Q[0]);
  const L = Math.round(d),
    e = d / L,
    LX = [],
    LZ2 = [];
  for (let i = 0, j = 0; i < L; i++) {
    const s = i * e;
    while (j < Q.length - 2 && Q[j + 1][2] < s) j++;
    const a = Q[j],
      b = Q[j + 1],
      u = (s - a[2]) / max(1e-6, b[2] - a[2]);
    LX.push(lerp(a[0], b[0], u));
    LZ2.push(lerp(a[1], b[1], u));
  }
  // saltos en las rectas, con sitio para frenar antes de cada curva
  const r = rng(st.seed * 31 + 5),
    B = new Float32Array(L),
    J = [],
    fv = L - 84;
  let bag = [],
    ult = '';
  for (const [s0, l] of R0) {
    let u = s0 + (s0 < 1 ? 26 : 9);
    const fin = s0 + l - 12;
    while (u < fin - 26) {
      if (u > fv - 62 && u < fv + 30) {
        u = fv + 30;
        continue;
      }
      if (!bag.length) bag = barajar([...Q0.bolsa], r);
      let k = bag.findIndex(
        (f) => LMX[f] <= fin - u && f !== ult && !(u < fv - 20 && u + LMX[f] > fv - 20 && u < fv + 30),
      );
      if (k < 0) {
        if (27 <= fin - u && ult !== 'salto' && !(u + 27 > fv - 20 && u < fv + 30)) {
          bag.push('salto');
          k = bag.length - 1;
        } else break;
      }
      const f = bag.splice(k, 1)[0],
        a = Math.round(u);
      ult = f;
      for (let i = 0; i <= LMX[f]; i++) B[(a + i) % L] = max(B[(a + i) % L], perfilMX(f, i));
      J.push({ s: a, f });
      u = a + LMX[f] + 7 + r() * 6;
    }
  }
  const T = {
      bump: [],
      hole: [],
      curves: [],
      pads: [],
      lips: [],
      notes: [],
      lag: -999,
      X: [],
      Z: [],
      H: [],
      K: [],
      L,
      B: [],
    },
    N2 = (T.N = SMX + L * 2 + 2),
    h0 = f0.h1;
  for (let i = 0; i < N2; i++) {
    if (i < SMX) {
      const q = SMX - i;
      T.X.push(LX[0] - sin(h0) * q);
      T.Z.push(LZ2[0] - cos(h0) * q);
      T.bump.push(0);
    } else {
      const j = (i - SMX) % L;
      T.X.push(LX[j]);
      T.Z.push(LZ2[j]);
      T.bump.push(B[j]);
    }
    T.hole.push(0);
  }
  let ph = h0;
  for (let i = 0; i < N2; i++) {
    const a = max(0, i - 1),
      b = min(N2 - 1, i + 1);
    let h = atan2(T.X[b] - T.X[a], T.Z[b] - T.Z[a]);
    h = ph + atan2(sin(h - ph), cos(h - ph));
    ph = h;
    T.H.push(h);
  }
  const k0 = T.H.map((h, i) => (T.H[min(N2 - 1, i + 1)] - T.H[max(0, i - 1)]) / 2);
  T.K = k0.map((_, i) => {
    let t = 0;
    for (let j = -3; j <= 3; j++) t += k0[clamp(i + j, 0, N2 - 1)];
    return t / 7;
  });
  const pp = new Float32Array(N2);
  for (let v = 0; v < 2; v++) {
    const o = SMX + v * L;
    for (const c of C) {
      const s = Math.round(o + c.s);
      T.curves.push({ s, l: c.l, a: c.a });
      T.notes.push({ s, l: c.l, a: c.a, r: c.r });
      if (!c.fin && abs(c.a) > 38)
        for (let i = s - 1; i < s + c.l + 2; i++) if (i < N2) pp[i] = Math.sign(c.a) * min(1, abs(c.a) / 75);
    }
    for (const q of J) {
      T.notes.push({ s: o + q.s - 1, f: q.f });
      for (const l of LABX[q.f]) T.lips.push({ s: o + q.s + l, f: q.f });
    }
  }
  T.per = Array.from(pp, (_, i) => {
    let t = 0;
    for (let j = -5; j <= 5; j++) t += pp[clamp(i + j, 0, N2 - 1)];
    return t / 11;
  });
  T.notes = T.notes.filter((q) => q.s < N2 - 70).sort((a, b) => a.s - b.s);
  return T;
}
