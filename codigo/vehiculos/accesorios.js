import * as T from 'three';
import { AERO } from '../datos/aero.js';
import { PI, abs, lerp, max, min, ss } from '../nucleo/mate.js';
import { box, cyl } from '../render/geometria.js';
import { ZR, parche } from './carroceria.js';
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
/* luces de freno: cuadrilátero x, y */
export const luzFreno = (S, mod, e) => {
  const p = AERO[mod].freno.map(([x, y]) => [x * e, y]);
  return parche(S, e > 0 ? p : [p[1], p[0], p[3], p[2]], 1, -0.004);
};
/* focos y tira de luz diurna */
export const luzFoco = (S, mod, e) => {
  const A = AERO[mod],
    l = A.focos.map(([x, y, r]) => {
      const n = (S.cara(x - 0.02, y, 0) - S.cara(x + 0.02, y, 0)) / 0.04;
      return new T.CircleGeometry(r * 0.5, 14).rotateY(e * Math.atan(n)).translate(x * e, y, S.cara(x, y, 0) - 0.008);
    });
  if (A.firma) {
    const p = A.firma.map(([x, y]) => [min(x, 0.73) * e, y]);
    l.push(parche(S, e > 0 ? p : [p[1], p[0], p[3], p[2]], 0, -0.008, 8));
  }
  return l;
};
const color = (c, k) => (k ? c['c' + k] : OSC);

/* alerón de serie: planos, tapas y pies según datos/aero.js */
const aleronS = (c, A) => {
  const { y, z, w, planos, tapa, pies, pie, flecha = 0, comba = 0 } = A.ala,
    L = planos.map(([dy, dz, cu, inc, col, an]) => ({
      c: color(c, col),
      g: ala(w * an, cu, cu > 0.2 ? 0.034 : 0.022, 0, y + dy, z + dz, inc, { flecha, comba }),
    })),
    en = (P) => P.map(([a, b]) => [z + a, y + b]);
  for (const e of [1, -1]) {
    L.push({ c: c.c2, g: placa(en(tapa), (e * w) / 2, 0.022) });
    // remate negro al borde de la tapa
    L.push({ c: OSC, g: box(0.03, 0.012, 0.3, (e * w) / 2, y + tapa[1][1] + 0.004, z + 0.02) });
  }
  for (const x of pies) for (const e of x ? [1, -1] : [1]) L.push({ c: OSC, g: placa(en(pie), x * e, 0.022) });
  if (A.visera) {
    const [an, cu, yv, zv] = A.visera;
    L.push({ c: c.c1, g: ala(an, cu, 0.05, 0, yv, zv, 0.03, { comba: 0.02 }) });
  }
  return L;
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
export const aleron = (S, mod, ale, c) => (ale === 1 ? aleronS(c, AERO[mod]) : aleronG(S, ale, c));

/* remate negro del guardabarros: redondo por dentro, donde gira la rueda, y por fuera cuadrado si el arco es de caja */
const remate = (S, e, zw) => {
  const M = Malla(),
    A = S.E.ala,
    p = lerp(2, 6, A.caja || 0),
    n = 22,
    R = [],
    X = (z, y, f) => e * (S.w(z) - S.entra({ x: S.w(z), z, nx: 1, nz: 0 }, y) + f);
  for (let i = 0; i <= n; i++) {
    const a = lerp(-0.12, PI + 0.12, i / n),
      c = Math.cos(a),
      s = Math.sin(a),
      k = (abs(c) ** p + abs(s) ** p) ** (-1 / p),
      r = [A.R + 0.002, lerp(A.R + 0.03, (A.R + 0.006) * k + 0.014, A.caja || 0)],
      q = (d, f) => {
        const z = zw + c * d,
          y = min(S.YR + s * d, S.ys(z) - S.E.rT);
        return M.p(X(z, y, f), y, z);
      };
    R.push([
      q(r[0], 0.014),
      q(lerp(r[0], r[1], 0.34), 0.019),
      q(lerp(r[0], r[1], 0.67), 0.02),
      q(r[1], 0.018),
      q(r[1] + 0.008, -0.006),
    ]);
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++)
      e > 0
        ? M.q(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j], LISO)
        : M.q(R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], R[i][j], LISO);
  return M.geo(0.5);
};

/* todo lo demás, repartido por la pieza a la que va pegado */
export const accesorios = (S, mod, c) => {
  const { E } = S,
    A = AERO[mod],
    fr = [],
    tr = [],
    cap = [],
    cue = [],
    esp = { 1: [], '-1': [] };
  const zF = (x, y) => S.cara(x, y, 0),
    zT = (x, y) => S.cara(x, y, 1);
  // ── frente: labio con sus tirantes, aletas y gancho de remolque
  const L0 = S.yb(E.zF),
    [sale, X] = A.labio;
  fr.push({ k: 'c', c: OSC, g: labio(S, L0 - 0.022, sale, 0.024, X) });
  if (sale > 0.07)
    for (const e of [1, -1]) {
      const z = zF(0.42, 0.4);
      fr.push({
        k: 'm',
        c: 0x8b9297,
        g: cyl([e * 0.42, 0.4, z - 0.02], [e * 0.44, L0, z + sale * 0.8], 0.005, 0.005, 5),
      });
    }
  fr.push({
    k: 'g',
    c: 0xd8321f,
    g: new T.TorusGeometry(0.034, 0.009, 6, 14).translate(-0.5, L0 + 0.085, zF(0.5, L0 + 0.09) + 0.02),
  });
  for (const e of [1, -1])
    for (const [x, y, lar, an, inc, giro, col] of A.aletas) {
      const z = zF(0.72, y) - 0.06;
      fr.push({ k: 'g', c: color(c, col), g: box(an, 0.013, lar, e * x, y, z, inc, e * giro, -e * 0.12) });
      // canto hacia arriba, al final de la aleta
      fr.push({
        k: 'g',
        c: color(c, col),
        g: box(0.012, 0.06, lar * 0.9, e * (x + an * 0.46), y + 0.018, z - 0.03, inc, e * giro, 0),
      });
    }
  // ── cola: escape y difusor
  const yB = S.yb(E.zR),
    yE = yB + (A.difusor.sale > 0.04 ? -0.03 : -0.015),
    bocas = A.boca.map((x) => [x, yE, zT(abs(x), yB + 0.06) - 0.01]);
  for (const b of bocas) {
    tr.push({
      k: 'm',
      c: 0x9aa0a4,
      g: new T.CylinderGeometry(0.046, 0.046, 0.2, 18, 1, true).rotateX(PI / 2).translate(...b),
    });
    tr.push({ k: 'c', c: 0x080808, g: disco(0.043, 0.01, b[0], b[1], b[2] - 0.06) });
  }
  {
    const { n, sale: d } = A.difusor,
      z1 = E.zR - d + 0.03,
      z0 = -1.6,
      an = 0.56;
    // la rampa por donde sale el aire
    const la = Math.hypot(z0 - z1, yB - 0.03 - 0.19);
    tr.push({
      k: 'c',
      c: NEG,
      g: box(an * 2, 0.012, la, 0, (yB - 0.03 + 0.19) / 2, (z0 + z1) / 2, Math.atan2(yB - 0.03 - 0.19, z0 - z1)),
    });
    for (let i = 0; i < n; i++) {
      const x = lerp(-an, an, n > 1 ? i / (n - 1) : 0.5);
      if (A.boca.some((b) => abs(b - x) < 0.055)) continue;
      tr.push({
        k: 'c',
        c: OSC,
        g: placa(
          [
            [z0, 0.2],
            [z1, yB - 0.02],
            [z1 - 0.02, yB - 0.1],
            [z1 + 0.05, max(0.15, yB - 0.24)],
            [z0, 0.14],
          ],
          x,
          0.012,
          0.002,
        ),
      });
    }
  }
  // ── tomas del capó y del techo, aleta y antena
  const yh = (x, z) => S.h(x, z) + 0.003,
    mete = (l, [a, b], col) => l.push({ k: 'g', c: col, g: a }, { k: 'c', c: 0x08090a, g: b });
  if (A.capo) mete(cap, toma(yh, ...A.capo), c.c1);
  const yt = (x, z) => S.yr(z) + 0.022 * (1 - (x / 0.55) ** 2);
  mete(cue, toma(yt, ...A.techo), c.c1);
  if (A.aletin) {
    const zc = S.C.zC + 0.32,
      y = S.yr(zc) + 0.01;
    cue.push({
      k: 'g',
      c: c.c2,
      g: placa(
        [
          [zc + 0.14, y],
          [zc - 0.06, y + 0.1],
          [zc - 0.24, y + 0.1],
          [zc - 0.2, y - 0.03],
        ],
        0,
        0.014,
        0.003,
      ),
    });
  }
  cue.push({ k: 'm', c: 0x202224, g: cyl([0.3, S.yr(-0.45), -0.45], [0.36, 1.86, -0.66], 0.006, 0.0025, 5) });
  // ── faldones, guardabarros de goma y remates
  for (const e of [1, -1]) {
    const x = S.w(0) - 0.03,
      [gr, fu] = A.faldon;
    cue.push({ k: gr > 0.08 ? 'g' : 'c', c: OSC, g: bulto(gr, 0.05, 0.74, e * (x + fu), 0.262, 0.02, 0.3, 10) });
    if (gr > 0.08) cue.push({ k: 'g', c: c.c2, g: box(0.012, 0.07, 1.2, e * (x + fu + gr * 0.86), 0.3, 0.02) });
    if (A.aro) for (const zw of ZR) cue.push({ k: 'c', c: OSC, g: remate(S, e, zw) });
    cue.push({ k: 'c', c: c.c2, g: box(0.27, 0.22, 0.014, e * 0.78, 0.225, -1.69, 0.14) });
    cue.push({ k: 'c', c: c.c2, g: box(0.24, 0.19, 0.014, e * 0.74, 0.19, 0.805, 0.14) });
    // espejos: carcasa redondeada, brazo y luna
    const xe = S.wb(0.6) + 0.13,
      l = esp[e];
    l.push(
      { k: 'g', c: c.c1, g: bulto(0.098, 0.062, 0.062, e * xe, 1.03, 0.6, 0.6, 12) },
      { k: 'c', c: NEG, g: cyl([e * (S.wb(0.6) - 0.01), 0.985, 0.62], [e * (xe - 0.03), 1.0, 0.61], 0.017, 0.014, 6) },
      { k: 'm', c: 0x9fb4bf, g: bulto(0.086, 0.05, 0.004, e * xe, 1.03, 0.5365, 0.6, 12) },
    );
  }
  const b0 = bocas[0];
  return { fr, tr, cap, cue, esp, yp: S.h(0, S.zf), escape: [b0[0], b0[1], b0[2] - 0.12] };
};
