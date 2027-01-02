import * as T from 'three';
import { PI, hypot, lerp, max, min } from '../nucleo/mate.js';
import { ARR, COL, FRE, IZQ } from './malla.js';

/* ═════════ HUECOS DE VERDAD ═════════
   Faros, parrillas, tomas y respiraderos no van pintados: la chapa se recorta con esa forma y adentro se construye lo que
   hay. Cada hueco lleva un borde que sobresale, paredes hacia adentro, un fondo y su contenido: malla, lamas o lámparas. */

/* contorno con las esquinas redondas y los lados largos partidos, para que siga la curva de la chapa */
export const contorno = (p, r = 0.02, paso = 0.075) => {
  const n = p.length,
    o = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n],
      b = p[i],
      c = p[(i + 1) % n],
      u = [a[0] - b[0], a[1] - b[1]],
      v = [c[0] - b[0], c[1] - b[1]],
      lu = hypot(...u) || 1,
      lv = hypot(...v) || 1,
      q = min(r, lu * 0.42, lv * 0.42),
      A = [b[0] + (u[0] / lu) * q, b[1] + (u[1] / lu) * q],
      C = [b[0] + (v[0] / lv) * q, b[1] + (v[1] / lv) * q];
    for (let k = 0; k <= 3; k++) {
      const t = k / 3,
        s = 1 - t;
      o.push([s * s * A[0] + 2 * s * t * b[0] + t * t * C[0], s * s * A[1] + 2 * s * t * b[1] + t * t * C[1]]);
    }
  }
  const l = [];
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length],
      k = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / paso);
    if (hypot(b[0] - a[0], b[1] - a[1]) < 1e-5) return;
    for (let j = 0; j < k; j++) l.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]);
  });
  return l;
};
const area = (p) => p.reduce((t, [x, y], i) => t + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0);
/* tramos de la recta n·p = c que caen dentro del polígono */
const cruces = (p, nx, ny, c) => {
  const t = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      u = a[0] * nx + a[1] * ny - c,
      v = b[0] * nx + b[1] * ny - c;
    if (u < 0 !== v < 0) {
      const k = u / (u - v);
      t.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]);
    }
  });
  t.sort((a, b) => a[0] * -ny + a[1] * nx - (b[0] * -ny + b[1] * nx));
  const o = [];
  for (let i = 0; i + 1 < t.length; i += 2) o.push([t[i], t[i + 1]]);
  return o;
};
/* cada vista de la chapa como superficie: punto a la altura `h` por fuera de la chapa (negativo, hacia adentro) */
const vista = (S, R) => {
  if (R === FRE || R === COL) {
    const at = R === COL ? 1 : 0,
      e = at ? -1 : 1;
    return {
      pon: (x, y, h) => {
        // la normal se inclina en las puntas, donde la cara da la vuelta
        const d = (S.cara(x + 0.015, y, at) - S.cara(x - 0.015, y, at)) / 0.03,
          l = hypot(1, d);
        return [x - (d / l) * h * (h > 0 ? 1 : 0), y, S.cara(x, y, at) + e * (h > 0 ? h / l : h)];
      },
      dir: [0, 0, e],
    };
  }
  if (R === ARR) return { pon: (z, x, h) => [x, S.h(x, z) + 0.003 + h, z], dir: [0, 1, 0] };
  const e = R === IZQ ? 1 : -1;
  return {
    pon: (z, y, h) => [e * (S.w(z) - S.entra({ x: S.w(z), z, nx: 1, nz: 0 }, y) + h), y, z],
    dir: [e, 0, 0],
  };
};
const pieza = () => {
  const P = [],
    C = [],
    c = new T.Color();
  return {
    tri(a, b, d, u) {
      // el orden lo pone quien llama; `u` son los tres colores, o uno para todos
      P.push(...a, ...b, ...d);
      for (let i = 0; i < 3; i++) {
        c.set(Array.isArray(u) ? u[i] : u);
        C.push(c.r, c.g, c.b);
      }
    },
    get n() {
      return P.length;
    },
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.computeVertexNormals();
      return g;
    },
  };
};
/* cuadro a b c d mirando hacia `dir` */
const cuadro = (M, a, b, c, d, dir, u) => {
  const n = [
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    ],
    k = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] > 0,
    w = Array.isArray(u) ? u : [u, u, u, u];
  if (k) {
    M.tri(a, b, c, [w[0], w[1], w[2]]);
    M.tri(a, c, d, [w[0], w[2], w[3]]);
  } else {
    M.tri(a, c, b, [w[0], w[2], w[1]]);
    M.tri(a, d, c, [w[0], w[3], w[2]]);
  }
};
const FONDO = {
  malla: [0.085, 0x050607, 0x17191b],
  barras: [0.07, 0x050607, 0x1a1d1f],
  boca: [0.1, 0x030404, 0x17191b],
  lamas: [0.045, 0x050607, 0x141618],
  faro: [0.07, 0x1b1f22, 0x3a4146],
  farol: [0.03, 0x3a0605, 0x5a0d0a],
};
/* levanta un hueco. Devuelve piezas para `varias` y, si es de luz, su vidrio */
const armar = (S, { R, p, tipo, focos = [], paso = 0.034, n = 5, marco = 0 }, fino) => {
  const v = vista(S, R),
    [prof, neg, pared] = FONDO[tipo],
    l = area(p) < 0 ? p.slice().reverse() : p,
    N = l.length,
    cx = l.reduce((t, q) => t + q[0], 0) / N,
    cy = l.reduce((t, q) => t + q[1], 0) / N,
    fuera = l.map((a, i) => {
      // hacia afuera del contorno, en el plano de la vista
      const b = l[(i + N - 1) % N],
        c = l[(i + 1) % N],
        x = c[1] - b[1],
        y = b[0] - c[0],
        k = hypot(x, y) || 1;
      return [x / k, y / k];
    }),
    borde = (d, h) => l.map(([x, y], i) => v.pon(x + fuera[i][0] * d, y + fuera[i][1] * d, h)),
    brillo = pieza(),
    mate = pieza(),
    metal = pieza(),
    vid = pieza(),
    L = [],
    ancho = tipo === 'faro' ? 0.011 : tipo === 'farol' ? 0.017 : 0.014;
  // borde: sube, da la vuelta y baja hacia adentro
  const A = borde(ancho, 0.0005),
    B = borde(ancho * 0.45, 0.0075),
    C = borde(-0.001, 0.003),
    k0 = marco || (tipo === 'lamas' ? 0x24282b : 0x0d0f11);
  const D = l.map(([x, y]) => v.pon(lerp(cx, x, 0.9), lerp(cy, y, 0.9), -prof));
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N,
      f = fuera[i],
      q = R === ARR ? [f[1], 0, f[0]] : R === FRE || R === COL ? [f[0], f[1], 0] : [0, f[1], f[0]],
      sale = v.dir.map((a, m) => a + q[m] * 0.8),
      entra = v.dir.map((a, m) => a * 0.3 - q[m]);
    cuadro(brillo, A[i], A[j], B[j], B[i], sale, k0);
    cuadro(brillo, B[i], B[j], C[j], C[i], entra, k0);
    cuadro(mate, C[i], C[j], D[j], D[i], entra, [pared, pared, neg, neg]);
  }
  // fondo
  for (const t of T.ShapeUtils.triangulateShape(
    l.map(([x, y]) => new T.Vector2(x, y)),
    [],
  )) {
    const [a, b, c] = t.map((i) => D[i]);
    cuadro(mate, a, b, c, c, v.dir, neg);
  }
  /* cinta plana entre dos puntos de la vista, a la altura h; `an` es su ancho y `cae` cuánto se hunde el borde de abajo */
  const cinta = (M, a, b, an, h, cae, c) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      k = hypot(dx, dy) || 1,
      nx = (-dy / k) * an * 0.5,
      ny = (dx / k) * an * 0.5,
      m = Math.ceil(k / 0.16);
    for (let i = 0; i < m; i++) {
      const u = i / m,
        w = (i + 1) / m,
        p0 = [a[0] + dx * u, a[1] + dy * u],
        p1 = [a[0] + dx * w, a[1] + dy * w];
      cuadro(
        M,
        v.pon(p0[0] - nx, p0[1] - ny, h - cae),
        v.pon(p1[0] - nx, p1[1] - ny, h - cae),
        v.pon(p1[0] + nx, p1[1] + ny, h),
        v.pon(p0[0] + nx, p0[1] + ny, h),
        v.dir,
        c,
      );
    }
  };
  if (tipo === 'malla') {
    const g = fino ? paso : paso * 1.9;
    for (const [nx, ny] of [
      [0.6, 0.8],
      [-0.6, 0.8],
    ]) {
      const V = l.map(([x, y]) => x * nx + y * ny);
      for (let c = min(...V) + g * 0.5; c < max(...V); c += g)
        for (const [a, b] of cruces(l, nx, ny, c)) cinta(metal, a, b, fino ? 0.0062 : 0.011, -0.02, 0, 0x3d444a);
    }
  }
  if (tipo === 'boca') {
    // una aleta que parte el aire, honda
    const Y = l.map((q) => q[1]);
    for (const [a, b] of cruces(l, 0, 1, lerp(min(...Y), max(...Y), 0.5)))
      cinta(mate, a[0] < b[0] ? a : b, a[0] < b[0] ? b : a, 0.012, -0.025, 0.03, 0x24292d);
  }
  if (tipo === 'barras' || tipo === 'lamas') {
    // lamas inclinadas: cada una tapa parte de la de atrás
    const X = l.map((q) => q[R === ARR ? 0 : 1]),
      [a, b] = [min(...X), max(...X)],
      w = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const c = a + w * (i + 0.5);
      for (const [q, r] of R === ARR ? cruces(l, 1, 0, c) : cruces(l, 0, 1, c)) {
        const s = R === ARR ? [r, q] : q[0] < r[0] ? [q, r] : [r, q];
        cinta(mate, s[0], s[1], w * 0.95, -0.005, 0.026, tipo === 'barras' ? 0x24292d : 0x1a1d20);
        cinta(mate, s[0], s[1], 0.004, -0.002, 0, 0x4a5157);
      }
    }
  }
  if (tipo === 'faro') {
    for (const [x, y, r] of focos) {
      const q = v.pon(x, y, -0.03),
        e = v.dir[2] || 1;
      // cañón, aro cromado y lente abombada de cada proyector
      L.push(
        { k: 'm', c: 0xaeb6bb, g: new T.TorusGeometry(r * 1.12, r * 0.14, 8, fino ? 26 : 14).translate(...q) },
        {
          k: 'c',
          c: 0x0a0b0c,
          g: new T.CylinderGeometry(r * 1.12, r * 0.9, 0.05, fino ? 22 : 12, 1, true)
            .rotateX((e * PI) / 2)
            .translate(q[0], q[1], q[2] - e * 0.022),
        },
        {
          k: 'g',
          c: 0xbfcdd6,
          g: new T.SphereGeometry(r, fino ? 20 : 10, fino ? 8 : 4, 0, 7, 0, PI / 2)
            .scale(1, 0.55, 1)
            .rotateX((e * PI) / 2)
            .translate(q[0], q[1], q[2] - e * 0.012),
        },
      );
    }
    // costilla del reflector, por debajo de las lámparas
    const Y = l.map((q) => q[1]),
      y0 = lerp(min(...Y), max(...Y), 0.16);
    for (const [a, b] of cruces(l, 0, 1, y0))
      cinta(brillo, a[0] < b[0] ? a : b, a[0] < b[0] ? b : a, 0.012, -0.022, 0.02, 0x6b747a);
  }
  if (tipo === 'farol') {
    const Y = l.map((q) => q[1]),
      [a, b] = [min(...Y), max(...Y)],
      m = max(2, Math.round((b - a) / 0.026));
    for (let i = 0; i < m; i++)
      for (const [q, r] of cruces(l, 0, 1, lerp(a, b, (i + 0.5) / m)))
        cinta(brillo, q[0] < r[0] ? q : r, q[0] < r[0] ? r : q, ((b - a) / m) * 0.96, -0.008, 0.008, 0x8f120c);
  }
  if (tipo === 'faro') {
    // vidrio por encima, apenas abombado
    const c = v.pon(cx, cy, 0.014),
      cl = 0xdfeaf0,
      M1 = l.map(([x, y]) => v.pon(lerp(cx, x, 0.72), lerp(cy, y, 0.72), 0.0115));
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      cuadro(vid, C[i], C[j], M1[j], M1[i], v.dir, cl);
      cuadro(vid, M1[i], M1[j], c, c, v.dir, cl);
    }
  }
  for (const [M, k] of [
    [brillo, 'g'],
    [mate, 'c'],
    [metal, 'm'],
  ])
    if (M.n) L.push({ k, v: 1, g: M.geo() });
  return { L, vid: vid.n ? { v: 1, g: vid.geo() } : null };
};
/* todos los huecos de un carro, repartidos por la pieza a la que pertenecen */
export const huecos = (S, lista, fino) => {
  const o = { fr: [], tr: [], cap: [], cue: [], vid: [] },
    { E } = S;
  for (const h of lista) {
    const Y = h.p.map((q) => q[1]),
      Z = h.p.map((q) => q[0]),
      va =
        h.R === ARR
          ? min(...Z) > 1.02 && max(...Z) < S.zf
            ? 'cap'
            : 'cue'
          : h.R === FRE && max(...Y) < E.yP + 0.04
            ? 'fr'
            : h.R === COL && max(...Y) < E.yQ + 0.04
              ? 'tr'
              : 'cue',
      { L, vid } = armar(S, h, fino);
    o[va].push(...L);
    if (vid) o.vid.push(vid);
  }
  return o;
};
