import * as T from 'three';
import { PI, abs, lerp, min, ss } from '../nucleo/mate.js';
import { box, cyl } from '../render/geometria.js';
import { parche } from './carroceria.js';
import { LISO, Malla, ala, bulto, placa } from './malla.js';

/* ═════════ LO QUE VA ENCIMA DE LA CHAPA ═════════ tomas de aire, alerones, lámparas, espejos, labios y faldones */
const NEG = 0x121416,
  OSC = 0x1d2022;

/* toma de aire que nace de la superficie `y(x, z)`: boca adelante y lomo que se funde atrás */
export const toma = (y, w, alto, z0, largo, tapa = 0.012) => {
  const M = Malla(),
    B = Malla(),
    R = [],
    nx = 10,
    nz = 8;
  for (let i = 0; i <= nz; i++) {
    const t = i / nz,
      z = z0 - largo * t;
    R.push(
      Array.from({ length: nx + 1 }, (_, j) => {
        const u = (j / nx) * 2 - 1,
          x = u * w * lerp(1, 0.86, t);
        return [x, y(x, z) - 0.006 + alto * (1 - abs(u) ** 5) * (1 - ss(0.25, 1, t)) * lerp(0.92, 1, min(1, t * 4)), z];
      }),
    );
  }
  const p = (q) => M.p(...q);
  for (let i = 0; i < nz; i++)
    for (let j = 0; j < nx; j++) M.q(p(R[i][j]), p(R[i][j + 1]), p(R[i + 1][j + 1]), p(R[i + 1][j]), LISO);
  for (let j = 0; j < nx; j++) {
    const a = R[0][j],
      b = R[0][j + 1],
      f = (q) => [q[0], y(q[0], z0) - 0.004, z0 - 0.02],
      g = (q) => [q[0] * 0.96, q[1] - tapa, z0 - 0.02];
    M.q(p(a), M.p(...g(a)), M.p(...g(b)), p(b), LISO);
    B.q(B.p(...f(a)), B.p(...f(b)), B.p(...g(b)), B.p(...g(a)), LISO);
  }
  return [M.geo(), B.geo()];
};
/* labio que sigue la curva del parachoques */
const labio = (S, y, sale, gr, X, atras = 0) => {
  const M = Malla(),
    n = 12,
    s = atras ? -1 : 1,
    F = [];
  for (let i = 0; i <= n; i++) {
    const x = lerp(-X, X, i / n),
      z = S.cara(min(abs(x), S.w(S.zf) - 0.03), y + 0.06, atras),
      q = (d, h) => M.p(x, h, z + d * s);
    F.push([q(-0.12, y), q(sale, y), q(sale, y + gr), q(-0.12, y + gr)]);
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) M.q(F[i][j], F[i + 1][j], F[i + 1][(j + 1) % 4], F[i][(j + 1) % 4], LISO);
  for (const [f, v] of [
    [F[0], 1],
    [F[n], 0],
  ])
    v ? M.q(f[3], f[2], f[1], f[0], LISO) : M.q(f[0], f[1], f[2], f[3], LISO);
  return M.geo(0.5);
};
const disco = (r, gr, x, y, z, q = 20, r2 = r) =>
  new T.CylinderGeometry(r, r2, gr, q).rotateX(PI / 2).translate(x, y, z);
/* lámpara redonda: carcasa, aro y tapa o vidrio abombado */
const lampara = (L, x, y, z, r, tapa) => {
  L.push(
    { k: 'c', c: NEG, g: disco(r * 1.04, 0.09, x, y, z - 0.045, 20, r * 0.72) },
    { k: 'm', c: 0xb9c0c4, g: new T.TorusGeometry(r, 0.009, 6, 24).translate(x, y, z) },
    {
      k: 'g',
      c: tapa,
      g: new T.SphereGeometry(r * 1.6, 20, 6, 0, 7, 0, 0.66).rotateX(PI / 2).translate(x, y, z - r * 1.24),
    },
  );
};
/* dónde alumbra cada carro: x, y, radio (y si es de verdad redondo, con aro) */
export const FOCOS = [
  [
    [0.49, 0.706, 0.036],
    [0.632, 0.728, 0.041],
  ],
  [
    [0.465, 0.668, 0.08],
    [0.675, 0.668, 0.094],
  ],
  [
    [0.52, 0.687, 0.058],
    [0.695, 0.687, 0.058],
  ],
  [
    [0.45, 0.662, 0.028],
    [0.59, 0.695, 0.034],
  ],
  [
    [0.475, 0.684, 0.044],
    [0.632, 0.69, 0.037],
  ],
  [
    [0.57, 0.684, 0.024],
    [0.665, 0.712, 0.025],
  ],
  [[0.56, 0.69, 0.1]],
  [[0.61, 0.75, 0.07]],
  [
    [0.52, 0.675, 0.066],
    [0.7, 0.675, 0.066],
  ],
  [
    [0.58, 0.55, 0.03],
    [0.71, 0.55, 0.03],
  ],
];
/* luces de freno: cuadrilátero x, y */
export const FRENOS = [
  [
    [0.61, 0.79],
    [0.77, 0.775],
    [0.77, 0.88],
    [0.6, 0.895],
  ],
  [
    [0.6, 0.635],
    [0.775, 0.635],
    [0.775, 0.7],
    [0.6, 0.7],
  ],
  [
    [0.47, 0.615],
    [0.62, 0.615],
    [0.62, 0.68],
    [0.47, 0.68],
  ],
  [
    [0.56, 0.785],
    [0.78, 0.765],
    [0.78, 0.875],
    [0.63, 0.88],
  ],
  [
    [0.54, 0.735],
    [0.67, 0.73],
    [0.67, 0.835],
    [0.54, 0.84],
  ],
  [
    [0.64, 0.8],
    [0.81, 0.785],
    [0.82, 0.87],
    [0.66, 0.87],
  ],
  [
    [0.575, 0.65],
    [0.665, 0.65],
    [0.665, 0.73],
    [0.575, 0.73],
  ],
  [
    [0.695, 0.72],
    [0.815, 0.72],
    [0.815, 0.86],
    [0.695, 0.86],
  ],
  [
    [0.51, 0.68],
    [0.745, 0.68],
    [0.745, 0.755],
    [0.51, 0.755],
  ],
  [
    [0.535, 0.755],
    [0.775, 0.755],
    [0.775, 0.825],
    [0.535, 0.825],
  ],
];
export const luzFreno = (S, mod, e) => {
  const p = (FRENOS[mod] || FRENOS[0]).map(([x, y]) => [x * e, y]);
  return parche(S, e > 0 ? p : [p[1], p[0], p[3], p[2]], 1, 0.007);
};
export const luzFoco = (S, mod, e) => {
  const L = FOCOS[mod] || FOCOS[0],
    l = L.map(([x, y, r]) => {
      const n = (S.cara(x - 0.02, y, 0) - S.cara(x + 0.02, y, 0)) / 0.04;
      return new T.CircleGeometry(r * 0.86, 16)
        .rotateY(e * Math.atan(n))
        .translate(x * e, y, S.cara(x, y, 0) + (mod === 1 ? 0.034 : 0.009));
    });
  return l;
};

const alerones = {
  // sedán: ancho, sobre dos soportes, con tapas laterales
  0: (c) => {
    const y = 1.35,
      z = -1.9;
    return [
      { c: c.c1, g: ala(1.5, 0.3, 0.034, 0, y, z, 0.13) },
      { c: c.c2, g: ala(1.44, 0.14, 0.02, 0, y - 0.13, z + 0.05, 0.1) },
      ...[1, -1].flatMap((e) => [
        {
          c: c.c1,
          g: placa(
            [
              [z + 0.17, y + 0.02],
              [z + 0.13, y - 0.17],
              [z - 0.12, y - 0.19],
              [z - 0.21, y - 0.06],
              [z - 0.2, y + 0.07],
            ],
            e * 0.755,
            0.022,
          ),
        },
        {
          c: c.c1,
          g: placa(
            [
              [z + 0.16, 0.95],
              [z + 0.12, y - 0.02],
              [z - 0.05, y - 0.02],
              [z - 0.07, 0.95],
            ],
            e * 0.5,
            0.03,
          ),
        },
      ]),
      { c: c.c2, g: box(1.46, 0.024, 0.012, 0, y + 0.038, z - 0.155) },
    ];
  },
  // compacto: visera sobre el portón
  1: (c) => [
    { c: c.c1, g: ala(1.12, 0.27, 0.04, 0, 1.425, -1.45, 0.05, { comba: 0.025, flecha: 0.03 }) },
    ...[1, -1].map((e) => ({
      c: OSC,
      g: placa(
        [
          [-1.3, 1.36],
          [-1.36, 1.42],
          [-1.5, 1.42],
          [-1.44, 1.35],
        ],
        e * 0.4,
        0.03,
      ),
    })),
  ],
  // cuadrado: cola de pato alta
  2: (c) => {
    const y = 1.055,
      z = -1.86;
    return [
      { c: c.c1, g: ala(1.44, 0.3, 0.036, 0, y, z, 0.2, { comba: 0.02 }) },
      ...[1, -1].map((e) => ({
        c: c.c1,
        g: placa(
          [
            [z + 0.15, 0.93],
            [z + 0.14, y - 0.02],
            [z - 0.13, y + 0.02],
            [z - 0.12, 0.92],
          ],
          e * 0.7,
          0.05,
        ),
      })),
      { c: OSC, g: box(1.36, 0.09, 0.03, 0, 0.985, z - 0.02) },
    ];
  },
  // agresivo: muy alto, con dos planos
  3: (c) => {
    const y = 1.36,
      z = -1.88;
    const tapa = [
      [z + 0.16, y],
      [z + 0.12, y - 0.2],
      [z - 0.1, y - 0.21],
      [z - 0.2, y - 0.06],
      [z - 0.18, y + 0.06],
    ];
    const pie = [
      [z + 0.18, 0.96],
      [z + 0.09, y - 0.02],
      [z - 0.02, y - 0.02],
      [z - 0.02, 0.96],
    ];
    return [
      { c: c.c1, g: ala(1.5, 0.28, 0.034, 0, y, z, 0.14, { comba: 0.015 }) },
      { c: OSC, g: ala(1.44, 0.18, 0.026, 0, y - 0.15, z + 0.04, 0.1) },
      { c: c.c2, g: box(1.46, 0.022, 0.012, 0, y + 0.03, z - 0.145) },
      ...[1, -1].flatMap((e) => [
        { c: c.c1, g: placa(tapa, e * 0.755, 0.022) },
        { c: OSC, g: placa(pie, e * 0.42, 0.024) },
      ]),
    ];
  },
  // cupé: plano ancho sobre pies anchos que siguen la curva
  4: (c) => {
    const y = 1.27,
      z = -1.86;
    return [
      { c: c.c1, g: ala(1.46, 0.31, 0.042, 0, y, z, 0.12, { comba: 0.03 }) },
      ...[1, -1].map((e) => ({
        c: c.c1,
        g: placa(
          [
            [z + 0.2, 0.92],
            [z + 0.13, y - 0.03],
            [z - 0.12, y - 0.04],
            [z - 0.1, 0.9],
          ],
          e * 0.67,
          0.045,
        ),
      })),
      {
        c: c.c1,
        g: placa(
          [
            [z + 0.1, 0.94],
            [z + 0.08, y - 0.01],
            [z - 0.02, y - 0.01],
            [z - 0.02, 0.94],
          ],
          0,
          0.025,
        ),
      },
    ];
  },
  // moderno: dos pisos del ancho del carro y tapas en punta
  5: (c) => {
    const y = 1.46,
      z = -1.86;
    return [
      { c: c.c1, g: ala(1.66, 0.27, 0.03, 0, y, z - 0.03, 0.17, { flecha: 0.05 }) },
      { c: c.c2, g: ala(1.66, 0.15, 0.02, 0, y + 0.07, z - 0.19, 0.42, { flecha: 0.05 }) },
      { c: OSC, g: ala(1.62, 0.25, 0.026, 0, y - 0.2, z + 0.03, 0.1, { flecha: 0.03 }) },
      ...[1, -1].flatMap((e) => [
        {
          c: c.c2,
          g: placa(
            [
              [z + 0.24, y - 0.02],
              [z + 0.14, y - 0.3],
              [z - 0.06, y - 0.34],
              [z - 0.28, y - 0.2],
              [z - 0.34, y + 0.1],
              [z - 0.12, y + 0.07],
            ],
            e * 0.835,
            0.02,
          ),
        },
        {
          c: OSC,
          g: placa(
            [
              [-1.34, 1.38],
              [z + 0.12, y - 0.0],
              [z - 0.04, y - 0.0],
              [z + 0.06, y - 0.24],
              [-1.5, 1.24],
            ],
            e * 0.34,
            0.022,
          ),
        },
      ]),
      { c: c.c1, g: ala(1.1, 0.3, 0.05, 0, 1.4, -1.3, 0.03, { comba: 0.02 }) },
    ];
  },
  // chiquito: portaequipajes de rally con la goma de repuesto
  6: (c) => [
    ...[-0.34, 0, 0.34].map((x) => ({ k: 'c', c: OSC, g: cyl([x, 1.455, -0.52], [x, 1.415, -1.08], 0.012, 0.012, 6) })),
    ...[-0.56, -0.8, -1.04].map((z) => ({ k: 'c', c: OSC, g: cyl([-0.4, 1.45, z], [0.4, 1.45, z], 0.013, 0.013, 6) })),
    { k: 'c', c: 0x141516, g: new T.TorusGeometry(0.19, 0.075, 8, 20).rotateX(PI / 2).translate(0, 1.52, -0.8) },
    { c: c.c1, g: new T.CylinderGeometry(0.14, 0.14, 0.07, 18).translate(0, 1.52, -0.8) },
  ],
  // camioneta: barra antivuelco con faros y goma de repuesto en la caja
  7: (c) => [
    ...[1, -1].flatMap((e) => [
      { k: 'c', c: OSC, g: cyl([e * 0.66, 0.98, -1.02], [e * 0.6, 1.56, -1.0], 0.032, 0.032, 9) },
      { k: 'c', c: OSC, g: cyl([e * 0.62, 1.5, -1.01], [e * 0.68, 1.0, -1.72], 0.026, 0.026, 8) },
    ]),
    { k: 'c', c: OSC, g: cyl([-0.61, 1.56, -1.0], [0.61, 1.56, -1.0], 0.032, 0.032, 9) },
    { k: 'c', c: 0x141516, g: new T.TorusGeometry(0.24, 0.085, 8, 22).rotateX(PI / 2 - 0.1).translate(0, 1.12, -1.66) },
    { c: c.c2, g: new T.CylinderGeometry(0.17, 0.17, 0.09, 18).rotateX(-0.1).translate(0, 1.12, -1.66) },
  ],
  // motor grande: labio que sigue la cola, levantado
  8: (c) => [
    { c: c.c2, g: ala(1.5, 0.26, 0.032, 0, 1.1, -2.1, 0.2, { comba: 0.02 }) },
    ...[1, -1].map((e) => ({
      c: c.c1,
      g: placa(
        [
          [-1.94, 0.95],
          [-2.0, 1.08],
          [-2.2, 1.12],
          [-2.2, 0.93],
        ],
        e * 0.7,
        0.04,
      ),
    })),
  ],
  // cuña: ala enorme a la altura del techo, sobre dos costillas
  9: (c) => {
    const y = 1.34,
      z = -1.9;
    return [
      { c: c.c1, g: ala(1.62, 0.36, 0.036, 0, y, z, 0.12, { flecha: 0.04 }) },
      { c: c.c2, g: ala(1.6, 0.14, 0.02, 0, y + 0.07, z - 0.2, 0.4, { flecha: 0.04 }) },
      ...[1, -1].flatMap((e) => [
        {
          c: c.c2,
          g: placa(
            [
              [z + 0.24, y - 0.02],
              [z + 0.1, y - 0.2],
              [z - 0.2, y - 0.2],
              [z - 0.32, y + 0.12],
              [z - 0.1, y + 0.08],
            ],
            e * 0.815,
            0.02,
          ),
        },
        {
          c: OSC,
          g: placa(
            [
              [-1.3, 1.0],
              [z + 0.14, y - 0.01],
              [z - 0.08, y - 0.01],
              [-1.86, 0.98],
            ],
            e * 0.46,
            0.026,
          ),
        },
      ]),
    ];
  },
};
/* alerones del catálogo del garaje, sobre cualquier carro */
const aleronG = (S, ale, c) => {
  const hatch = S.E.zR < S.C.zD - 0.35 ? 0 : 1,
    y = hatch ? 1.5 : 1.3,
    z = hatch ? S.C.zC - 0.42 : S.E.zR + 0.24,
    w = ale === 2 ? 1.52 : 1.36,
    y0 = hatch ? 1.36 : 0.95,
    z0 = hatch ? S.C.zC - 0.1 : z + 0.08,
    L = [{ c: c.c2, g: ala(w, ale === 2 ? 0.34 : 0.28, 0.036, 0, y, z, 0.14) }];
  for (const e of [1, -1])
    L.push(
      {
        c: c.c1,
        g: placa(
          [
            [z + 0.2, y + 0.02],
            [z + 0.15, y - 0.16],
            [z - 0.14, y - 0.18],
            [z - 0.22, y + 0.08],
          ],
          (e * w) / 2,
          0.022,
        ),
      },
      {
        c: OSC,
        g: placa(
          [
            [z0 + 0.05, y0],
            [z + 0.07, y - 0.01],
            [z - 0.05, y - 0.01],
            [z0 - 0.07, y0],
          ],
          e * 0.4,
          0.026,
        ),
      },
    );
  if (ale === 3) L.push({ c: c.c3, g: ala(w - 0.06, 0.2, 0.026, 0, y + 0.15, z - 0.07, 0.24) });
  return L;
};
export const aleron = (S, mod, ale, c) => (ale === 1 ? (alerones[mod] || alerones[0])(c) : aleronG(S, ale, c));

/* todo lo demás, repartido por la pieza a la que va pegado */
export const accesorios = (S, mod, c) => {
  const { E } = S,
    fr = [],
    tr = [],
    cap = [],
    cue = [],
    esp = { 1: [], '-1': [] };
  const zF = (x, y) => S.cara(x, y, 0),
    zT = (x, y) => S.cara(x, y, 1);
  // ── frente
  const L0 = S.yb(E.zF);
  fr.push({
    k: 'c',
    c: OSC,
    g: labio(S, L0 - 0.022, mod === 5 ? 0.085 : mod === 1 ? 0.012 : 0.035, 0.024, mod === 5 ? 0.86 : 0.76),
  });
  fr.push({
    k: 'g',
    c: 0xd8321f,
    g: new T.TorusGeometry(0.034, 0.009, 6, 14).translate(-0.5, L0 + 0.085, zF(0.5, L0 + 0.09) + 0.02),
  });
  if (mod === 5)
    for (const e of [1, -1])
      for (const [y, a] of [
        [0.36, 0.15],
        [0.5, 0.11],
      ]) {
        const x = 0.83,
          z = zF(0.72, y) - 0.06;
        fr.push({
          k: 'g',
          c: y > 0.4 ? c.c1 : OSC,
          g: box(0.17, 0.014, 0.19, e * x, y, z, a + 0.12, e * 0.35, -e * 0.12),
        });
      }
  // ── cola
  const yB = S.yb(E.zR),
    // la boca del escape: al centro en el Huracán B, a la derecha en los demás. De aquí salen también el fogonazo y el humo
    boca = [mod === 5 ? 0 : -0.5, yB - 0.015, zT(0.5, yB + 0.06) - 0.01];
  tr.push({
    k: 'm',
    c: 0x9aa0a4,
    g: new T.CylinderGeometry(0.052, 0.052, 0.2, 18, 1, true).rotateX(PI / 2).translate(...boca),
  });
  tr.push({ k: 'c', c: 0x080808, g: disco(0.049, 0.01, boca[0], boca[1], boca[2] - 0.06) });
  if (mod === 5)
    for (let i = -3; i <= 3; i++)
      tr.push({
        k: 'c',
        c: OSC,
        g: placa(
          [
            [-1.62, 0.2],
            [-1.98, 0.36],
            [-2.02, 0.3],
            [-1.98, 0.16],
            [-1.62, 0.15],
          ],
          i * 0.19,
          0.012,
          0.002,
        ),
      });
  // ── capó
  const yh = (x, z) => S.h(x, z) + 0.003;
  const mete = (l, [a, b], col) => l.push({ k: 'g', c: col, g: a }, { k: 'c', c: 0x08090a, g: b });
  if (mod === 0) mete(cap, toma(yh, 0.3, 0.078, 1.5, 0.42), c.c1);
  if (mod === 4) mete(cap, toma(yh, 0.25, 0.055, 1.47, 0.36), c.c1);
  if (mod === 5) mete(cap, toma(yh, 0.1, 0.04, 1.22, 0.16), c.c1);
  // ── techo: respiradero de rally y antena
  const yt = (x, z) => S.yr(z) + 0.022 * (1 - (x / 0.55) ** 2);
  mete(cue, toma(yt, 0.2, 0.062, 0.07, 0.36), c.c1);
  cue.push({ k: 'm', c: 0x202224, g: cyl([0.3, S.yr(-0.45), -0.45], [0.36, 1.86, -0.66], 0.006, 0.0025, 5) });
  // ── faldones y guardabarros de goma
  for (const e of [1, -1]) {
    const x = S.w(0) - 0.03;
    cue.push({
      k: mod === 2 || mod === 5 || mod === 9 ? 'g' : 'c',
      c: mod === 2 || mod === 9 ? c.c1 : OSC,
      g: bulto(mod === 5 ? 0.1 : 0.05, 0.05, 0.74, e * (x + (mod === 5 ? 0.03 : 0)), 0.262, 0.02, 0.3, 10),
    });
    cue.push({ k: 'c', c: E.cua ? OSC : c.c2, g: box(0.27, 0.27, 0.014, e * 0.76, 0.2, -1.69, 0.14) });
    cue.push({
      k: 'c',
      c: E.cua ? OSC : c.c2,
      g: box(0.24, 0.19, 0.014, e * 0.74, 0.19, 0.805, 0.14),
    });
    // espejos: carcasa redondeada, brazo y luna
    const xe = S.wb(0.6) + 0.13,
      l = esp[e],
      cu = E.cua;
    l.push(
      {
        k: 'g',
        c: cu ? OSC : c.c1,
        g: bulto(0.098, cu ? 0.056 : 0.062, 0.062, e * xe, 1.03, 0.6, cu ? 0.35 : 0.6, 12),
      },
      { k: 'c', c: NEG, g: cyl([e * (S.wb(0.6) - 0.01), 0.985, 0.62], [e * (xe - 0.03), 1.0, 0.61], 0.017, 0.014, 6) },
      { k: 'm', c: 0x9fb4bf, g: bulto(0.086, cu ? 0.046 : 0.05, 0.004, e * xe, 1.03, 0.5365, cu ? 0.35 : 0.6, 12) },
    );
  }
  // ── lámparas redondas de verdad
  if (mod === 1)
    for (const e of [1, -1]) for (const [x, y, r] of FOCOS[1]) lampara(cue, x * e, y, zF(x, y) + 0.028, r, 0xdfe7ea);
  if (mod === 2) {
    fr.push({
      k: 'c',
      c: OSC,
      g: cyl([-0.62, 0.47, zF(0.4, 0.45) + 0.07], [0.62, 0.47, zF(0.4, 0.45) + 0.07], 0.014, 0.014, 6),
    });
    for (const e of [1, -1]) {
      lampara(fr, e * 0.155, 0.63, zF(0.15, 0.45) + 0.13, 0.112, 0xf3f1ea);
      lampara(fr, e * 0.44, 0.5, zF(0.44, 0.45) + 0.13, 0.122, 0xf3f1ea);
      fr.push({
        k: 'c',
        c: OSC,
        g: cyl([e * 0.155, 0.47, zF(0.15, 0.45) + 0.06], [e * 0.155, 0.6, zF(0.15, 0.45) + 0.07], 0.012, 0.012, 5),
      });
    }
  }
  if (mod === 6)
    for (const e of [1, -1]) {
      for (const [x, y, r] of FOCOS[6]) lampara(cue, x * e, y, zF(x, y) + 0.03, r, 0xe6edf0);
      lampara(fr, e * 0.25, 0.58, zF(0.25, 0.45) + 0.1, 0.085, 0xf3e9b8);
    }
  if (mod === 7) {
    // fondo de la caja, mate y con costillas
    cue.push({ k: 'c', c: 0x1a1d1f, g: box(1.46, 0.012, 1.16, 0, 1.032, -1.58) });
    for (let i = -5; i <= 5; i++) cue.push({ k: 'c', c: 0x2e3337, g: box(0.05, 0.014, 1.12, i * 0.125, 1.042, -1.58) });
    const z = zF(0.3, 0.5) + 0.09;
    // defensa de tubo, y faros sobre la barra
    for (const e of [1, -1]) {
      fr.push({ k: 'c', c: OSC, g: cyl([e * 0.3, 0.36, z - 0.06], [e * 0.28, 0.9, z], 0.024, 0.024, 8) });
      for (const x of [0.17, 0.45]) lampara(cue, e * x, 1.66, -0.96, 0.092, 0xf3f1ea);
      lampara(fr, e * 0.17, 0.66, z + 0.05, 0.088, 0xf3f1ea);
      // estribos
      cue.push({ k: 'c', c: OSC, g: cyl([e * 0.9, 0.3, 0.74], [e * 0.9, 0.3, -0.7], 0.03, 0.03, 8) });
    }
    fr.push({ k: 'c', c: OSC, g: cyl([-0.56, 0.9, z], [0.56, 0.9, z], 0.024, 0.024, 8) });
    fr.push({ k: 'c', c: OSC, g: cyl([-0.56, 0.52, z], [0.56, 0.52, z], 0.024, 0.024, 8) });
  }
  if (mod === 8) {
    mete(cap, toma(yh, 0.24, 0.085, 1.3, 0.5), c.c1);
    for (const e of [1, -1]) lampara(fr, e * 0.3, 0.44, zF(0.3, 0.44) + 0.06, 0.08, 0xf3e9b8);
  }
  if (mod === 9) {
    // persianas mates sobre el motor
    for (let i = 0; i < 6; i++) {
      const zp = -1.34 - i * 0.095;
      cue.push({ k: 'c', c: 0x1a1d1f, g: box(0.96, 0.012, 0.1, 0, S.h(0, zp) + 0.014, zp, 0.35) });
    }
    // cajón de faros sobre la trompa
    const z = 1.9,
      y = S.h(0, z) + 0.05;
    fr.push({ c: c.c1, g: bulto(0.5, 0.075, 0.14, 0, y, z - 0.06, 0.25, 12) });
    for (const x of [-0.36, -0.12, 0.12, 0.36]) lampara(fr, x, y + 0.01, z + 0.09, 0.078, 0xf3f1ea);
  }
  if (mod === 4) for (const e of [1, -1]) lampara(fr, e * 0.65, 0.4, zF(0.65, 0.4) + 0.02, 0.078, 0xe3e9ec);
  return { fr, tr, cap, cue, esp, yp: S.h(0, S.zf), escape: [boca[0], boca[1], boca[2] - 0.12] };
};
