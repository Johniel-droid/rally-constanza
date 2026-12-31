import * as T from 'three';
import { BAJO } from '../render/equipo.js';
import { PI, lerp, max, sin } from '../nucleo/mate.js';
import { esquina, lunas } from './carroceria.js';
import { ARR, AT, COL, DER, FRE, IZQ } from './malla.js';
import { ROSTRO, TXF, caja } from './rostros.js';

/* ═════════ PINTURA ═════════
   Un solo lienzo por carro con sus cinco vistas, en metros. Aquí va todo lo que no necesita volumen: colores, juntas de
   puertas, faros, parrillas, rejillas, números y patrocinadores. Lo que se borra del lienzo queda como hueco: así se
   abren las ventanas. */
const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0').slice(-6);
const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
export const PATRO = ['CAFÉ CORDILLERA', 'TALLER EL MORO', 'FRESAS VALLE NUEVO', 'GOMAS YAQUE'];
const CHICOS = ['FRENOS CAPÚ', 'LUBRICANTES LOMA', 'RADIO TIREO', 'CASABITO', 'EL CONVENTO', 'FILTROS NIZAO'];
const NEG = '#0d0f11';

const Lienzo = (s) => {
  const cv = document.createElement('canvas');
  cv.width = Math.round(AT.ancho * s);
  cv.height = Math.round(AT.alto * s);
  const g = cv.getContext('2d'),
    VI = {
      [IZQ]: [-1, AT.L, AT.Y1, 0, 0, AT.ancho, 1.5],
      [DER]: [1, AT.L, 1.5 + AT.Y1, 0, 1.5, AT.ancho, 1.5],
      [ARR]: [1, AT.L, 3 + AT.X, 0, 3, AT.ancho, 2.12],
      [FRE]: [1, AT.X, 5.12 + AT.Y1, 0, 5.12, 2.12, 1.5],
      [COL]: [-1, 2.14 + AT.X, 5.12 + AT.Y1, 2.14, 5.12, 2.12, 1.5],
    };
  const en = (r, f) => {
    const [d, a, b, x, y, w, h] = VI[r];
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath();
    g.rect(x * s, y * s, w * s, h * s);
    g.clip();
    g.setTransform(d * s, 0, 0, -s, a * s, b * s);
    f(g);
    g.restore();
  };
  const traza = (p, cerrar = true) => {
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (cerrar) g.closePath();
  };
  const q = {
    cv,
    g,
    en,
    todo: (r, c) => en(r, () => ((g.fillStyle = c), g.fillRect(-3, -3, 6, 6))),
    /* polígono; `r` redondea las esquinas y `m` lo repite del otro lado */
    pol(R, p, c, { r = 0, m = false, borra = false, borde = 0, cb = NEG } = {}) {
      for (const re of [].concat(R))
        for (const e of m ? [1, -1] : [1])
          en(re, () => {
            const l = re === ARR ? p.map(([x, y]) => [x, y * e]) : p.map(([x, y]) => [x * e, y]);
            g.lineJoin = 'round';
            if (borde) {
              traza(l);
              g.strokeStyle = g.fillStyle = cb;
              g.lineWidth = borde * 2;
              g.stroke();
              g.fill();
            }
            if (borra) g.globalCompositeOperation = 'destination-out';
            g.fillStyle = g.strokeStyle = c;
            if (r) {
              const n = l.length,
                cx = l.reduce((a, v) => a + v[0], 0) / n,
                cy = l.reduce((a, v) => a + v[1], 0) / n,
                D = max(...l.map((v) => Math.hypot(v[0] - cx, v[1] - cy)));
              traza(l.map(([x, y]) => [cx + (x - cx) * (1 - r / D), cy + (y - cy) * (1 - r / D)]));
              g.lineWidth = r * 1.6;
              g.stroke();
            } else traza(l);
            g.fill();
          });
    },
    lin(R, p, w, c, m = false) {
      for (const re of [].concat(R))
        for (const e of m ? [1, -1] : [1])
          en(re, () => {
            traza(re === ARR ? p.map(([x, y]) => [x, y * e]) : p.map(([x, y]) => [x * e, y]), false);
            g.lineJoin = g.lineCap = 'round';
            g.lineWidth = w;
            g.strokeStyle = c;
            g.stroke();
          });
    },
    cir(R, x, y, r, c, m = false, ry = r) {
      for (const re of [].concat(R))
        for (const e of m ? [1, -1] : [1])
          en(re, () => {
            g.beginPath();
            if (re === ARR) g.ellipse(x, y * e, r, ry, 0, 0, 7);
            else g.ellipse(x * e, y, r, ry, 0, 0, 7);
            g.fillStyle = c;
            g.fill();
          });
    },
    /* el costado da la vuelta: su color en la esquina sigue parejo por todo el frente (o la cola) */
    vuelta(R, z) {
      const [d, a, , x, y, w, h] = VI[R],
        [d0, a0] = VI[IZQ];
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(cv, Math.round((a0 + d0 * z) * s), 0, 1, h * s, x * s, y * s, w * s, h * s);
      g.restore();
      return [d, a];
    },
    /* texto derecho, sin espejo, centrado en ese punto de la vista; h en metros */
    txt(r, x, y, h, t, c, { max: mx = 9, giro = 0, borde = 0, cb = '#000', fuente = 'italic 900' } = {}) {
      const [d, a, b] = VI[r];
      g.save();
      g.setTransform(1, 0, 0, 1, (a + d * x) * s, (b - y) * s);
      g.rotate(giro);
      g.font = `${fuente} ${h * s * 1.28}px Kanit,Arial`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (borde) {
        g.lineJoin = 'round';
        g.lineWidth = borde * 2 * s;
        g.strokeStyle = cb;
        g.strokeText(t, 0, h * s * 0.06, mx * s);
      }
      g.fillStyle = c;
      g.fillText(t, 0, h * s * 0.06, mx * s);
      g.restore();
    },
    /* imagen centrada, derecha */
    img(r, x, y, w, im, giro = 0) {
      const [d, a, b] = VI[r];
      g.save();
      g.setTransform(1, 0, 0, 1, (a + d * x) * s, (b - y) * s);
      g.rotate(giro);
      g.drawImage(im, (-w * s) / 2, (-w * s) / 2, w * s, w * s);
      g.restore();
    },
  };
  return q;
};
const LADOS = [IZQ, DER];
/* curva para trazos amplios: puntos de una bézier cúbica */
const bz = (a, b, c, d, n = 16) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      u = 1 - t;
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });

/* ── diseños: los mismos trazos pasan del costado al capó y al techo ── */
const disenos = (q, dis, C1, C2, C3, zf, zr) => {
  const P = q.pol,
    S = LADOS;
  switch (dis) {
    case 1:
      P(
        S,
        [
          [-2.4, 0],
          [2.4, 0],
          [2.4, 0.33],
          [-2.4, 0.33],
        ],
        C2,
      );
      break;
    case 2: {
      for (const [a, b, c] of [
        [0.05, 0.3, C2],
        [0.33, 0.365, C3],
      ])
        P(
          ARR,
          [
            [-2.4, a],
            [2.4, a],
            [2.4, b],
            [-2.4, b],
          ],
          c,
          { m: true },
        );
      P(
        S,
        [
          [-2.4, 0.33],
          [2.4, 0.33],
          [2.4, 0.47],
          [-2.4, 0.47],
        ],
        C2,
      );
      P(
        S,
        [
          [-2.4, 0.49],
          [2.4, 0.49],
          [2.4, 0.515],
          [-2.4, 0.515],
        ],
        C3,
      );
      break;
    }
    case 3: {
      const c = bz([2.4, 0.6], [1.1, 0.66], [0.2, 0.46], [-1, 0.62]).concat(
        bz([-1, 0.62], [-1.5, 0.7], [-2, 0.86], [-2.4, 0.9]),
      );
      P(S, [...c, [-2.4, 0], [2.4, 0]], C2);
      q.lin(S, c, 0.035, C3);
      P(
        ARR,
        [
          [0.95, 0],
          [2.3, 0.62],
          [2.3, -0.62],
        ],
        C2,
      );
      break;
    }
    case 4: {
      const k = 0.105;
      for (let i = 0; i < 17; i++)
        for (let j = 0; j < 12; j++) {
          const z = -0.35 - i * k,
            y = j * k + 0.1;
          if ((i + j) % 2 && i > 5 * Math.abs(sin(j * 1.9)))
            P(
              S,
              [
                [z, y],
                [z - k, y],
                [z - k, y + k],
                [z, y + k],
              ],
              C2,
            );
        }
      for (let i = 0; i < 20; i++)
        for (let j = -10; j < 10; j++)
          if ((i + j) & 1) {
            const z = -0.5 - i * k;
            P(
              ARR,
              [
                [z, j * k],
                [z - k, j * k],
                [z - k, (j + 1) * k],
                [z, (j + 1) * k],
              ],
              C2,
            );
          }
      P(
        S,
        [
          [2.4, 0.1],
          [2.4, 0.4],
          [-0.2, 0.33],
          [-0.2, 0.1],
        ],
        C3,
      );
      break;
    }
    case 5: {
      const b = [
          [2.4, 0.56],
          [1.0, 0.5],
          [0.98, 0.66],
          [-0.3, 0.44],
          [-0.24, 0.63],
          [-1.3, 0.55],
          [-2.4, 0.78],
        ],
        a = [
          [-2.4, 0],
          [2.4, 0],
        ];
      P(S, [...b, ...a], C2);
      q.lin(S, b, 0.05, C3);
      P(
        ARR,
        [
          [2.2, 0.34],
          [1.35, 0.2],
          [1.42, 0.05],
          [0.8, 0.1],
          [0.8, -0.1],
          [1.32, -0.2],
          [1.25, -0.05],
          [2.2, -0.12],
        ],
        C2,
      );
      break;
    }
    case 6: {
      // dos barridos que nacen en la rueda de adelante y se abren hacia atrás
      const up = bz([1.35, 0.8], [0.6, 0.86], [-0.6, 0.62], [-2.4, 1.05]),
        dn = bz([-2.4, 0.5], [-0.8, 0.34], [0.2, 0.62], [1.35, 0.8]);
      P(S, [...up, ...dn], C2);
      const u2 = bz([1.25, 0.72], [0.5, 0.62], [-0.4, 0.36], [-2.4, 0.42]),
        d2 = bz([-2.4, 0.3], [-0.7, 0.26], [0.3, 0.5], [1.25, 0.72]);
      P(S, [...u2, ...d2], C3);
      const c = bz([2.25, 0.62], [1.6, 0.6], [1.2, 0.35], [0.95, 0.12]),
        d = bz([0.95, 0.34], [1.3, 0.62], [1.7, 0.78], [2.25, 0.8]);
      P(ARR, [...c, ...d], C2, { m: true });
      P(
        ARR,
        [
          [-1.35, 1],
          [-2.4, 1],
          [-2.4, 0.2],
          [-1.75, 0.55],
        ],
        C2,
        { m: true },
      );
      break;
    }
    case 7:
      P(
        S,
        [
          [-0.15, 0],
          [-0.75, 1.6],
          [-2.4, 1.6],
          [-2.4, 0],
        ],
        C2,
      );
      P(
        S,
        [
          [0.0, 0],
          [-0.6, 1.6],
          [-0.75, 1.6],
          [-0.15, 0],
        ],
        C3,
      );
      P(
        ARR,
        [
          [-0.5, -1.1],
          [-2.4, -1.1],
          [-2.4, 1.1],
          [-0.5, 1.1],
        ],
        C2,
      );
      P(
        ARR,
        [
          [2.3, 0],
          [2.3, 1.1],
          [0.95, 1.1],
          [0.95, 0.12],
        ],
        C2,
      );
      P(
        ARR,
        [
          [2.3, -0.06],
          [2.3, 0.02],
          [0.95, 0.16],
          [0.95, 0.06],
        ],
        C3,
      );
      break;
    case 8: {
      // facetas: planos en punta, de los carros de ahora
      P(
        S,
        [
          [2.4, 0],
          [2.4, 0.74],
          [1.62, 0.93],
          [0.98, 0.56],
          [0.2, 0.4],
          [-0.1, 0],
        ],
        C2,
      );
      P(
        S,
        [
          [-0.55, 0],
          [-0.15, 0.5],
          [-0.95, 0.72],
          [-1.55, 1.0],
          [-2.4, 0.86],
          [-2.4, 0],
        ],
        C2,
      );
      P(
        S,
        [
          [0.5, 0.94],
          [-0.55, 0.66],
          [-0.95, 0.78],
          [-0.3, 0.98],
        ],
        C2,
      );
      q.lin(
        S,
        [
          [1.62, 0.93],
          [0.98, 0.56],
          [0.2, 0.4],
        ],
        0.022,
        C3,
      );
      q.lin(
        S,
        [
          [-0.15, 0.5],
          [-0.95, 0.72],
          [-1.55, 1.0],
        ],
        0.022,
        C3,
      );
      P(
        ARR,
        [
          [2.3, 0.14],
          [1.75, 0.3],
          [1.35, 0.72],
          [1.5, 1.1],
          [2.3, 1.1],
        ],
        C2,
        { m: true },
      );
      P(
        ARR,
        [
          [1.0, 0.7],
          [1.5, 0.24],
          [1.3, 0.16],
          [0.95, 0.34],
        ],
        C2,
        { m: true },
      );
      P(
        ARR,
        [
          [0.3, 0.2],
          [-0.2, 0.32],
          [-0.7, 0.7],
          [0.3, 0.7],
        ],
        C2,
        { m: true },
      );
      P(
        ARR,
        [
          [-1.2, 1.1],
          [-1.5, 0.3],
          [-2.4, 0.2],
          [-2.4, 1.1],
        ],
        C2,
        { m: true },
      );
      break;
    }
    default: {
      // barras inclinadas sobre la rueda de atrás y franja en el capó, como en los ochenta
      const b = (z, a, c) =>
        P(
          S,
          [
            [z, 0],
            [z - 0.62, 1.6],
            [z - 0.62 - a, 1.6],
            [z - a, 0],
          ],
          c,
        );
      b(-0.28, 0.4, C2);
      b(-0.72, 2.4, C3);
      P(
        S,
        [
          [2.4, 0],
          [2.4, 0.335],
          [-2.4, 0.335],
          [-2.4, 0],
        ],
        C3,
      );
      P(
        ARR,
        [
          [-1.3, -1.1],
          [-2.4, -1.1],
          [-2.4, 1.1],
          [-1.3, 1.1],
        ],
        C3,
      );
      P(
        ARR,
        [
          [1.62, 0],
          [1.5, 1.1],
          [1.86, 1.1],
          [1.98, 0],
        ],
        C2,
        { m: true },
      );
    }
  }
  q.vuelta(FRE, zf);
  q.vuelta(COL, zr);
  if (dis === 2)
    P(
      [FRE, COL],
      [
        [0.05, 0.55],
        [0.3, 0.55],
        [0.3, 1],
        [0.05, 1],
      ],
      C2,
      { m: true },
    );
  if (dis === 8) {
    P(
      FRE,
      [
        [-0.42, 0.86],
        [0.42, 0.86],
        [0.7, 0.5],
        [0.56, 0.1],
        [-0.56, 0.1],
        [-0.7, 0.5],
      ],
      C1,
    );
    P(
      COL,
      [
        [-0.3, 1.02],
        [0.3, 1.02],
        [0.52, 0.5],
        [-0.52, 0.5],
      ],
      C1,
    );
  }
};

/* fino: metros a píxeles; el carro del jugador lleva el doble de detalle que los rivales */
export const pintar = ({ mod, S, c1, c2, c3, dis, n, cart, emblema, fino, retro }) => {
  const s = (fino ? 340 : 176) * (BAJO ? 0.6 : 1),
    q = Lienzo(s),
    { E, C } = S,
    LN = lunas(S),
    C1 = hex(c1),
    C2 = hex(c2),
    C3 = hex(c3);
  for (const r of [IZQ, DER, ARR, FRE, COL]) q.todo(r, C1);
  q.esq = esquina(S, 0);
  disenos(q, dis, C1, C2, C3, q.esq(0.55)[1], esquina(S, 1)(0.6)[1]);
  // esquina blanca para las piezas de color liso
  q.g.fillStyle = '#fff';
  q.g.fillRect(4.28 * s, 5.14 * s, 0.4 * s, 1.5 * s);
  // ── bajos y sombra de contacto junto a los arcos
  q.pol(
    LADOS,
    [
      [-2.4, 0],
      [2.4, 0],
      [2.4, 0.262],
      [-2.4, 0.262],
    ],
    '#17191b',
  );
  for (const r of LADOS)
    q.en(r, (g) => {
      for (const zw of [1.27, -1.23]) {
        const G = g.createRadialGradient(zw, S.YR, E.ala.R - 0.01, zw, S.YR, E.ala.R + 0.075);
        G.addColorStop(0, 'rgba(0,0,0,.62)');
        G.addColorStop(0.3, 'rgba(0,0,0,.2)');
        G.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = G;
        g.beginPath();
        g.arc(zw, S.YR, E.ala.R + 0.075, 0, 7);
        g.fill();
      }
      const G = g.createLinearGradient(0, 0.24, 0, 0.42);
      G.addColorStop(0, 'rgba(0,0,0,.42)');
      G.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = G;
      g.fillRect(-2.4, 0.2, 4.8, 0.24);
    });
  // ── juntas
  const J = 'rgba(0,0,0,.8)',
    B = 'rgba(255,255,255,.22)',
    junta = (r, p, m) => {
      q.lin(r, p, 0.0085, J, m);
      q.lin(
        r,
        p.map(([a, b]) => [a - 0.007, b - 0.005]),
        0.004,
        B,
        m,
      );
    };
  const zp = E.puertas === 4 ? -0.16 : -0.46,
    yh = (z) => S.ys(z) - 0.02;
  junta(LADOS, [
    [0.68, yh(0.68)],
    [0.73, 0.7],
    [0.72, 0.33],
    [0.66, 0.285],
    [zp + 0.05, 0.285],
    [zp, 0.33],
    [zp - 0.01, yh(zp)],
  ]);
  if (E.puertas === 4)
    junta(LADOS, [
      [zp, 0.33],
      [zp - 0.04, 0.285],
      [-0.7, 0.285],
      [-0.78, 0.36],
      [-0.86, 0.6],
      [-1.0, 0.8],
      [-1.02, yh(-1.02)],
    ]);
  junta(LADOS, [
    [1.27 + E.ala.R + 0.03, E.yP],
    [2.3, E.yP],
  ]);
  junta(LADOS, [
    [-1.23 - E.ala.R - 0.03, E.yQ],
    [-2.3, E.yQ],
  ]);
  const zm = C.zD - 0.1;
  if (E.zR < C.zD - 0.35) {
    junta(
      ARR,
      [
        [zm, 0],
        [zm, 0.62],
        [zm - 0.06, 0.68],
        [-2.4, 0.68],
      ],
      true,
    );
    junta(
      COL,
      [
        [0.68, 1],
        [0.6, E.yQ + 0.03],
        [0, E.yQ + 0.03],
      ],
      true,
    );
  } else
    junta(
      COL,
      [
        [0.72, 1.5],
        [0.74, 0.95],
        [0.66, E.yQ + 0.03],
        [0, E.yQ + 0.03],
      ],
      true,
    );
  // manijas, tapa de gasolina y seguros del capó
  for (const z of E.puertas === 4 ? [zp + 0.13, -0.86] : [zp + 0.14]) {
    q.pol(LADOS, caja(z - 0.075, z + 0.075, 0.775, 0.808), NEG, { r: 0.012 });
    q.pol(LADOS, caja(z - 0.055, z + 0.065, 0.786, 0.803), C1, { r: 0.008 });
  }
  q.pol(DER, caja(-1.58, -1.44, 0.8, 0.9), C1, { r: 0.02, borde: 0.004, cb: J });
  q.cir(ARR, S.zf - 0.12, 0.42, 0.022, '#c9ced1', true);
  q.cir(ARR, S.zf - 0.12, 0.42, 0.01, NEG, true);
  q.pol(ARR, caja(0.8, 0.993, -0.8, 0.8), '#15181a'); // rejilla al pie del parabrisas
  // ── ventanas
  const cinta = (t0, t1, v0, v1) => {
    const l = [];
    for (let i = 0; i <= 12; i++) l.push(LN.lado(lerp(t0, t1, i / 12), v0));
    for (let i = 0; i <= 12; i++) l.push(LN.lado(lerp(t1, t0, i / 12), v1));
    return l;
  };
  const V =
    E.puertas === 4
      ? [
          [0.05, 0.475],
          [0.51, 0.82],
        ]
      : [
          [0.05, 0.6],
          [0.645, 0.87],
        ];
  q.pol(LADOS, cinta(V[0][0], V[1][1], 0.13, 0.875), NEG, { borde: 0.022 });
  for (const [a, b] of V) q.pol(LADOS, cinta(a, b, 0.14, 0.865), '#000', { borra: true, r: 0.035 });
  const luna = (u, v0, v1, at) => {
    const l = [];
    for (let i = 0; i <= 14; i++) l.push(LN.cara(lerp(-u, u, i / 14), v0, at).slice(0, 2));
    for (let i = 0; i <= 14; i++) l.push(LN.cara(lerp(u, -u, i / 14), v1, at).slice(0, 2));
    return l;
  };
  q.pol(FRE, luna(0.96, 0.03, 0.965), NEG, { borde: 0.012 });
  q.pol(FRE, luna(0.95, 0.07, 0.94), '#000', { borra: true, r: 0.03 });
  q.pol(COL, luna(0.9, 0.1, 0.9, 1), NEG, { borde: 0.02 });
  q.pol(COL, luna(0.88, 0.13, 0.88, 1), '#000', { borra: true, r: 0.04 });
  // ── cara propia
  (ROSTRO[mod] || ROSTRO[0])(q, C2);
  q.pol(COL, caja(-0.2, 0.2, E.yQ + 0.075, E.yQ + 0.165), '#e9e6da', { r: 0.008 });
  q.txt(COL, 0, E.yQ + 0.12, 0.06, 'RC ' + String(n).padStart(3, '0'), '#15110d', { max: 0.36, fuente: '700' });
  // ── número, patrocinadores y calcomanías
  const claro = (c) => (lum(c) > 0.55 ? '#14181b' : '#ffffff'),
    zn = E.puertas === 4 ? 0.28 : 0.2;
  for (const r of LADOS) {
    if (retro) {
      q.pol(r, caja(zn - 0.25, zn + 0.25, 0.4, 0.82), '#f6f4ec', { r: 0.02, borde: 0.006 });
      q.txt(r, zn, 0.6, 0.33, n, '#15110d', { max: 0.44, fuente: '900' });
    } else {
      q.pol(r, caja(zn - 0.24, zn + 0.24, 0.4, 0.84), '#f6f4ec', { r: 0.018, borde: 0.006 });
      q.pol(r, caja(zn - 0.24, zn + 0.24, 0.765, 0.84), '#0b211d', { r: 0.012 });
      q.pol(r, caja(zn - 0.24, zn + 0.24, 0.4, 0.45), '#ff7d1f', { r: 0.01 });
      q.txt(r, zn, 0.803, 0.045, 'RALLY CONSTANZA', '#fff3da', { max: 0.42 });
      q.txt(r, zn, 0.607, 0.25, n, '#15110d', { max: 0.42 });
    }
    const d = PATRO[cart % 4],
      zt = E.puertas === 4 ? -0.4 : -0.56;
    q.txt(r, zt, 0.515, 0.075, d.split(' ').slice(0, 1).join(' '), '#ffffff', {
      max: 0.42,
      borde: 0.008,
      cb: '#14181b',
    });
    q.txt(r, zt, 0.42, 0.075, d.split(' ').slice(1).join(' '), '#ffffff', { max: 0.36, borde: 0.008, cb: '#14181b' });
    // calcomanías chicas en el guardabarros de adelante y sobre el faldón
    CHICOS.slice(0, 3).forEach((t, i) => {
      const y = 0.79 - i * 0.052;
      q.pol(r, caja(0.755, 0.93, y - 0.021, y + 0.021), ['#f6f4ec', '#d8321f', '#f2c21c'][i], { r: 0.004 });
      q.txt(r, 0.8425, y, 0.025, t, ['#15110d', '#ffffff', '#15110d'][i], { max: 0.16 });
    });
    q.txt(r, -1.86, 0.75, 0.04, CHICOS[(cart + 3) % 6], claro(dis === 1 ? c1 : c2), { max: 0.36 });
  }
  if (TXF[mod])
    q.txt(FRE, 0, TXF[mod], 0.05, PATRO[(cart + 1) % 4], '#ffffff', { max: 0.7, borde: 0.007, cb: '#14181b' });
  q.txt(COL, 0, E.yQ - 0.045, 0.05, PATRO[cart % 4], '#ffffff', { max: 1.0, borde: 0.007, cb: '#14181b' });
  if (emblema) {
    q.img(ARR, 1.36, 0, 0.62, emblema, -PI / 2);
    for (const r of LADOS) q.img(r, -1.86, 0.86, 0.17, emblema);
  } else
    q.txt(ARR, S.zf - 0.11, 0, 0.085, PATRO[cart % 4], '#ffffff', {
      max: 0.8,
      giro: -PI / 2,
      borde: 0.01,
      cb: '#14181b',
    });
  // número del techo, detrás del respiradero; se lee desde la cámara de persecución
  const zt = (C.zC - 0.3) / 2,
    lt = Math.min(0.2, (-0.32 - C.zC) / 2);
  q.pol(ARR, caja(zt - lt, zt + lt, -0.24, 0.24), '#f6f4ec', { r: 0.02, borde: 0.006 });
  q.txt(ARR, zt, 0, lt * 1.45, n, '#15110d', { max: 0.42, giro: PI / 2 });
  const t = new T.CanvasTexture(q.cv);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = BAJO ? 1 : fino ? 8 : 4;
  return t;
};
