import {
  PI,
  abs,
  atan2,
  clamp,
  cos,
  hypot,
  lerp,
  max,
  min,
  rng,
  sin,
  ss,
  barajar,
} from "../nucleo/mate.js";

/* ───────── CIRCUITOS DE MOTOCROSS: trazados cerrados, inventados para el juego. Recta de salida, dos vueltas y meta ───────── */
const CIRC = [
  [
    [0, 0],
    [0, 150],
    [34, 150],
    [34, 40, 12],
    [68, 40, 12],
    [68, 165],
    [130, 165],
    [130, 102],
    [98, 102],
    [98, 22],
    [132, 22],
    [132, -42],
  ],
  [
    [0, 0, 16],
    [0, 190, 18],
    [52, 236, 18],
    [104, 190, 18],
    [74, 128, 20],
    [46, 62, 18],
    [98, 28, 18],
    [142, 92, 20],
    [152, 200, 18],
    [204, 200, 18],
    [196, 60, 20],
    [166, -34, 18],
  ],
  [
    [0, 0],
    [0, 122],
    [36, 122],
    [36, 72],
    [72, 72],
    [72, 134],
    [108, 134],
    [108, 62],
    [144, 62],
    [144, 152],
    [180, 152],
    [180, 12],
    [132, -38],
  ],
  [
    [0, 0],
    [0, 168],
    [72, 168],
    [72, 112],
    [36, 112],
    [36, 44],
    [102, 44],
    [102, 172],
    [140, 172],
    [140, 96],
    [176, 96],
    [176, -26],
  ],
  [
    [0, 0],
    [0, 142, 14],
    [44, 178, 14],
    [86, 142, 14],
    [52, 94, 14],
    [38, 44, 13],
    [92, 60, 14],
    [126, 112, 14],
    [126, 192],
    [166, 192],
    [166, 48],
    [122, -34],
  ],
];
const LMX = {
  mesa: 36,
  doble: 36,
  salto: 27,
  triple: 47,
  dubis: 42,
  ritmo: 54,
};
const LABX = {
  mesa: [10],
  doble: [9],
  salto: [9],
  triple: [10],
  ritmo: [],
  dubis: [],
};
const perfilMX = (f, u) => {
  const c = (a, b, h) =>
      u <= a || u > b
        ? 0
        : h * ((u - a) / (b - a)) * Math.sqrt((u - a) / (b - a)),
    m = (a, b, d, e, h) => h * ss(a, b, u) * (1 - ss(d, e, u));
  return f === "mesa"
    ? u <= 10
      ? c(0, 10, 1.9)
      : 1.9 * (1 - ss(20, 34, u))
    : f === "doble"
      ? u <= 9
        ? c(0, 9, 1.65)
        : max(1.65 * (1 - ss(9, 14, u)), m(13, 19, 20, 34, 1.55))
      : f === "salto"
        ? u <= 9
          ? c(0, 9, 1.55)
          : 1.55 * (1 - ss(9, 26, u))
        : f === "triple"
          ? u <= 10
            ? c(0, 10, 1.95)
            : max(
                1.95 * (1 - ss(10, 14.5, u)),
                m(12.5, 16.5, 17, 21, 1),
                m(20, 26, 27, 45, 1.6),
              )
          : f === "dubis"
            ? u > 1 && u < 41
              ? 0.27 * (1 - cos(((u - 1) / 5) * 2 * PI))
              : 0
            : f === "ritmo"
              ? u > 2 && u < 52
                ? 0.46 * (1 - cos(((u - 2) / 10) * 2 * PI))
                : 0
              : 0;
};
export const SMX = 112;
export function trazarMX(st) {
  const P = CIRC[st.mx - 1].map((p) => [
      p[0] * (st.esp ? -1 : 1),
      p[1],
      p[2] || 11,
    ]),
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
    ult = "";
  for (const [s0, l] of R0) {
    let u = s0 + (s0 < 1 ? 26 : 9);
    const fin = s0 + l - 15;
    while (u < fin - 26) {
      if (u > fv - 62 && u < fv + 30) {
        u = fv + 30;
        continue;
      }
      if (!bag.length)
        bag = barajar(
          [
            "mesa",
            "doble",
            "ritmo",
            "triple",
            "dubis",
            "mesa",
            "salto",
            "doble",
          ],
          r,
        );
      let k = bag.findIndex(
        (f) =>
          LMX[f] <= fin - u &&
          f !== ult &&
          !(u < fv - 20 && u + LMX[f] > fv - 20 && u < fv + 30),
      );
      if (k < 0) {
        if (
          27 <= fin - u &&
          ult !== "salto" &&
          !(u + 27 > fv - 20 && u < fv + 30)
        ) {
          bag.push("salto");
          k = bag.length - 1;
        } else break;
      }
      const f = bag.splice(k, 1)[0],
        a = Math.round(u);
      ult = f;
      for (let i = 0; i <= LMX[f]; i++)
        B[(a + i) % L] = max(B[(a + i) % L], perfilMX(f, i));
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
  const k0 = T.H.map(
    (h, i) => (T.H[min(N2 - 1, i + 1)] - T.H[max(0, i - 1)]) / 2,
  );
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
        for (let i = s - 1; i < s + c.l + 2; i++)
          if (i < N2) pp[i] = Math.sign(c.a) * min(1, abs(c.a) / 75);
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
