import { comun } from '../render/recursos.js';
import * as T from 'three';
import { MOD, VID } from '../datos/vehiculos.js';
import { CGY, RU } from '../fisica/base.js';
import { CART } from '../mundo/letreros.js';
import { PI, abs, cos, exp, floor, hypot, lerp, max, min, sin, sqrt, ss } from '../nucleo/mate.js';
import { col } from '../render/escena.js';
import { bola, box, cyl, merge, tex } from '../render/geometria.js';
import { BM, GM, LUZ } from './pintura.js';

/* sombreado suave que respeta las aristas: promedia solo las caras que casi miran hacia el mismo lado */
const suaviza = (g) => {
  const P = g.attributes.position,
    n = P.count,
    F = new Float32Array(n * 3),
    m = new Map();
  g.computeVertexNormals();
  const A = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const k = Math.round(P.getX(i) * 400) + ',' + Math.round(P.getY(i) * 400) + ',' + Math.round(P.getZ(i) * 400);
    (m.get(k) || m.set(k, []).get(k)).push(i);
  }
  for (const l of m.values())
    for (const i of l) {
      let x = 0,
        y = 0,
        z = 0;
      const a = A.getX(i),
        b = A.getY(i),
        c = A.getZ(i);
      for (const j of l) {
        const p = A.getX(j),
          q = A.getY(j),
          r = A.getZ(j);
        if (a * p + b * q + c * r > 0.76) {
          x += p;
          y += q;
          z += r;
        }
      }
      const L = hypot(x, y, z) || 1;
      F[i * 3] = x / L;
      F[i * 3 + 1] = y / L;
      F[i * 3 + 2] = z / L;
    }
  g.setAttribute('normal', new T.BufferAttribute(F, 3));
  return g;
};
const numT = (n, bg, fg) =>
  tex(192, 144, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (bg) {
      g.fillStyle = bg;
      g.beginPath();
      g.ellipse(w / 2, h / 2, w * 0.48, h * 0.48, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = fg;
    g.font = 'italic 900 100px Kanit,Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(n, w / 2, h / 2 + 7, w * 0.78);
  });
// malla de triángulos sueltos con un color cada uno
const Tri = () => {
  const p = [],
    c = [];
  return {
    p,
    c,
    t(a, b, d, k) {
      const C = k.isColor ? k : col(k);
      for (const q of [a, b, d]) {
        p.push(...q);
        c.push(C.r, C.g, C.b);
      }
    },
    q(a, b, d, e, k) {
      this.t(a, b, d, k);
      this.t(a, d, e, k);
    },
    // cuadrilátero dividido en n×m para que pueda abollarse; f(u,v) da el color
    malla(a, b, d, e, n, m, f) {
      const P = (u, v) => [0, 1, 2].map((i) => lerp(lerp(a[i], b[i], u), lerp(e[i], d[i], u), v));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          if (f((i + 0.5) / n, (j + 0.5) / m))
            this.q(
              P(i / n, j / m),
              P((i + 1) / n, j / m),
              P((i + 1) / n, (j + 1) / m),
              P(i / n, (j + 1) / m),
              f((i + 0.5) / n, (j + 0.5) / m),
            );
    },
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      return g;
    },
  };
};
const ruedaG = comun(
  (() => {
    const a = [],
      b2 = [],
      r = (L, c, g) => L.push({ c, g: g.rotateZ(PI / 2) });
    r(a, 0x1b1a19, new T.CylinderGeometry(0.32, 0.32, 0.15, 22));
    for (const e of [-1, 1])
      r(
        a,
        0x232120,
        new T.CylinderGeometry(e > 0 ? 0.285 : 0.32, e > 0 ? 0.32 : 0.285, 0.035, 22).translate(0, e * 0.092, 0),
      );
    for (let i = 0; i < 22; i++)
      a.push({ c: 0x100f0f, g: box(0.17, 0.018, 0.03, 0, 0.322, 0).rotateX((i / 22) * 2 * PI) });
    return [merge(a)];
  })(),
);
/* rines: cinco estilos, cualquier color */
const RIN = {};
const rin = (est, c) =>
  RIN[est + '-' + c] ||
  (RIN[est + '-' + c] = comun(
    (() => {
      const b2 = [];
      for (const e of [-1, 1]) {
        b2.push({ c, g: new T.TorusGeometry(0.21, 0.017, 6, 24).rotateY(PI / 2).translate(e * 0.108, 0, 0) });
        if (est === 1)
          for (let i = 0; i < 5; i++)
            b2.push({ c, g: box(0.032, 0.21, 0.085, e * 0.113, 0.105, 0).rotateX((i / 5) * 2 * PI) });
        else if (est === 2) {
          b2.push({ c, g: new T.CylinderGeometry(0.2, 0.2, 0.02, 24).rotateZ(PI / 2).translate(e * 0.113, 0, 0) });
          for (let i = 0; i < 8; i++)
            b2.push({
              c: 0x15171a,
              g: new T.CylinderGeometry(0.026, 0.026, 0.012, 8)
                .rotateZ(PI / 2)
                .translate(e * 0.124, 0.135, 0)
                .rotateX((i / 8) * 2 * PI),
            });
        } else if (est === 3)
          for (let i = 0; i < 6; i++)
            for (const q of [-0.16, 0.16])
              b2.push({ c, g: box(0.026, 0.2, 0.022, e * 0.113, 0.11, 0).rotateX((i / 6) * 2 * PI + q) });
        else if (est === 4)
          for (let i = 0; i < 3; i++)
            b2.push({ c, g: box(0.034, 0.2, 0.15, e * 0.113, 0.105, 0).rotateX((i / 3) * 2 * PI) });
        else
          for (let i = 0; i < 7; i++)
            b2.push({ c, g: box(0.03, 0.2, 0.042, e * 0.113, 0.11, 0).rotateX((i / 7) * 2 * PI) });
        b2.push({
          c: 0xbfc4c8,
          g: new T.CylinderGeometry(0.045, 0.045, 0.03, 10).rotateZ(PI / 2).translate(e * 0.125, 0, 0),
        });
        b2.push({
          c: 0x1a1c1e,
          g: new T.CylinderGeometry(0.2, 0.2, 0.006, 22).rotateZ(PI / 2).translate(e * 0.108, 0, 0),
        });
      }
      b2.push({ c: 0x6c7074, g: new T.CylinderGeometry(0.16, 0.16, 0.03, 20).rotateZ(PI / 2) });
      return merge(b2);
    })(),
  ));
const embT = (k) =>
  tex(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.translate(128, 128);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const F = (c, f, o = 10) => {
        g.beginPath();
        f();
        if (o) {
          g.strokeStyle = '#fff3da';
          g.lineWidth = o * 2;
          g.stroke();
        }
        g.fillStyle = c;
        g.fill();
      },
      P = (...p) => {
        p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
        g.closePath();
      },
      c1 = '#ff7d1f',
      c2 = '#0b211d',
      c3 = '#d8321f',
      c4 = '#fff3da',
      c5 = '#1f8a7d';
    if (k === 1) {
      F(c5, () => {
        g.moveTo(-88, 30);
        g.quadraticCurveTo(-70, -20, -20, -44);
        P(
          [-20, -44],
          [-6, -78],
          [8, -46],
          [28, -74],
          [38, -38],
          [62, -56],
          [64, -20],
          [88, -28],
          [82, 30],
          [60, 70],
          [0, 62],
          [-40, 58],
          [-88, 44],
        );
      });
      F(c2, () => P([-88, 36], [-30, 34], [20, 44], [-30, 50], [-84, 46]), 0);
      F(c1, () => g.ellipse(-18, -6, 15, 13, 0, 0, 7), 0);
      F(c2, () => g.ellipse(-20, -6, 5, 12, 0.2, 0, 7), 0);
      F(c4, () => P([-66, 2], [-56, -26], [-46, -4]), 0);
    } else if (k === 2) {
      F(c1, () => {
        P([-60, -10], [-20, -34], [30, -30], [64, 20], [40, 88], [-20, 84], [-34, 30]);
      });
      F(c3, () => P([-30, -32], [-44, -74], [-18, -58], [-4, -92], [12, -56], [38, -78], [34, -28], [0, -20]));
      F('#f2c21c', () => P([-94, 4], [-48, -18], [-44, 14]), 6);
      F(c3, () => g.ellipse(-38, 34, 12, 24, 0.2, 0, 7), 6);
      F(c4, () => g.arc(-12, -2, 12, 0, 7), 0);
      F(c2, () => g.arc(-15, -2, 6, 0, 7), 0);
      F(c2, () => P([-30, -22], [4, -16], [-2, -8], [-26, -12]), 0);
    } else if (k === 3) {
      F(c3, () => P([-44, -30], [44, -30], [56, 8], [30, 70], [0, 88], [-30, 70], [-56, 8]));
      for (const e of [-1, 1])
        F(
          c4,
          () => {
            g.moveTo(e * 40, -24);
            g.quadraticCurveTo(e * 104, -22, e * 92, -84);
            g.quadraticCurveTo(e * 70, -52, e * 30, -46);
            g.closePath();
          },
          7,
        );
      F(c2, () => P([-22, 44], [22, 44], [14, 68], [-14, 68]), 0);
      for (const e of [-1, 1]) {
        F(c4, () => P([e * 14, 2], [e * 40, -10], [e * 34, 12]), 0);
        F(c1, () => g.arc(e * 8, 58, 5, 0, 7), 0);
      }
      F(c2, () => P([-34, -30], [0, -6], [34, -30], [0, -20]), 0);
    } else if (k === 4) F('#f2c21c', () => P([24, -96], [-52, 14], [-8, 14], [-28, 96], [56, -22], [8, -22]), 14);
    else if (k === 5) {
      F(
        '#7d5230',
        () => {
          g.moveTo(-10, 88);
          g.quadraticCurveTo(-4, 10, 14, -26);
          g.lineTo(28, -20);
          g.quadraticCurveTo(14, 20, 16, 88);
          g.closePath();
        },
        8,
      );
      for (const [a, l] of [
        [-2.9, 86],
        [-2.3, 84],
        [-1.6, 64],
        [-0.9, 80],
        [-0.2, 84],
        [0.35, 64],
        [2.75, 62],
      ])
        F(
          c5,
          () => {
            const x = 20 + cos(a) * l,
              y = -30 + sin(a) * l * 0.72 + 16;
            g.moveTo(20, -30);
            g.quadraticCurveTo(20 + cos(a) * l * 0.5 - 8, -30 + sin(a) * l * 0.7 - 22, x, y);
            g.quadraticCurveTo(20 + cos(a) * l * 0.4, -30 + sin(a) * l * 0.4 + 6, 20, -30);
            g.closePath();
          },
          4,
        );
    } else if (k === 6) {
      for (const q of [0, PI])
        F(c5, () => {
          g.save();
          g.rotate(q);
          g.moveTo(-46, 0);
          g.bezierCurveTo(-50, -60, 30, -98, 96, -46);
          g.bezierCurveTo(40, -66, 14, -40, 46, 0);
          g.closePath();
          g.restore();
        });
      F(c4, () => g.arc(0, 0, 40, 0, 7), 0);
      F(c3, () => g.arc(0, 0, 22, 0, 7), 0);
      F(c2, () => g.ellipse(0, 0, 6, 19, 0, 0, 7), 0);
    } else if (k === 7) {
      F(c4, () => {
        g.arc(0, -18, 66, PI * 0.86, PI * 0.14);
        g.lineTo(36, 36);
        g.lineTo(34, 76);
        g.lineTo(-34, 76);
        g.lineTo(-36, 36);
        g.closePath();
      });
      F(
        c1,
        () => {
          g.arc(0, -26, 72, PI, 0);
          g.lineTo(72, -20);
          g.lineTo(-72, -20);
          g.closePath();
        },
        0,
      );
      F(
        c2,
        () => {
          g.rect(-52, -20, 104, 30);
        },
        0,
      );
      F(c3, () => g.rect(-44, -14, 88, 16), 0);
      for (const x of [-18, 0, 18]) F(c2, () => g.rect(x - 3, 50, 6, 26), 0);
      F(c2, () => P([0, 22], [9, 40], [-9, 40]), 0);
    } else if (k === 8) {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const a = -PI / 2 + (i * PI) / 5,
          r = i % 2 ? 40 : 94;
        p.push([cos(a) * r, sin(a) * r]);
      }
      F(c3, () => P(...p));
      const p2 = p.map(([x, y]) => [x * 0.52, y * 0.52]);
      F(c4, () => P(...p2), 0);
    }
  });
export function hacerCarro({
  c1,
  c2,
  c3 = 0xf4efe2,
  n,
  ghost,
  cart = 0,
  mod = 0,
  dis = 0,
  ale = 1,
  rn = 0,
  rc = 0xd9a13a,
  vd = 0,
  emb = 0,
  nom = '',
  fino = 0,
}) {
  const Mo = MOD[mod] || MOD[0];
  const root = new T.Group(),
    caja = new T.Group();
  caja.position.y = -CGY;
  root.add(caja);
  const defs = [],
    piezas = {},
    osc = 0x1d2022,
    cre = 0xf4efe2;
  const mat = (k) => (ghost ? GM : BM[k]),
    poner = (g, k, G = caja, def = true) => {
      if (k === 'g' && !ghost) suaviza(g);
      const o = new T.Mesh(g, mat(k));
      o.castShadow = !ghost && k !== 'v';
      o.receiveShadow = !ghost;
      o.frustumCulled = false;
      G.add(o);
      if (def && !ghost) {
        g.userData.base = g.attributes.position.array.slice();
        defs.push(o);
      }
      return o;
    };
  // ── secciones de la carrocería, de atrás hacia adelante
  const ZF = 1.27,
    ZT = -1.23,
    W = (z) =>
      0.83 +
      Mo.an -
      (z > 1.5 ? 0.13 * ((z - 1.5) / 0.5) ** 2 : 0) -
      (z < -1.6 ? 0.07 * ((-1.6 - z) / 0.4) ** 2 : 0) +
      Mo.fl *
        (Mo.cuad
          ? exp(-(((z - ZF) / 0.5) ** 8)) + exp(-(((z - ZT) / 0.5) ** 8))
          : exp(-(((z - ZF) / 0.34) ** 2)) + exp(-(((z - ZT) / 0.34) ** 2))),
    YB = (z) => {
      let y = z > 1.8 ? lerp(0.24, 0.36, (z - 1.8) / 0.2) : z < -1.65 ? lerp(0.24, 0.42, (-1.65 - z) / 0.35) : 0.24;
      for (const w of [ZF, ZT]) {
        const d = abs(z - w);
        if (d < 0.41) y = max(y, 0.31 + sqrt(0.41 ** 2 - d * d));
      }
      return y;
    },
    YS = (z) =>
      z > 0.86
        ? lerp(0.93, Mo.nar, ((z - 0.86) / 1.14) ** Mo.ne)
        : Mo.redondo && z < -1.6
          ? lerp(0.95, 0.8, ((-1.6 - z) / 0.4) ** 1.6)
          : z < -1.75
            ? 0.95
            : 0.93;
  const sec = (z) => {
    const w = W(z),
      b = min(YB(z), YS(z) - 0.1),
      s = YS(z),
      m = max(b + 0.03, 0.5);
    return [
      [w * 0.95, b],
      [w, b + 0.02],
      [w, lerp(m, s, 0.3)],
      [w * 0.985, s - 0.11],
      [w * 0.9, s - 0.01],
      [w * 0.5, s + 0.022],
      [0, s + 0.035],
    ];
  };
  const C1 = col(c1).multiplyScalar(0.8),
    C2 = col(c2),
    CR = col(c3),
    OS = col(osc),
    tri = (x) => abs((((x % 1) + 1) % 1) - 0.5) * 2;
  /* diseños de pintura: color según el lugar de la carrocería */
  const librea = (y, z, x) => {
      const arr = y > YS(z) - 0.02;
      switch (dis) {
        case 1:
          return C1;
        case 2:
          return arr ? (abs(x) < 0.3 ? C2 : C1) : y > 0.56 && y < 0.66 ? C2 : C1;
        case 3:
          return arr ? C1 : y < 0.62 ? C2 : y < 0.7 ? CR : C1;
        case 4:
          return z < -0.35 && !arr
            ? (floor(z * 5.2 + 20) + floor(y * 7)) % 2
              ? C2
              : C1
            : z < -0.2 && z > -0.35
              ? CR
              : C1;
        case 5: {
          const k = y - (0.52 + 0.2 * tri(z * 0.9 + 0.2));
          return arr ? C1 : k < -0.04 ? C2 : k < 0.045 ? CR : C1;
        }
        case 6: {
          const q = z + abs(y - 0.62) * 2.1;
          return arr ? C1 : q > 0.1 && q < 0.62 ? C2 : q > 0.72 && q < 0.86 ? CR : q < -0.62 && q > -0.95 ? C2 : C1;
        }
        case 7:
          return abs(z + 0.05) < 0.07 || (!arr && y > 0.57 && y < 0.65) ? CR : z > 0 === y > 0.6 ? C2 : C1;
        default: {
          const q = z - (y - 0.6) * 1.25;
          return q > 0.55 && q < 1.02
            ? C2
            : q > 1.02 && q < 1.12
              ? CR
              : q < -0.95 && q > -1.42
                ? C2
                : q < -1.42 && q > -1.52
                  ? CR
                  : C1;
        }
      }
    },
    franja = (v, u) =>
      dis === 1 || dis === 3
        ? C1
        : dis === 4
          ? (floor(u * 8) + floor(v * 6)) % 2
            ? C2
            : C1
          : dis === 7
            ? abs(v - 0.5) < 0.06 || abs(u - 0.5) < 0.05
              ? CR
              : v > 0.5 === u > 0.5
                ? C2
                : C1
            : abs(v - 0.5) < (dis === 2 ? 0.22 : 0.17)
              ? C2
              : C1;
  const B0 = Tri(),
    NZ = 78,
    z0 = -2,
    z1 = 2;
  let a = sec(z0);
  const zi = (i) => lerp(z0, z1, i / NZ);
  for (let i = 0; i < NZ; i++) {
    const za = zi(i),
      zb = zi(i + 1),
      b = sec(zb);
    for (const e of [1, -1])
      for (let j = 0; j < 6; j++) {
        const y = (a[j][1] + a[j + 1][1]) / 2,
          zm = (za + zb) / 2;
        if (j > 3 && ((zm > Mo.D[2] + 0.04 && zm < 0.86) || (Mo.cama && zm < Mo.D[2] - 0.05 && zm > -1.9))) continue;
        const xm = (e * (a[j][0] + a[j + 1][0])) / 2;
        if (fino && j > 0 && j < 4 && dis !== 1) {
          const p0 = [e * a[j][0], a[j][1], za],
            p1 = [e * b[j][0], b[j][1], zb],
            p2 = [e * b[j + 1][0], b[j + 1][1], zb],
            p3 = [e * a[j + 1][0], a[j + 1][1], za],
            U = 3,
            Q2 = j === 3 ? 2 : 5,
            PT = (u, v) => [0, 1, 2].map((q) => lerp(lerp(p0[q], p1[q], u), lerp(p3[q], p2[q], u), v));
          for (let g = 0; g < U; g++)
            for (let h = 0; h < Q2; h++) {
              const c = PT((g + 0.5) / U, (h + 0.5) / Q2);
              B0.q(
                PT(g / U, h / Q2),
                PT((g + 1) / U, h / Q2),
                PT((g + 1) / U, (h + 1) / Q2),
                PT(g / U, (h + 1) / Q2),
                c[1] < 0.3 ? OS : librea(c[1], c[2], c[0]),
              );
            }
          continue;
        }
        const k =
          j === 0
            ? OS
            : j < 4
              ? y < 0.3
                ? OS
                : librea(y, zm, xm)
              : zm > 0.9 && zm < 1.85
                ? OS
                : librea(y + 0.05, zm, xm);
        B0.q(
          [e * a[j][0], a[j][1], za],
          [e * b[j][0], b[j][1], zb],
          [e * b[j + 1][0], b[j + 1][1], zb],
          [e * a[j + 1][0], a[j + 1][1], za],
          k,
        );
      }
    // pasarruedas y piso
    B0.q([-a[0][0], a[0][1], za], [a[0][0], a[0][1], za], [b[0][0], b[0][1], zb], [-b[0][0], b[0][1], zb], OS);
    a = b;
  }
  for (const [z, s] of [
    [z0, sec(z0)],
    [z1, sec(z1)],
  ])
    for (const e of [1, -1])
      for (let j = 0; j < 6; j++)
        B0.q(
          [e * s[j][0], s[j][1], z],
          [0, s[j][1], z],
          [0, s[j + 1][1], z],
          [e * s[j + 1][0], s[j + 1][1], z],
          s[j][1] < 0.55 ? OS : C1,
        );
  // ── cabina
  const A = [0.75, 0.925, 0.9],
    Bq = [0.63, 1.39, 0.2],
    Cq = Mo.C,
    Dq = Mo.D,
    m = (p, e) => [p[0] * e, p[1], p[2]];
  B0.malla(m(Bq, -1), Bq, Cq, m(Cq, -1), 6, 8, (u, v) => franja(u, v));
  for (const e of [1, -1]) {
    B0.malla(m(A, e), m(Bq, e), m(Cq, e), m(Dq, e), 8, 18, (u, v) =>
      u > 0.12 && u < 0.9 && ((v > 0.1 && v < 0.48) || (v > 0.52 && v < 0.88)) ? 0 : C1,
    );
  }
  const barra = (p, q, g) =>
    B0.malla(
      p.map((v, i) => v - (i === 0 ? g : 0)),
      p.map((v, i) => v + (i === 0 ? g : 0)),
      q.map((v, i) => v + (i === 0 ? g : 0)),
      q.map((v, i) => v - (i === 0 ? g : 0)),
      1,
      4,
      () => C1,
    );
  if (Mo.cama) {
    const x = 0.74,
      y0 = 0.6,
      za = -1.9,
      zb = Dq[2] - 0.03,
      yt = 0.95;
    B0.q([-x, y0, za], [x, y0, za], [x, y0, zb], [-x, y0, zb], OS);
    for (const e of [1, -1]) {
      B0.malla([e * x, y0, za], [e * x, y0, zb], [e * (x + 0.02), yt, zb], [e * (x + 0.02), yt, za], 8, 2, () => OS);
      B0.malla(
        [e * (x + 0.02), yt, za],
        [e * (x + 0.02), yt, zb],
        [e * (x + 0.09), yt - 0.01, zb],
        [e * (x + 0.07), yt - 0.01, za],
        8,
        1,
        () => C2,
      );
    }
    B0.q([-x, y0, za], [x, y0, za], [x, yt, za], [-x, yt, za], OS);
    B0.q([-x, y0, zb], [x, y0, zb], [x, yt, zb], [-x, yt, zb], OS);
  }
  const cuerpo = poner(B0.geo(), 'g');
  // vidrios
  const V = Tri(),
    tin = col(VID[vd][1]),
    lat = (e, u, v) => {
      const p = [0, 1, 2].map((i) => lerp(lerp(A[i], Dq[i], u), lerp(Bq[i], Cq[i], u), v));
      return [e * (p[0] + 0.012), p[1], p[2]];
    };
  V.malla([-0.7, 0.95, 0.905], [0.7, 0.95, 0.905], [0.585, 1.375, 0.245], [-0.585, 1.375, 0.245], 8, 5, () => tin);
  {
    const x = Cq[0] - 0.06,
      x2 = Dq[0] - 0.08,
      y = Cq[1] - 0.025,
      z = Cq[2] - 0.035,
      y2 = Dq[1] + 0.035,
      z2 = Dq[2] + 0.02;
    V.malla([-x, y, z], [x, y, z], [x2, y2, z2], [-x2, y2, z2], 8, 4, () => tin);
  }
  for (const e of [1, -1])
    for (const [u0, u1] of [
      [0.1, 0.5],
      [0.5, 0.9],
    ])
      V.malla(lat(e, u0, 0.11), lat(e, u1, 0.11), lat(e, u1, 0.9), lat(e, u0, 0.9), 4, 3, () => tin);
  const vid = poner(V.geo(), 'v');
  // ── piezas sueltas
  const pieza = (id, P, anc, hp, k = 'g') => {
    const G = new T.Group();
    caja.add(G);
    for (const q of ['g', 'm', 'c']) {
      const l = P.filter((p) => (p.k || k) === q);
      if (l.length) poner(merge(l), q, G);
    }
    piezas[id] = { G, anc: new T.Vector3(...anc), hp, hp0: hp, on: true };
    return G;
  };
  const bseg = (w, h, d, x, y, z, ns = 8) => new T.BoxGeometry(w, h, d, ns, 2, 1).translate(x, y, z);
  const cir = (k, c, r, x, y, z, sx = 1, p = 0.03) => ({
      k,
      c,
      g: new T.CylinderGeometry(r, r, p, 18)
        .rotateX(PI / 2)
        .scale(sx, 1, 1)
        .translate(x, y, z),
    }),
    nie = (r, x, y) =>
      [-1, 1].flatMap((e) => [cir('c', osc, r + 0.022, e * x, y, 2.135), cir('m', 0xf3e7b0, r, e * x, y, 2.155)]);
  const PF = [
    { c: c1, g: bseg(1.6, 0.2, 0.2, 0, 0.46, 2.03) },
    { c: osc, g: bseg(1.6, 0.05, 0.24, 0, 0.335, 2.05) },
  ];
  if (mod === 0)
    PF.push({ k: 'c', c: 0x101214, g: bseg(0.72, 0.13, 0.21, 0, 0.42, 2.045, 4) }, ...nie(0.095, 0.56, 0.44), {
      c: c2,
      g: bseg(1.52, 0.03, 0.22, 0, 0.315, 2.09),
    });
  else if (mod === 1)
    PF.push(
      { k: 'c', c: osc, g: bseg(1.5, 0.09, 0.212, 0, 0.47, 2.035) },
      { k: 'c', c: 0x101214, g: bseg(0.9, 0.07, 0.22, 0, 0.385, 2.035, 4) },
      ...nie(0.07, 0.62, 0.375),
    );
  else if (mod === 2) {
    PF.push(
      { c: c1, g: bseg(1.74, 0.2, 0.34, 0, 0.3, 2.12) },
      { k: 'c', c: osc, g: bseg(1.8, 0.035, 0.46, 0, 0.2, 2.16) },
      { k: 'c', c: 0x101214, g: bseg(0.8, 0.12, 0.35, 0, 0.4, 2.0, 4) },
    );
    for (const e of [1, -1])
      PF.push(
        { k: 'c', c: osc, g: box(0.03, 0.24, 0.44, e * 0.89, 0.3, 2.14) },
        { k: 'c', c: 0x101214, g: box(0.3, 0.1, 0.02, e * 0.6, 0.31, 2.295) },
      );
  } else if (mod === 3) {
    PF.push({ k: 'c', c: 0x101214, g: bseg(0.86, 0.17, 0.212, 0, 0.42, 2.04, 4) }, ...nie(0.12, 0.61, 0.42), {
      k: 'c',
      c: osc,
      g: bseg(1.6, 0.03, 0.3, 0, 0.3, 2.09),
    });
    for (let i = 0; i < 4; i++) PF.push({ k: 'm', c: 0x9aa1a6, g: box(0.8, 0.014, 0.012, 0, 0.36 + i * 0.04, 2.152) });
  } else
    PF.push({ k: 'c', c: 0x101214, g: bseg(0.98, 0.1, 0.212, 0, 0.4, 2.04, 4) }, ...nie(0.075, 0.64, 0.4), {
      c: c2,
      g: bseg(1.56, 0.03, 0.28, 0, 0.31, 2.08),
    });
  pieza('paraF', PF, [0, 0.4, 2], 0.42);
  pieza(
    'paraT',
    [
      { c: c1, g: bseg(1.58, 0.2, 0.17, 0, 0.52, -2.03) },
      { c: osc, g: bseg(1.5, 0.05, 0.18, 0, 0.4, -2.02) },
      { c: c2, g: bseg(0.5, 0.2, 0.175, 0.5, 0.52, -2.035, 3) },
    ],
    [0, 0.4, -2],
    0.42,
  );
  {
    const Hd = Tri();
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 8; j++) {
        const Pq = (u, v) => {
          const z = lerp(0.88, 1.88, u),
            w = W(z) * 0.88,
            x = lerp(-w, w, v),
            r = abs(x) / w;
          return [x, YS(z) + 0.05 - 0.035 * r * r, z];
        };
        const vm = (j + 0.5) / 8;
        Hd.q(
          Pq(i / 9, j / 8),
          Pq((i + 1) / 9, j / 8),
          Pq((i + 1) / 9, (j + 1) / 8),
          Pq(i / 9, (j + 1) / 8),
          franja(vm, (i + 0.5) / 9),
        );
      }
    const g = Hd.geo(),
      G = new T.Group();
    caja.add(G);
    poner(g, 'g', G);
    {
      const H = [],
        cy = (z, x = 0) => YS(z) + 0.05 - 0.035 * (x / (W(z) * 0.88)) ** 2;
      if (mod === 0) {
        const y = cy(1.2);
        H.push(
          { c: c1, g: box(0.5, 0.1, 0.4, 0, y + 0.035, 1.16, 0.1) },
          { c: 0x0c0d0e, g: box(0.43, 0.06, 0.02, 0, y + 0.03, 1.365, 0.1) },
        );
      } else if (mod === 1) {
        H.push({ c: c1, g: box(0.62, 0.045, 0.62, 0, cy(1.25) + 0.01, 1.25, 0.02) });
        for (const e of [1, -1])
          for (let i = 0; i < 4; i++)
            H.push({
              c: 0x15171a,
              g: box(0.16, 0.012, 0.03, e * 0.5, cy(1.15 + i * 0.07, 0.5) + 0.012, 1.15 + i * 0.07),
            });
      } else if (mod === 2)
        for (let i = 0; i < 5; i++)
          H.push({ c: 0x15171a, g: box(0.86, 0.014, 0.035, 0, cy(1.06 + i * 0.075) + 0.01, 1.06 + i * 0.075) });
      else if (mod === 3) {
        for (const e of [1, -1])
          H.push({ c: 0x15171a, g: box(0.26, 0.014, 0.2, e * 0.36, cy(1.16, 0.36) + 0.012, 1.16, 0.06, e * 0.2) });
        H.push({ c: 0x15171a, g: box(0.3, 0.014, 0.14, 0, cy(1.36) + 0.01, 1.36, 0.08) });
      } else
        for (const e of [1, -1])
          for (let i = 0; i < 3; i++)
            H.push({
              c: 0x15171a,
              g: box(0.3, 0.014, 0.04, e * 0.34, cy(1.1 + i * 0.09, 0.34) + 0.011, 1.1 + i * 0.09),
            });
      poner(merge(H), 'g', G);
    }
    piezas.capo = { G, anc: new T.Vector3(0, 0.88, 1.4), hp: 0.5, hp0: 0.5, on: true };
  }
  if (ale === 1) {
    const L = [],
      q = (c, g) => L.push({ c, g });
    let y = 1.3,
      z = -1.7;
    if (mod === 0) {
      y = 1.33;
      z = -1.74;
      q(c2, bseg(1.42, 0.03, 0.3, 0, y, z));
      q(c1, bseg(1.42, 0.02, 0.07, 0, y + 0.03, z - 0.15));
      for (const e of [1, -1]) {
        q(c1, box(0.03, 0.2, 0.36, e * 0.71, y - 0.05, z));
        q(c1, box(0.05, 0.38, 0.2, e * 0.5, y - 0.19, z + 0.03, 0.18));
      }
    } else if (mod === 1) {
      y = 1.43;
      z = -1.4;
      q(c1, bseg(1.2, 0.035, 0.32, 0, y, z).rotateX(0));
      q(c2, bseg(1.2, 0.03, 0.05, 0, y + 0.03, z - 0.15));
      for (const e of [1, -1]) q(osc, box(0.05, 0.07, 0.18, e * 0.42, y - 0.045, z + 0.08));
    } else if (mod === 2) {
      y = 1.42;
      z = -1.8;
      q(c2, bseg(1.7, 0.035, 0.42, 0, y, z));
      q(c1, bseg(1.7, 0.03, 0.16, 0, y + 0.09, z - 0.2));
      q(c2, bseg(1.56, 0.03, 0.26, 0, 1.1, z + 0.02));
      for (const e of [1, -1]) {
        q(c1, box(0.035, 0.52, 0.5, e * 0.83, 1.24, z - 0.02));
        q(osc, box(0.04, 0.44, 0.2, e * 0.36, 1.18, z + 0.04, 0.12));
      }
    } else if (mod === 3) {
      y = 1.27;
      z = -1.76;
      q(c1, bseg(1.44, 0.03, 0.28, 0, y, z));
      q(c3, bseg(1.36, 0.025, 0.2, 0, y - 0.14, z + 0.04));
      for (const e of [1, -1]) {
        q(c1, box(0.035, 0.28, 0.34, e * 0.72, y - 0.06, z));
        q(osc, box(0.045, 0.3, 0.16, e * 0.46, y - 0.16, z + 0.05, 0.2));
      }
    } else {
      y = 1.36;
      z = -1.68;
      q(c1, bseg(1.02, 0.035, 0.42, 0, y, z));
      for (const e of [1, -1]) {
        q(c1, new T.BoxGeometry(0.36, 0.035, 0.4, 3, 2, 1).rotateZ(-e * 0.42).translate(e * 0.665, y - 0.07, z));
        q(c1, box(0.05, 0.36, 0.3, e * 0.3, y - 0.18, z + 0.12, 0.3));
      }
      q(c2, bseg(1.0, 0.02, 0.06, 0, y + 0.03, z - 0.2));
      q(c1, bseg(1.3, 0.03, 0.24, 0, 1.0, -1.86));
    }
    pieza('aleron', L, [0, y - 0.1, z], 0.34);
  }
  if (ale > 1) {
    const alto = !Mo.maleta && !Mo.cama,
      y = alto ? Cq[1] + 0.15 : 1.0 + (ale > 1 ? 0.32 : 0.18),
      z = alto ? Cq[2] - 0.25 : -1.76,
      w = ale === 2 ? 1.44 : 1.28,
      L = [{ c: c2, g: bseg(w, 0.03, ale === 2 ? 0.36 : 0.3, 0, y, z) }];
    for (const e of [1, -1]) {
      L.push({ c: c1, g: box(0.03, 0.19, ale === 2 ? 0.42 : 0.34, (e * w) / 2, y - 0.03, z) });
      L.push({
        c: osc,
        g: cyl([e * 0.36, y - 0.01, z], [e * 0.36, alto ? y - 0.17 : 0.93, z + (alto ? 0.16 : 0.05)], 0.02, 0.026, 6),
      });
    }
    if (ale === 3)
      L.push(
        { c: c3, g: bseg(1.2, 0.025, 0.2, 0, y + 0.14, z - 0.06) },
        { c: osc, g: box(0.03, 0.16, 0.1, 0.4, y + 0.07, z - 0.04) },
        { c: osc, g: box(0.03, 0.16, 0.1, -0.4, y + 0.07, z - 0.04) },
      );
    pieza('aleron', L, [0, y - 0.1, z], 0.34);
  }
  for (const e of [1, -1])
    pieza(
      e > 0 ? 'espI' : 'espD',
      [
        { c: c1, g: box(0.17, 0.12, 0.1, e * 0.9, 1.02, 0.62) },
        { k: 'c', c: osc, g: box(0.176, 0.126, 0.03, e * 0.9, 1.02, 0.576) },
        { k: 'm', c: 0x8fa6b2, g: box(0.14, 0.09, 0.01, e * 0.9, 1.02, 0.558) },
      ],
      [e * 0.85, 1, 0.6],
      0.12,
    );
  // luces, parrilla, escape, faldillas, toma de aire
  const S0 = [];
  const a2 = (k, c, g) => S0.push({ k, c, g });
  a2('c', 0x131517, box(1.56, 0.2, 0.03, 0, 0.76, -1.995));
  a2('c', cre, box(0.44, 0.12, 0.02, 0, 0.76, -2.015));
  a2('c', osc, box(1.2, 0.03, 0.03, 0, 0.95, -1.9));
  for (const e of [1, -1]) {
    a2('c', osc, cyl([e * 0.742, 0.94, 0.9], [e * 0.625, 1.385, 0.21], 0.02, 0.02, 4));
    a2(
      'c',
      osc,
      cyl([e * Cq[0], Cq[1] - 0.01, Cq[2] - 0.01], [e * (Dq[0] - 0.03), Dq[1] + 0.01, Dq[2] + 0.01], 0.02, 0.02, 4),
    );
  }
  a2('c', osc, cyl([-0.62, 1.39, 0.215], [0.62, 1.39, 0.215], 0.02, 0.02, 4));
  a2('c', 0x101214, box(1.5, 0.19, 0.03, 0, 0.63, 1.995));
  for (let i = 0; i < 3; i++) a2('m', 0x4c5256, box(0.76, 0.012, 0.02, 0, 0.585 + i * 0.035, 2.02));
  a2('m', 0x8d9296, new T.CylinderGeometry(0.05, 0.05, 0.2, 12).rotateX(PI / 2).translate(-0.5, 0.27, -2.06));
  a2('c', 0x0c0c0c, new T.CylinderGeometry(0.04, 0.04, 0.21, 12).rotateX(PI / 2).translate(-0.5, 0.27, -2.065));
  for (const e of [1, -1]) {
    a2('c', c2, box(0.26, 0.26, 0.02, e * 0.76, 0.2, -1.7, 0.12));
    a2('c', c2, box(0.24, 0.2, 0.02, e * 0.72, 0.2, 0.76, 0.12));
  }
  a2('c', c1, box(0.4, 0.09, 0.3, 0, 1.44, 0.0, 0.12));
  a2('c', 0x0c0c0c, box(0.34, 0.06, 0.02, 0, 1.45, 0.155));
  a2('m', 0x2a2a2a, cyl([0.35, 1.4, Cq[2] + 0.13], [0.42, 1.85, Cq[2] - 0.05], 0.006, 0.003, 4));
  if (Mo.cama) {
    for (const e of [1, -1])
      a2('m', 0x2c3033, cyl([e * 0.66, 0.6, Dq[2] - 0.1], [e * 0.6, 1.5, Dq[2] - 0.06], 0.028, 0.028, 8));
    a2('m', 0x2c3033, cyl([-0.6, 1.5, Dq[2] - 0.06], [0.6, 1.5, Dq[2] - 0.06], 0.028, 0.028, 8));
    a2('c', 0x17191b, new T.TorusGeometry(0.24, 0.085, 8, 18).rotateX(PI / 2 - 0.25).translate(0, 0.76, -1.42));
  }
  for (const e of [1, -1]) {
    const x = 0.85 + Mo.an;
    a2(
      'c',
      Mo.cuad && mod === 2 ? c1 : osc,
      box(0.05, mod === 2 ? 0.11 : 0.09, 1.62, e * (x + (mod === 2 ? 0.03 : 0)), 0.275, 0.02),
    );
    if (mod === 2)
      for (let i = 0; i < 4; i++) a2('c', 0x101214, box(0.02, 0.026, 0.3, e * (x + 0.006), 0.6 + i * 0.055, -0.62));
    if (mod === 3 || mod === 0) a2('c', 0x101214, box(0.02, 0.05, 0.17, e * (x + 0.004), 0.72, 0.8));
  }
  if (Mo.redondo)
    for (const e of [1, -1]) {
      a2('m', 0xc9ced1, new T.TorusGeometry(0.125, 0.018, 8, 20).translate(e * 0.55, 0.64, 2.0));
      a2('m', 0xc9ced1, cyl([e * 0.3, 0.5, 2.13], [e * 0.72, 0.5, 2.05], 0.02, 0.02, 6));
    }
  for (const k of ['g', 'm', 'c']) {
    const l = S0.filter((p) => p.k === k);
    if (l.length) poner(merge(l), k);
  }
  const faros = [],
    stop = [];
  if (!ghost)
    for (const e of [1, -1]) {
      const FG = () =>
          mod === 1
            ? merge(
                [-1, 1].map((q) => ({
                  c: 0xffffff,
                  g: new T.CylinderGeometry(0.083, 0.083, 0.05, 18)
                    .rotateX(PI / 2)
                    .translate(e * 0.57 + q * 0.1, 0.645, 2.005),
                })),
              )
            : mod === 4
              ? new T.CylinderGeometry(0.1, 0.1, 0.05, 20)
                  .rotateX(PI / 2)
                  .scale(1.75, 0.85, 1)
                  .translate(e * 0.57, 0.64, 2.003)
              : mod === 3
                ? new T.BoxGeometry(0.4, 0.13, 0.05, 3, 2, 1).rotateZ(e * 0.2).translate(e * 0.56, 0.65, 2.003)
                : mod === 2
                  ? new T.BoxGeometry(0.42, 0.17, 0.05, 3, 2, 1).translate(e * 0.56, 0.645, 2.003)
                  : new T.CylinderGeometry(0.095, 0.095, 0.05, 8)
                      .rotateZ(0)
                      .rotateX(PI / 2)
                      .scale(1.9, 0.95, 1)
                      .translate(e * 0.56, 0.645, 2.003),
        f = new T.Mesh(FG(), LUZ([1.05, 1, 0.86]));
      caja.add(f);
      f.geometry.userData.base = f.geometry.attributes.position.array.slice();
      defs.push(f);
      faros.push(f);
      const s = new T.Mesh(
        new T.BoxGeometry(0.26, 0.15, 0.04).translate(e * 0.63, 0.76, -2.01),
        LUZ([0.5, 0.02, 0.02]),
      );
      caja.add(s);
      stop.push(s);
      s.geometry.userData.base = s.geometry.attributes.position.array.slice();
      defs.push(s);
    }
  // batería de luces para la noche
  const pod = new T.Group();
  if (!ghost) {
    pod.add(
      new T.Mesh(
        merge([
          { c: osc, g: box(1.05, 0.05, 0.08, 0, 0.86, 2.0) },
          ...[-0.39, -0.13, 0.13, 0.39].map((x) => ({
            c: osc,
            g: new T.CylinderGeometry(0.115, 0.09, 0.12, 14).rotateX(PI / 2).translate(x, 0.96, 2.0),
          })),
        ]),
        BM.c,
      ),
    );
    for (const x of [-0.39, -0.13, 0.13, 0.39])
      pod.add(new T.Mesh(new T.CircleGeometry(0.1, 14).translate(x, 0.96, 2.065), LUZ([3, 2.8, 2.1])));
    caja.add(pod);
  }
  // ── interior: tablero con instrumentos, jaula, volante, palancas y brazos del piloto
  /* piloto y copiloto sentados: casco con visera, cuello, hombros y brazos */
  const tripulante = (x, cas, mano) => {
    const o = [],
      q = (c, g) => o.push({ c, g }),
      z = -0.4,
      y = 1.105;
    q(c2, new T.CylinderGeometry(0.185, 0.15, 0.42, 10).scale(1, 1, 0.64).rotateX(-0.12).translate(x, 0.75, z));
    q(
      0xf4efe2,
      new T.CylinderGeometry(0.188, 0.178, 0.06, 10)
        .scale(1, 1, 0.66)
        .rotateX(-0.12)
        .translate(x, 0.85, z - 0.01),
    );
    q(0x15171a, cyl([x, 0.92, z - 0.02], [x, 1.02, z + 0.01], 0.06, 0.06, 8));
    q(cas, bola(0.128, x, y, z + 0.015, 1, 1.04, 1.1, 16));
    q(0x101315, bola(0.115, x, y + 0.002, z + 0.055, 1, 0.5, 1, 12));
    q(cas, box(0.17, 0.05, 0.07, x, y - 0.085, z + 0.115));
    q(c2, bola(0.13, x, y + 0.004, z + 0.012, 0.2, 1.04, 1.1, 16));
    for (const e of [-1, 1]) q(0x15171a, box(0.045, 0.3, 0.012, x + e * 0.085, 0.8, z + 0.118, -0.12));
    mano.forEach(([mx, my, mz], i) => {
      const e = i ? 1 : -1,
        a = [x + e * 0.18, 0.92, z],
        d = [x + e * 0.25, 0.76, z + 0.26],
        m = [x + mx, my, mz];
      q(c2, bola(0.068, ...a, 1, 1, 1, 8));
      q(c2, cyl(a, d, 0.058, 0.05, 8));
      q(c2, bola(0.05, ...d, 1, 1, 1, 8));
      q(c2, cyl(d, m, 0.05, 0.04, 8));
      q(0x1b1d20, bola(0.045, ...m, 1, 1, 1, 8));
    });
    return o;
  };
  const In = new T.Group(),
    casco = new T.Group(),
    vol = new T.Group(),
    pal = new T.Group(),
    manos = [];
  let tab = null;
  if (!ghost) {
    caja.add(In);
    const P = [],
      p = (c, g) => P.push({ c, g }),
      neg = 0x15171a,
      gri = 0x24282c,
      met = 0x5d646a;
    p(neg, box(1.36, 0.05, 2.3, 0, 0.42, -0.3));
    p(neg, box(1.42, 0.07, 0.42, 0, 0.915, 0.74, 0.1));
    p(gri, box(1.42, 0.2, 0.1, 0, 0.82, 0.6, -0.18));
    p(neg, box(0.24, 0.3, 0.95, 0, 0.5, 0.12));
    p(gri, box(0.3, 0.34, 0.1, 0, 0.74, 0.5, -0.3));
    p(neg, box(0.35, 0.03, 0.2, 0.36, 0.958, 0.56, 0.1));
    for (const e of [-1, 1]) p(neg, box(0.022, 0.14, 0.12, 0.36 + e * 0.16, 0.89, 0.55));
    p(gri, box(0.31, 0.14, 0.02, 0.36, 0.872, 0.545, -0.3));
    for (let i = 0; i < 4; i++) {
      p(met, cyl([0.09 - i * 0.06, 0.8, 0.445], [0.09 - i * 0.06, 0.815, 0.425], 0.009, 0.009, 6));
      p([0xd8321f, 0xf2c21c, 0x58c46a, 0xdfe4e6][i], box(0.028, 0.012, 0.012, 0.09 - i * 0.06, 0.765, 0.455));
    }
    for (const x of [-0.3, -0.5, 0.6])
      p(0x0b0c0d, new T.CylinderGeometry(0.045, 0.045, 0.03, 14).rotateX(PI / 2 - 0.18).translate(x, 0.83, 0.545));
    p(0x0b0c0d, box(0.2, 0.09, 0.05, -0.38, 0.965, 0.6, -0.25));
    p(0x9df07a, box(0.13, 0.03, 0.006, -0.38, 0.972, 0.571, -0.25));
    for (const x of [0.36, -0.36]) {
      p(0x8f2a22, box(0.44, 0.5, 0.1, x, 0.86, -0.52, -0.18));
      p(0x8f2a22, box(0.44, 0.12, 0.46, x, 0.56, -0.28));
      p(0x8f2a22, box(0.24, 0.14, 0.08, x, 1.13, -0.6, -0.12));
    }
    for (const e of [1, -1]) {
      p(met, cyl([e * 0.6, 0.4, -0.7], [e * 0.57, 1.34, -0.66], 0.02, 0.02, 8));
      p(met, cyl([e * 0.57, 1.34, -0.66], [e * 0.6, 1.345, 0.2], 0.018, 0.018, 8));
      p(met, cyl([e * 0.6, 1.345, 0.2], [e * 0.735, 0.93, 0.84], 0.016, 0.016, 8));
      p(met, cyl([e * 0.7, 0.62, -0.6], [e * 0.72, 0.72, 0.6], 0.018, 0.018, 8));
    }
    p(met, cyl([-0.57, 1.34, -0.66], [0.57, 1.34, -0.66], 0.02, 0.02, 8));
    p(met, cyl([-0.58, 0.5, -0.68], [0.57, 1.3, -0.66], 0.018, 0.018, 8));
    // copiloto con libreta
    P.push(
      ...tripulante(-0.36, cre, [
        [-0.1, 0.84, -0.02],
        [0.1, 0.84, -0.02],
      ]),
    );
    In.add(new T.Mesh(merge(P), BM.c));
    casco.add(
      new T.Mesh(
        merge(
          tripulante(0.36, c1, [
            [-0.15, 0.93, 0.3],
            [0.15, 0.93, 0.3],
          ]),
        ),
        BM.c,
      ),
    );
    In.add(casco);
    // pantalla del tablero
    {
      const cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 104;
      const t = new T.CanvasTexture(cv);
      t.encoding = T.sRGBEncoding;
      const o = new T.Mesh(
        new T.PlaneGeometry(0.27, 0.11).rotateY(PI).rotateX(-0.3).translate(0.36, 0.872, 0.523),
        new T.MeshBasicMaterial({ map: t }),
      );
      In.add(o);
      tab = { g: cv.getContext('2d'), t, o };
    }
    // volante de competencia: aro fino, base recta y marca naranja arriba
    const V2 = [],
      R0 = 0.162;
    V2.push({ c: 0x131416, g: new T.TorusGeometry(R0, 0.0145, 10, 40, PI * 1.66).rotateZ(-PI * 0.33) });
    V2.push({
      c: 0x131416,
      g: cyl(
        [R0 * cos(-PI * 0.33), R0 * sin(-PI * 0.33), 0],
        [-R0 * cos(-PI * 0.33), R0 * sin(-PI * 0.33), 0],
        0.0145,
        0.0145,
        8,
      ),
    });
    V2.push({ c: 0xff7d1f, g: new T.TorusGeometry(R0, 0.0158, 10, 6, 0.2).rotateZ(PI / 2 - 0.1) });
    for (const a of [0.12, PI - 0.12, -PI / 2])
      V2.push({
        c: 0x4a5056,
        g: cyl(
          [cos(a) * 0.04, sin(a) * 0.04, 0.012],
          [cos(a) * (a === -PI / 2 ? 0.135 : 0.155), sin(a) * (a === -PI / 2 ? 0.135 : 0.155), 0],
          0.011,
          0.008,
          6,
        ),
      });
    V2.push(
      { c: 0x23272b, g: new T.CylinderGeometry(0.05, 0.05, 0.02, 20).rotateX(PI / 2) },
      { c: 0xf4efe2, g: new T.CylinderGeometry(0.021, 0.021, 0.024, 16).rotateX(PI / 2) },
    );
    for (const [x, k] of [
      [0.034, 0xd8321f],
      [-0.034, 0x58c46a],
    ])
      V2.push({ c: k, g: new T.CylinderGeometry(0.007, 0.007, 0.03, 10).rotateX(PI / 2).translate(x, 0.022, 0) });
    vol.add(new T.Mesh(merge(V2), BM.c));
    vol.position.set(0.36, 0.905, 0.33);
    vol.rotation.order = 'YXZ';
    vol.rotation.x = -0.36;
    In.add(vol);
    In.add(new T.Mesh(merge([{ c: gri, g: cyl([0.36, 0.9, 0.34], [0.36, 0.84, 0.6], 0.024, 0.03, 10) }]), BM.c));
    // palanca de cambios y freno de mano
    pal.add(
      new T.Mesh(
        merge([
          { c: 0x9aa1a6, g: cyl([0, 0, 0], [0, 0.2, 0], 0.009, 0.007, 8) },
          { c: 0x1a1c1f, g: bola(0.026, 0, 0.215, 0, 1, 1.15, 1) },
          { c: neg, g: cyl([0, -0.02, 0], [0, 0.05, 0], 0.05, 0.02, 10) },
        ]),
        BM.c,
      ),
    );
    pal.position.set(0.09, 0.66, 0.3);
    In.add(pal);
    In.add(
      new T.Mesh(
        merge([
          { c: 0x9aa1a6, g: cyl([-0.03, 0.62, 0.2], [-0.03, 0.9, 0.12], 0.009, 0.009, 8) },
          { c: 0xd8321f, g: cyl([-0.03, 0.86, 0.131], [-0.03, 0.98, 0.097], 0.016, 0.015, 10) },
        ]),
        BM.c,
      ),
    );
    // brazos: mano, antebrazo y puño del traje
    for (const e of [1, -1]) {
      const G = new T.Group(),
        gu = 0x1b1d20;
      G.add(
        new T.Mesh(
          merge([
            { c: gu, g: bola(0.036, 0, 0, -0.004, 1, 1.25, 0.9) },
            ...[-0.024, -0.008, 0.008, 0.024].map((y) => ({
              c: 0x26292d,
              g: bola(0.0125, -e * 0.012, y, 0.02, 1.5, 0.95, 1.1, 8),
            })),
            { c: gu, g: bola(0.014, -e * 0.03, 0.026, -0.008, 1.5, 0.9, 1, 8) },
            { c: 0xff7d1f, g: box(0.03, 0.012, 0.004, e * 0.004, 0.0, -0.037) },
          ]),
          BM.c,
        ),
      );
      const br = new T.Mesh(
        merge([
          { c: gu, g: cyl([0, 0, 0], [0, 0.1, 0], 0.029, 0.036, 10) },
          { c: c2, g: cyl([0, 0.08, 0], [0, 0.55, 0], 0.042, 0.058, 10) },
          { c: 0xf4efe2, g: cyl([0, 0.1, 0], [0, 0.115, 0], 0.0445, 0.0455, 10) },
        ]),
        BM.c,
      );
      In.add(G, br);
      manos.push({ G, br, e });
    }
  }
  // ── ruedas
  const rus = RU.map((r, i) => {
    const G = new T.Group(),
      Gi = new T.Group();
    [ruedaG[0], rin(rn, rc)].forEach((g, k) => {
      const o = new T.Mesh(g, ghost ? GM : k ? BM.m : BM.c);
      o.castShadow = !ghost;
      o.frustumCulled = false;
      Gi.add(o);
    });
    G.add(Gi);
    G.rotation.order = 'YXZ';
    caja.add(G);
    return { G, Gi };
  });
  // números y patrocinadores
  const mats = [];
  let banda = null;
  if (!ghost) {
    const pl = (w, h, x, y, z, ry, rx, mt) => {
        const g = new T.PlaneGeometry(w, h, 4, 2);
        g.rotateX(rx);
        g.rotateY(ry);
        g.translate(x, y, z);
        const o = new T.Mesh(g, mt);
        o.receiveShadow = true;
        caja.add(o);
        g.userData.base = g.attributes.position.array.slice();
        defs.push(o);
      },
      M1 = new T.MeshStandardMaterial({
        map: numT(n, '#f4efe2', '#15110d'),
        transparent: true,
        roughness: 0.4,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
    mats.push(M1);
    for (const e of [1, -1]) {
      pl(0.62, 0.46, e * (0.85 + Mo.an), 0.655, -0.08, (e * PI) / 2, 0, M1);
      pl(0.98, 0.138, e * (0.848 + Mo.an), 0.4, -0.05, (e * PI) / 2, 0, CART[cart % 4]);
    }
    pl(0.62, 0.46, 0, max(Bq[1], Cq[1]) + 0.012, (Bq[2] + Cq[2]) / 2, PI, -PI / 2, M1);
    const calco = (w, h, x, y, z, ry, rx, t, G = caja) => {
      const g = new T.PlaneGeometry(w, h, 4, 4);
      g.rotateX(rx);
      g.rotateY(ry);
      g.translate(x, y, z);
      const m =
        mats.find((q) => q.map === t) ||
        new T.MeshStandardMaterial({
          map: t,
          transparent: true,
          roughness: 0.4,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        });
      if (!mats.includes(m)) mats.push(m);
      const o = new T.Mesh(g, m);
      G.add(o);
      g.userData.base = g.attributes.position.array.slice();
      defs.push(o);
      return g;
    };
    if (emb) {
      const eT = embT(emb),
        g = calco(0.74, 0.74, 0, 0, 1.38, PI, -PI / 2, eT, piezas.capo.G),
        A = g.attributes.position;
      for (let i = 0; i < A.count; i++) {
        const z = A.getZ(i),
          r = abs(A.getX(i)) / (W(z) * 0.88);
        A.setY(i, YS(z) + 0.058 - 0.035 * r * r);
      }
      g.userData.base = A.array.slice();
      for (const e of [1, -1]) if (!Mo.cama) calco(0.3, 0.3, e * (W(-1.72) + 0.008), 0.76, -1.76, (e * PI) / 2, 0, eT);
    }
    if (nom) {
      const g = new T.PlaneGeometry(1.12, 0.105, 6, 1);
      g.rotateX(-0.98);
      g.translate(0, 1.345, 0.31);
      const t = tex(512, 48, (q, w, h) => {
          q.fillStyle = '#0d1214';
          q.fillRect(0, 0, w, h);
          q.fillStyle = '#fff3da';
          q.font = 'italic 900 38px Kanit,Arial';
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          q.fillText(nom, w / 2, h / 2 + 3, w * 0.92);
        }),
        m = new T.MeshStandardMaterial({ map: t, roughness: 0.5 });
      mats.push(m);
      const o = new T.Mesh(g, m);
      caja.add(o);
      g.userData.base = g.attributes.position.array.slice();
      defs.push(o);
      banda = o;
    }
  }
  if (Mo.ex) {
    const v = new Set();
    caja.traverse((o) => {
      if (!o.isMesh || v.has(o.geometry)) return;
      let p = o.parent,
        r = false;
      while (p) {
        if (rus.some((q) => q.G === p) || p === In) r = true;
        p = p.parent;
      }
      if (r) return;
      v.add(o.geometry);
      for (const A of [o.geometry.attributes.position.array, o.geometry.userData.base])
        if (A) for (let i = 2; i < A.length; i += 3) A[i] += Math.sign(A[i]) * Mo.ex * ss(1.62, 2.02, abs(A[i]));
      o.geometry.attributes.position.needsUpdate = true;
      o.geometry.computeBoundingSphere();
    });
  }
  return {
    banda,
    Mo,
    root,
    caja,
    defs,
    piezas,
    faros,
    stop,
    pod,
    In,
    casco,
    vol,
    pal,
    manos,
    tab,
    cuerpo,
    rus,
    vid,
    mats,
    dan: 0,
    ghost,
  };
}
