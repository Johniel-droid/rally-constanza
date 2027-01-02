import { comun } from '../render/recursos.js';
import * as T from 'three';
import { PI, abs, coarse, cos, floor, hsh, max, rng, sin, sqrt, ss, vn } from '../nucleo/mate.js';
import { ST, TH } from '../pistas/pista.js';
import { col, mix } from '../render/escena.js';
import { blob, cyl, jig, merge, tex } from '../render/geometria.js';
import { M, wind, nevar } from '../render/materiales.js';

/* ───────── MODELOS ───────── */
export const VAR = 2;
const shade = (a, b) => (y) => 0.78 + 0.5 * ss(a, b, y);
/* palma, helecho y plátano: un tronco y una corona de hojas que suben y caen */
const frondas = (v, o) => {
  const p = [],
    h = o.h,
    [rt, t1, t2] = o.tr;
  let a = [0, -0.6, 0];
  for (let i = 1; i <= 6; i++) {
    const u = i / 6,
      b = [u * u * 0.25 * h, h * u, u * 0.05 * h];
    p.push({ g: cyl(a, b, rt * (1 - 0.06 * i), rt * (0.86 - 0.06 * i), 6), c: i % 2 ? t1 : t2 });
    a = b;
  }
  for (let i = 0; i < o.n; i++) {
    const g = new T.BufferGeometry(),
      q = (i / o.n) * 2 * PI + v,
      L = o.L * (0.88 + 0.24 * hsh(i, v * 7)),
      P = [],
      pt = (t, w) => {
        const x = t * L,
          y = o.sube * sin(t * 2.2) - o.cae * t * t;
        return [a[0] + cos(q) * x - sin(q) * w, a[1] + y - abs(w) * 0.35, a[2] + sin(q) * x + cos(q) * w];
      };
    for (let k = 0; k < 4; k++) {
      const t0 = k / 4,
        t1 = (k + 1) / 4,
        w0 = 0.1 + o.an * sin(t0 * PI * 0.95),
        w1 = k === 3 ? 0 : 0.1 + o.an * sin(t1 * PI * 0.95);
      for (const e of [-1, 1])
        P.push(...pt(t0, 0), ...pt(t1, 0), ...pt(t0, e * w0), ...pt(t1, 0), ...pt(t1, e * w1), ...pt(t0, e * w0));
    }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    p.push({ g, c: mix(o.c[0], o.c[1], (i % 3) / 3) });
  }
  return p;
};
const ARB = {
  palm: (v) =>
    frondas(v, {
      h: 6.5 + v,
      n: 10,
      L: 3.1,
      an: 0.42,
      cae: 1.5,
      sube: 0.55,
      tr: [0.21, 0x8a6a48, 0x7a5c3e],
      c: [0x4f7f2c, 0x8aa63a],
    }),
  // helecho arbóreo del bosque nublado
  helecho: (v) =>
    frondas(v + 0.4, {
      h: 2.3 + v * 0.9,
      n: 11,
      L: 2.5,
      an: 0.4,
      cae: 1.05,
      sube: 0.85,
      tr: [0.14, 0x3f3124, 0x33281d],
      c: [0x3f7a2c, 0x74a63c],
    }),
  // plátano: hojas anchas que salen casi del suelo
  platano: (v) =>
    frondas(v + 0.8, {
      h: 1.9 + v * 0.4,
      n: 8,
      L: 2.5,
      an: 0.62,
      cae: 1.0,
      sube: 1.5,
      tr: [0.2, 0x7f8f45, 0x6b7a3a],
      c: [0x5f9a2e, 0x98bf45],
    }),
  // cambrón: tronco torcido y copa plana, como sombrilla
  cambron: (v) => {
    const h = 2.7 + v * 0.7,
      c = 0x75803a,
      p = [
        { g: cyl([0, -0.5, 0], [0.35, h * 0.55, 0.1], 0.17, 0.13, 6), c: 0x5a4532 },
        { g: cyl([0.35, h * 0.55, 0.1], [1.5, h, 0.5], 0.11, 0.05, 5), c: 0x5a4532 },
        { g: cyl([0.35, h * 0.55, 0.1], [-1.2, h * 1.02, -0.4], 0.1, 0.05, 5), c: 0x5a4532 },
        { g: cyl([0.35, h * 0.55, 0.1], [0.2, h * 1.05, 1.1], 0.09, 0.04, 5), c: 0x5a4532 },
      ];
    for (const [x, z, r, i] of [
      [1.4, 0.4, 1.45, 1],
      [-1.2, -0.4, 1.6, 2],
      [0.1, 1.1, 1.3, 3],
      [0.2, -1, 1.15, 4],
    ])
      p.push({ g: blob(r, 0.27, x, h + 0.12 * i, z, i + v * 7, 1), c, f: shade(h - 0.4, h + 0.6) });
    return p;
  },
  // guazábara: mata baja de cactus en ramas cortas
  guaza: (v) => {
    const r = rng(v + 31),
      p = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + v,
        q = 0.15 + r() * 0.35,
        b = [cos(a) * q * 1.7, 0.55 + r() * 0.5, sin(a) * q * 1.7],
        t = [b[0] + cos(a + 1) * 0.3, b[1] + 0.4 + r() * 0.3, b[2] + sin(a + 1) * 0.3];
      p.push(
        { g: cyl([cos(a) * q, -0.2, sin(a) * q], b, 0.09, 0.08, 5), c: 0x7d9455, f: shade(0, 1) },
        { g: cyl(b, t, 0.08, 0.05, 5), c: 0x98ab69 },
      );
    }
    return p;
  },
  // mata de bambú
  bambu: (v) => {
    const r = rng(v + 61),
      p = [];
    for (let i = 0; i < 13; i++) {
      const a = r() * 6.3,
        q = r() * 0.8,
        h = 6 + r() * 3.4,
        o = 0.8 + r() * 1.6,
        m = [cos(a) * (q + o * 0.3), h * 0.6, sin(a) * (q + o * 0.3)],
        t = [cos(a) * (q + o * 1.5), h, sin(a) * (q + o * 1.5)];
      p.push(
        { g: cyl([cos(a) * q, -0.3, sin(a) * q], m, 0.06, 0.05, 4), c: 0x9aa648 },
        { g: cyl(m, t, 0.05, 0.02, 4), c: 0x86a03f },
      );
      // hojas finas colgando a lo largo de la punta
      const F = [];
      for (let k = 0; k < 16; k++) {
        const u = 0.25 + (k / 16) * 0.75,
          b = [0, 1, 2].map((e) => m[e] + (t[e] - m[e]) * u),
          g = r() * 6.3,
          l = 0.5 + r() * 0.5,
          dx = cos(g) * l,
          dz = sin(g) * l;
        F.push(
          b[0] - dz * 0.16,
          b[1],
          b[2] + dx * 0.16,
          b[0] + dz * 0.16,
          b[1],
          b[2] - dx * 0.16,
          b[0] + dx,
          b[1] - 0.25 - l * 0.5,
          b[2] + dz,
        );
      }
      const h1 = new T.BufferGeometry();
      h1.setAttribute('position', new T.Float32BufferAttribute(F, 3));
      h1.computeVertexNormals();
      p.push({ g: h1, c: mix(0x5c8a2f, 0x9cc04c, r()) });
    }
    return p;
  },
  cactus: (v) => {
    const c = 0x5f8246,
      h = 3.2 + v * 0.9,
      p = [
        { g: cyl([0, -0.6, 0], [0, h, 0], 0.3, 0.25, 8), c, f: shade(0, h) },
        { g: blob(0.25, 0.8, 0, h, 0, 3, 0), c },
      ];
    [
      [1, 0.42, 0.9],
      [-1, 0.58, 0.7],
    ]
      .slice(0, 1 + (v % 2) + 1)
      .forEach(([e, f, l]) => {
        p.push(
          { g: cyl([0, h * f, 0], [e * 0.8, h * f + 0.18, 0], 0.17, 0.17, 7), c },
          { g: cyl([e * 0.8, h * f + 0.1, 0], [e * 0.82, h * f + l + 0.5, 0], 0.18, 0.14, 7), c, f: shade(0, h) },
        );
      });
    return p;
  },
  dry: (v) => {
    const p = [],
      r = rng(v + 9);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3,
        l = 1.3 + r();
      p.push({ g: cyl([0, -0.4, 0], [cos(a) * l, 1 + r() * 1.5, sin(a) * l], 0.09, 0.03, 4), c: 0x7b5c3c });
      p.push({
        g: blob(0.62 + r() * 0.4, 0.55, cos(a) * l, 1.4 + r() * 1.3, sin(a) * l, i + v, 0),
        c: mix(0x8a8c44, 0xaca252, r()),
      });
    }
    return p;
  },
};
export const rockG = [0, 1, 2].map((v) =>
  merge([{ g: jig(new T.DodecahedronGeometry(1, 0), 0.45, v).scale(1, 0.72, 1.1), c: 0xffffff, f: shade(-0.8, 0.6) }]),
);
export const flowG = merge([
  { g: cyl([0, 0, 0], [0, 0.3, 0], 0.012, 0.012, 3), c: 0x5a7a2a },
  { g: new T.IcosahedronGeometry(0.075, 0).translate(0, 0.33, 0), c: 0xffffff },
]);
/* ───────── MUNDO: se arma de nuevo para cada tramo ───────── */
/* el valle visto de lejos: parcelas de siembra y manchas de monte, en lugar de un prado parejo */
const SIEM = [0x5f7f34, 0x7d5a36, 0x9a8a46, 0x3f6632, 0x6b8c4a, 0x8a6a40].map(col);
const MONTE = col(0x1f3d22);
const PA2 = [0xb79458, 0xa9834a, 0xc4a56c].map(col);
export const parcela = (x, z, a, c) => {
  const ar = ST.tema === 'arena',
    nv = ST.tema === 'escarcha' || TH.nev,
    m = vn(x * 0.0105 + 31, z * 0.0105 + 7);
  if (!ar) {
    const q = ss(0.53, 0.6, m + (vn(x * 0.06, z * 0.06) - 0.5) * 0.16) * ss(30, 60, a);
    if (q > 0) c.lerp(MONTE, q * (TH.nev ? 0.3 : nv ? 0.55 : 0.78));
  }
  if (m < 0.57 && a > 17 && !nv) {
    const an = 0.5 + (ST.seed % 7) * 0.2,
      u = x * cos(an) + z * sin(an),
      v = -x * sin(an) + z * cos(an),
      i = floor(u / 58 + vn(floor(v / 40) * 0.7, 3) * 0.8),
      j = floor(v / 40),
      h = hsh(i + 211, j + 97);
    if (h < (ar ? 0.3 : 0.8)) {
      const L = ar ? PA2 : SIEM;
      c.lerp(L[floor(h * 997) % L.length], (ar ? 0.4 : 0.72) * ss(17, 26, a) * ss(0.57, 0.53, m));
    }
  }
};
/* follaje: ramas y hojas dibujadas en láminas con transparencia, repartidas por la copa */
const hojaT = (w, h, f) => {
  const t = tex(w, h, f);
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  return t;
};
const pinoT = hojaT(256, 256, (g, w, h) => {
  const r = rng(3);
  g.lineCap = 'round';
  const ag = (x, y, a, l) => {
    for (let i = 0; i < 46; i++) {
      const t = a + (r() - 0.5) * 2.5,
        q = l * (0.55 + r() * 0.5),
        v = 150 + r() * 95;
      g.strokeStyle = `rgb(${(v * 0.86) | 0},${v | 0},${(v * 0.72) | 0})`;
      g.lineWidth = 1.3 + r() * 1.1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + cos(t) * q, y + sin(t) * q);
      g.stroke();
    }
  };
  g.strokeStyle = '#8a6a4c';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(0, h / 2);
  g.quadraticCurveTo(w * 0.5, h * 0.46, w * 0.86, h / 2);
  g.stroke();
  for (let i = 0; i < 11; i++) {
    const u = 0.16 + i * 0.068;
    for (const e of [-1, 1]) {
      const L = (1 - abs(u - 0.42) * 1.1) * h * 0.36,
        x = u * w,
        y = h / 2,
        a = e * (0.85 - 0.4 * u),
        n = 3;
      g.strokeStyle = '#8a6a4c';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + cos(a) * L * 0.7, y + sin(a) * L * 0.7);
      g.stroke();
      for (let k = 1; k <= n; k++) ag(x + (cos(a) * L * 0.7 * k) / n, y + (sin(a) * L * 0.7 * k) / n, a, 25);
    }
  }
  ag(w * 0.86, h / 2, 0, 32);
});
const hojasT = hojaT(256, 256, (g, w, h) => {
  const r = rng(5);
  for (let i = 0; i < 330; i++) {
    const a = r() * 6.3,
      q = sqrt(r()) * w * 0.42,
      x = w / 2 + cos(a) * q,
      y = h / 2 + sin(a) * q,
      v = 125 + r() * 125,
      l = 8 + r() * 9;
    g.fillStyle = `rgb(${(v * 0.9) | 0},${v | 0},${(v * 0.62) | 0})`;
    g.save();
    g.translate(x, y);
    g.rotate(r() * 6.3);
    g.beginPath();
    g.moveTo(-l, 0);
    g.quadraticCurveTo(0, -l * 0.75, l, 0);
    g.quadraticCurveTo(0, l * 0.75, -l, 0);
    g.fill();
    g.restore();
  }
});
const yerbaT = hojaT(256, 128, (g, w, h) => {
  const r = rng(7);
  for (let i = 0; i < 120; i++) {
    const x = w * (0.08 + r() * 0.84),
      t = (r() - 0.5) * 70,
      l = h * (0.4 + r() * 0.55) * (1 - abs(x / w - 0.5) * 0.9),
      v = 130 + r() * 120,
      b = 2 + r() * 3;
    g.fillStyle = `rgb(${(v * 0.95) | 0},${v | 0},${(v * 0.62) | 0})`;
    g.beginPath();
    g.moveTo(x - b, h);
    g.quadraticCurveTo(x + t * 0.2, h - l * 0.6, x + t, h - l);
    g.quadraticCurveTo(x + t * 0.2 + b, h - l * 0.5, x + b, h);
    g.fill();
  }
});
const lamina = (map, am) => {
  const m = wind(new T.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.42, side: T.DoubleSide }), am, 0),
    o = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    o(s);
    s.fragmentShader = s.fragmentShader.replace(/gl_FrontFacing/g, 'true');
  };
  m.customProgramCacheKey = () => 'lam' + am;
  m.userData.dep = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map,
    alphaTest: 0.42,
    side: T.DoubleSide,
  });
  return m;
};
comun(
  Object.assign(M, {
    pino: nevar(lamina(pinoT, '.007'), 0.34),
    hoja: nevar(lamina(hojasT, '.01'), 0.3),
    yerba: nevar(lamina(yerbaT, '.14'), 0.3),
  }),
);
/* láminas: [centro, eje largo, eje ancho, claro]; las normales salen del centro de la copa para que la luz la envuelva */
const laminas = (L, ce, arr = 0.5, ti = 0xffffff) => {
  const TI = col(ti),
    p = [],
    n = [],
    u = [],
    c = [],
    q = new T.Vector3();
  for (const [o, a, b, k] of L)
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const P = [0, 1, 2].map((i) => o[i] + a[i] * x + b[i] * y);
      p.push(...P);
      q.set(P[0] - ce[0], (P[1] - ce[1]) * 0.8, P[2] - ce[2]).normalize();
      q.y += arr;
      q.normalize();
      n.push(q.x, q.y, q.z);
      u.push((x + 1) / 2, (y + 1) / 2);
      c.push(TI.r * k, TI.g * k, TI.b * k);
    }
  const g = new T.BufferGeometry();
  for (const [k, v, s] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['uv', u, 2],
    ['color', c, 3],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(v, s));
  return g;
};
const pinoG = (v) => {
  const r = rng(v + 5),
    h = 10.5 + v * 1.9,
    L = [],
    lx = 0.25 * v - 0.2,
    niv = coarse ? 8 : 10;
  for (let i = 0; i < niv; i++) {
    const u = i / (niv - 1),
      y = h * (0.34 + 0.64 * u),
      R0 = (3.1 - 2.3 * u) * (0.8 + r() * 0.4),
      n = u > 0.85 ? 4 : 6;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * PI + i * 1.9 + r() * 0.7,
        ca = cos(a),
        sa = sin(a),
        dr = 0.28 - 0.5 * u,
        l = (R0 * (0.8 + r() * 0.35)) / 2;
      L.push([
        [lx * u + ca * l * 0.95, y - dr * l, 0.1 + sa * l * 0.95],
        [ca * l, -dr * l, sa * l],
        [-sa * l * 0.95, (r() - 0.5) * l * 1.3, ca * l * 0.95],
        0.5 + 0.42 * u + r() * 0.16,
      ]);
    }
  }
  for (let k = 0; k < 3; k++) {
    const a = (k * PI) / 3;
    L.push([[lx, h * 1.03, 0.1], [0, h * 0.075, 0], [cos(a) * 0.6, 0, sin(a) * 0.6], 1]);
  }
  return [
    merge([
      { g: cyl([0, -1, 0], [lx, h * 0.98, 0.12], 0.25, 0.06, 8), c: 0x7a5138, f: (y) => 0.75 + 0.35 * vn(y * 3, v) },
    ]),
    laminas(L, [lx * 0.7, h * 0.6, 0], 0.35, 0x9dbb5c),
  ];
};
const frondG = (v) => {
  const r = rng(v + 50),
    h = 5.4 + v * 0.9,
    L = [],
    n = coarse ? 22 : 34;
  for (let i = 0; i < n; i++) {
    const t = r() * 2 * PI,
      z = r() * 1.5 - 0.5,
      q = sqrt(max(0, 1 - z * z)),
      R0 = 2.5 + r() * 0.5,
      o = [cos(t) * q * R0, h + 1.2 + z * 1.75, sin(t) * q * R0],
      a = r() * 6.3,
      b = (r() - 0.5) * 1.6,
      s = 1.05 + r() * 0.55,
      A = [cos(a) * s, sin(b) * s * 0.5, sin(a) * s],
      B = [-sin(a) * sin(b) * s * 0.8, cos(b) * s * 0.95, cos(a) * sin(b) * s * 0.8];
    L.push([o, A, B, 0.55 + 0.4 * ss(-0.5, 1, z) + r() * 0.12]);
  }
  return [
    merge([
      { g: cyl([0, -1, 0], [0.2, h + 0.8, 0.1], 0.3, 0.13, 8), c: 0x65503c },
      { g: cyl([0.1, h * 0.6, 0], [1.6, h + 1, 0.7], 0.12, 0.05, 5), c: 0x65503c },
      { g: cyl([0.1, h * 0.68, 0], [-1.4, h + 1.1, -0.8], 0.11, 0.05, 5), c: 0x65503c },
    ]),
    laminas(L, [0, h + 0.4, 0], 0.45, 0xa4c25a),
  ];
};
export const treeGeo = { pine: [0, 1].map(pinoG), broad: [0, 1].map(frondG) };
for (const k in ARB) treeGeo[k] = [...Array(VAR)].map((_, v) => [merge(ARB[k](v)), null]);
export const bushG = [0, 1].map((v) => {
  const r = rng(v + 80),
    L = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + v,
      q = 0.35 + r() * 0.4,
      s = 0.5 + r() * 0.25,
      t = r() * 6.3;
    L.push([
      [cos(a) * q, 0.35 + r() * 0.3, sin(a) * q],
      [cos(t) * s, 0.1, sin(t) * s],
      [-sin(t) * 0.15, s * 0.8, cos(t) * 0.15],
      0.65 + r() * 0.35,
    ]);
  }
  return laminas(L, [0, 0, 0], 0.6);
});
export const tuftG = laminas(
  [0, 1, 2].map((i) => {
    const a = (i * PI) / 3 + 0.2;
    return [[0, 0.24, 0], [cos(a) * 0.52, 0, sin(a) * 0.52], [0, -0.28, 0], 1];
  }),
  [0, -1, 0],
  1.2,
);
{
  const u = tuftG.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i));
}
comun([rockG, flowG, treeGeo, bushG, tuftG]);
