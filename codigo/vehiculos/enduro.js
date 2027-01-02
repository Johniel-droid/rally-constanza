import * as T from 'three';
import { PI, abs, cos, exp, hypot, lerp, max, min, sin, ss } from '../nucleo/mate.js';
import { elip, smin, tallar } from './piel.js';

/* ═════════ EL CASCO DE MONTE ═════════
   Esculpido como el cuerpo: la calota, la quijada que sale hacia adelante, la ventana de los ojos hundida de verdad y las
   tomas de aire son un solo volumen. Encima van la visera, que es una pieza gruesa con sus nervios, y las gafas. */
const casco = (x, y, z) => {
  const ax = abs(x);
  let d = elip(ax, y, z, 0, 0.014, -0.006, 0.121, 0.13, 0.142);
  d = smin(d, elip(ax, y, z, 0, -0.06, -0.004, 0.108, 0.078, 0.118), 0.03);
  // quijada: una barra que envuelve la boca y termina en punta
  const q = elip(ax, y, z, 0, -0.077, 0.078, 0.086 - 0.16 * max(0, z - 0.1), 0.049, 0.118);
  d = smin(d, q, 0.035);
  // por abajo corta recto, bajando un poco hacia la barbilla
  d = max(d, -(y + 0.116 + 0.1 * max(0, z)));
  // lomo de la coronilla y dos nervios a los lados
  const ar = ss(0.03, 0.09, y);
  d -= 0.0045 * ar * exp(-((ax / 0.022) ** 2)) + 0.0035 * ar * exp(-(((ax - 0.07) / 0.012) ** 2));
  // línea que divide la calota de la quijada, y otra por la nuca
  const l = y + 0.022 + 0.42 * max(0, 0.055 - z) * 0.5;
  d += 0.0032 * exp(-((l / 0.0042) ** 2)) * ss(0.075, 0.05, z);
  // ventana de los ojos
  const c = (v, m, r) => max(0, abs(v) - m + r),
    caja = (X, Y, Z, a, b, e, r) => hypot(c(X, a, r), c(Y, b, r), c(Z, e, r)) - r;
  d = max(d, -caja(ax, y - 0.012 - 0.12 * ax * ax, z - 0.152, 0.101, 0.049, 0.085, 0.022));
  // bocas de la quijada: dos a los lados y una en el centro; y las de la frente
  d = max(d, -caja(ax - 0.047, y + 0.073 - (ax - 0.047) * 0.35, z - 0.18, 0.015, 0.011, 0.05, 0.006));
  d = max(d, -caja(ax, y + 0.078, z - 0.2, 0.017, 0.013, 0.03, 0.006));
  d = max(d, -caja(ax - 0.045, y - 0.118, z - 0.05, 0.007, 0.03, 0.012, 0.006));
  return d;
};
const HECHOS = new Map();
/* la concha con su sitio en el lienzo del casco (el mismo de los demás) y la sombra de sus huecos */
export const concha3 = (cel) => {
  let g = HECHOS.get(cel);
  if (!g) {
    const { P, N, I } = tallar(casco, cel, [-0.14, -0.15, -0.165, 0.28, 0.305, 0.38]),
      n = I.length,
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      c = new Float32Array(n * 3),
      uv = new Float32Array(n * 2);
    const S = [];
    for (let i = 0; i < P.length; i += 3) {
      const [x, y, z, a, b, e] = [P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2]];
      let s = 0;
      for (const h of [0.008, 0.02, 0.04]) s += max(0, h - casco(x + a * h, y + b * h, z + e * h)) / h;
      const hondo = z > 0.06 && (abs(y - 0.012) < 0.05 ? z < 0.088 && abs(x) < 0.1 : false);
      S.push(hondo ? 0.05 : max(0.12, 1 - s * 0.5));
    }
    for (let i = 0; i < n; i += 3) {
      const u = [];
      for (let j = 0; j < 3; j++) {
        const v = I[i + j] * 3,
          k = i + j,
          [x, y, z] = [P[v], P[v + 1], P[v + 2]];
        pos.set([x, y, z], k * 3);
        nor.set([N[v], N[v + 1], N[v + 2]], k * 3);
        c.fill(S[I[i + j]], k * 3, k * 3 + 3);
        u.push(Math.atan2(x, z) / (2 * PI) + 0.5);
        uv[k * 2 + 1] = Math.asin(max(-1, min(1, y / (hypot(x, y, z) || 1)))) / PI + 0.5;
      }
      // los que cruzan la nuca
      const m = max(...u);
      for (let j = 0; j < 3; j++) uv[(i + j) * 2] = m - u[j] > 0.5 ? u[j] + 1 : u[j];
    }
    g = { pos, nor, c, uv };
    HECHOS.set(cel, g);
  }
  const o = new T.BufferGeometry();
  for (const [k, a, n] of [
    ['position', g.pos, 3],
    ['normal', g.nor, 3],
    ['color', g.c, 3],
    ['uv', g.uv, 2],
  ])
    o.setAttribute(k, new T.BufferAttribute(a.slice(), n));
  return o;
};
/* malla de una superficie `f(s, t)` de -1 a 1 y de 0 a 1, con el color de cada cuadro */
const manto = (f, color, a, b, dos) => {
  const p = [],
    c = [],
    C = new T.Color(),
    tri = (v, k) => {
      C.set(k);
      for (const q of v) {
        p.push(...q);
        c.push(C.r, C.g, C.b);
      }
    };
  for (let j = 0; j < b; j++)
    for (let i = 0; i < a; i++) {
      const s = [(i / a) * 2 - 1, ((i + 1) / a) * 2 - 1],
        t = [j / b, (j + 1) / b],
        q = [f(s[0], t[0]), f(s[1], t[0]), f(s[1], t[1]), f(s[0], t[1])],
        k = color((s[0] + s[1]) / 2, (t[0] + t[1]) / 2);
      tri(dos ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]], k);
    }
  return [p, c];
};
const junta = (L) => {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      L.flatMap((l) => l[0]),
      3,
    ),
  );
  g.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      L.flatMap((l) => l[1]),
      3,
    ),
  );
  g.computeVertexNormals();
  return g;
};
/* la visera: nace en la frente, sale larga y algo levantada, con las puntas caídas */
const visera = (q, n) => {
  const neg = 0x15181b,
    f = (h) => (s, t) => {
      const A = abs(s),
        an = lerp(0.108, 0.082, t ** 1.4),
        // de lado baja hasta los tornillos
        cae = 0.062 * A ** 3.2 * (1 - 0.45 * t),
        x = s * an,
        z = lerp(0.055 - 0.075 * A ** 2.5, 0.262 - 0.05 * A ** 2.4, t),
        y = 0.118 + 0.032 * sin(t * 1.9) - cae - 0.012 * t * t,
        // dos canales y un lomo central
        r =
          0.005 * exp(-((s / 0.2) ** 2)) -
          0.0045 * exp(-(((A - 0.42) / 0.09) ** 2)) * ss(0.05, 0.3, t) * ss(1, 0.85, t);
      return [x, y + r + h, z];
    },
    pinta = (s, t) => {
      const A = abs(s);
      if (t > 0.93 || A > 0.94) return neg;
      if (A < 0.13) return q.k2;
      if (A > 0.34 && A < 0.52 && t > 0.14 && t < 0.9) return neg;
      return A > 0.62 && t > 0.45 + (1 - A) ? q.k2 : q.k1;
    },
    arr = f(0.0035),
    aba = f(-0.0035),
    L = [manto(arr, pinta, n * 2, n, 0), manto(aba, () => 0x101214, n, max(3, n >> 1), 1)];
  // canto
  const canto = (g, m, dos) =>
    L.push(
      manto(
        (s, t) => g(s, t),
        () => neg,
        m,
        1,
        dos,
      ),
    );
  canto((s, t) => (t ? arr : aba)(s, 1), n, 0);
  for (const e of [-1, 1]) canto((s, t) => (t ? arr : aba)(e, (s + 1) / 2), n, e > 0 ? 1 : 0);
  return junta(L);
};
/* las gafas: lente que abraza la cara, con el hueco de la nariz */
const enGafa = (s, t, h) => {
  const a = s * 0.94,
    R = 0.1 + h,
    y = lerp(-0.033 + 0.017 * exp(-((s / 0.17) ** 2)) + 0.006 * s * s, 0.036 - 0.004 * s * s, t);
  return [sin(a) * R, 0.012 + y * (1 - 0.3 * abs(s) ** 5), 0.03 + cos(a) * R + 0.004 * sin(t * PI)];
};
const MIRAS = [
  [0x07090b, 0x1d2429, 0x3c474e],
  [0x8a4a08, 0xe2a233, 0xffe08a],
  [0x0a2f86, 0x2f7be0, 0x8fe0ff],
  [0x6f7d84, 0xa9bbc3, 0xdfeaee],
  [0x1420b8, 0x7a1fd6, 0xff5a1e],
];
const lente = (vi, n) => {
  const M = MIRAS[vi].map((c) => new T.Color(c)),
    c = new T.Color(),
    g = new T.PlaneGeometry(2, 1, n, max(4, n >> 1)),
    P = g.attributes.position,
    C = [];
  for (let i = 0; i < P.count; i++) {
    const s = P.getX(i),
      t = P.getY(i) + 0.5;
    P.setXYZ(i, ...enGafa(s * 0.96, 0.04 + t * 0.92, 0.0015));
    // espejo: el color cambia en diagonal y lleva el cielo reflejado arriba
    const u = min(0.999, max(0, t * 0.75 + s * 0.28 + 0.12)) * 2,
      k = u | 0;
    c.copy(M[k]).lerp(M[k + 1] || M[2], u - k);
    c.lerp(new T.Color(0xffffff), 0.4 * exp(-(((t - 0.8 - s * 0.12) / 0.05) ** 2)) * ss(0.95, 0.5, abs(s)));
    C.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
};
/* todo lo que va sobre la concha: [piezas de tela y goma, lente] */
export const aperos = (q, n) => {
  const P = [],
    p = (c, g) => P.push({ c, g }),
    neg = 0x15181b,
    L = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * PI,
      k = (v) => Math.sign(v) * abs(v) ** 0.62;
    L.push(new T.Vector3(...enGafa(k(cos(a)), 0.5 + 0.5 * k(sin(a)), -0.001)));
  }
  const cu = new T.CatmullRomCurve3(L, true);
  p(neg, new T.TubeGeometry(cu, n * 4, 0.0085, max(5, n >> 1), true));
  p(
    q.k2,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        L.map((v) =>
          v
            .clone()
            .multiplyScalar(1.03)
            .setY(v.y * 1.02),
        ),
      ),
      n * 4,
      0.0026,
      4,
      true,
    ),
  );
  // espuma entre la gafa y la cara
  const E = junta([
    manto(
      (s, t) => enGafa(s * 1.04, t < 0.5 ? -0.12 : 1.12, t < 0.5 ? -0.004 + 0.004 * t : -0.004),
      () => 0x22262a,
      n,
      2,
      0,
    ),
  ]);
  P.push({ v: 1, g: E });
  // correa: da la vuelta por fuera de la calota
  for (const [dy, w, c] of [
    [0, 0.019, neg],
    [0.0085, 0.0022, q.k2],
    [-0.0085, 0.0022, q.k2],
  ])
    P.push({
      v: 1,
      g: junta([
        manto(
          (s, t) => {
            const a = PI - s * (PI - 0.92),
              y = 0.014 + dy + (t - 0.5) * w * 2;
            return [sin(a) * (0.1245 + (dy ? 0.0008 : 0)), y, -0.006 + cos(a) * (0.146 + (dy ? 0.0008 : 0))];
          },
          () => c,
          n * 3,
          1,
          1,
        ),
      ]),
    });
  P.push({ v: 1, g: visera(q, n) });
  for (const e of [-1, 1]) {
    // tornillo de la visera
    p(0xc3c9cd, new T.CylinderGeometry(0.0085, 0.0095, 0.006, n).rotateZ(PI / 2).translate(e * 0.1215, 0.062, -0.012));
    p(neg, new T.CylinderGeometry(0.004, 0.004, 0.0065, 6).rotateZ(PI / 2).translate(e * 0.1222, 0.062, -0.012));
    // rejilla de las bocas
    for (let i = 0; i < 3; i++)
      p(
        0x2c3237,
        new T.BoxGeometry(0.03, 0.002, 0.004).rotateZ(e * 0.35).translate(e * 0.047, -0.073 + (i - 1) * 0.0065, 0.143),
      );
  }
  for (let i = 0; i < 3; i++)
    p(0x2c3237, new T.BoxGeometry(0.034, 0.0022, 0.004).translate(0, -0.078 + (i - 1) * 0.0075, 0.178));
  // forro en el cuello
  p(
    neg,
    new T.TorusGeometry(1, 0.085, 6, n * 2)
      .rotateX(PI / 2)
      .scale(0.082, 0.16, 0.092)
      .translate(0, -0.112, -0.002),
  );
  return [P, lente(q.vi, n * 2)];
};
