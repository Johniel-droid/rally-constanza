import * as T from 'three';
import { clamp, hypot, lerp, max, min, ss } from '../nucleo/mate.js';
import { col } from '../render/escena.js';
import { elip, smin, tallar } from './piel.js';

/* ═════════ LA MANO ═════════
   Un guante de una sola piel con dieciséis huesos: la palma, tres por dedo y tres el pulgar. Se talla abierta y de ahí
   se dobla a lo que haga falta: agarrar el aro, tirar de la paleta, empujar la bocina o bajar la palanca del agua.
   Se talla la derecha: la muñeca en el origen, los dedos hacia +y, la palma mirando a +z y el pulgar hacia +x. */
const D = (x, y, z, ang, l, r) => {
  // cada dedo sale un poco abierto, para que al tallarlos no se peguen
  const p = [[x, y, z]];
  for (const q of l) {
    const a = p[p.length - 1];
    p.push([a[0] + Math.sin(ang) * q, a[1] + Math.cos(ang) * q, a[2]]);
  }
  return { p, r };
};
const DEDOS = [
  D(0.034, 0.092, 0.002, 0.13, [0.04, 0.026, 0.02], [0.0114, 0.0104, 0.0098, 0.0088]),
  D(0.0115, 0.097, 0, 0.03, [0.045, 0.029, 0.021], [0.0116, 0.0106, 0.01, 0.009]),
  D(-0.011, 0.092, 0.001, -0.07, [0.041, 0.027, 0.02], [0.0112, 0.0103, 0.0097, 0.0087]),
  D(-0.0325, 0.082, 0.004, -0.17, [0.032, 0.021, 0.018], [0.0104, 0.0095, 0.0089, 0.008]),
  {
    p: [
      [0.021, 0.026, 0.01],
      [0.049, 0.053, 0.019],
      [0.067, 0.08, 0.023],
      [0.077, 0.104, 0.025],
    ],
    r: [0.0155, 0.0135, 0.0118, 0.0102],
  },
];
/* huesos: [padre, articulación]; el 0 es la palma */
const HUESO = [[-1, [0, 0, 0]]];
DEDOS.forEach((d, i) => [0, 1, 2].forEach((k) => HUESO.push([k ? i * 3 + k : 0, d.p[k]])));
const cono = (x, y, z, a, b, ra, rb) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    t = clamp(((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - a[2]) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2), 0, 1);
  return hypot(x - a[0] - u[0] * t, y - a[1] - u[1] * t, z - a[2] - u[2] * t) - lerp(ra, rb, t);
};
const guante = (x, y, z) => {
  // palma: dos volúmenes aplastados, con la almohadilla del pulgar y la del canto
  let d = elip(x, y, z, 0.002, 0.06, 0, 0.043, 0.049, 0.0155);
  d = smin(d, elip(x, y, z, 0.002, 0.03, 0.001, 0.034, 0.04, 0.0165), 0.02);
  d = smin(d, elip(x, y, z, 0.021, 0.038, 0.01, 0.016, 0.028, 0.013), 0.014);
  d = smin(d, elip(x, y, z, -0.027, 0.036, 0.007, 0.012, 0.028, 0.011), 0.014);
  d = smin(d, cono(x, y, z, [0, -0.03, 0], [0, 0.015, 0], 0.027, 0.026), 0.016);
  let f = 9;
  DEDOS.forEach((q, i) => {
    let e = 9;
    for (let k = 0; k < 3; k++) e = min(e, cono(x, y, z, q.p[k], q.p[k + 1], q.r[k], q.r[k + 1]));
    // pliegue de la tela en cada coyuntura
    for (let k = 1; k < 3; k++)
      e += 0.0009 * Math.exp(-((hypot(x - q.p[k][0], y - q.p[k][1], z - q.p[k][2] - 0.008) / 0.006) ** 2));
    d = smin(d, e, i === 4 ? 0.014 : 0.008);
    f = min(f, e);
  });
  // por el dorso: nudillera acolchada y una almohadilla en cada dedo
  if (z < 0.004) {
    d -= 0.0032 * ss(0.006, 0, Math.abs(y - 0.088 + x * x * 7) - 0.006) * ss(0.043, 0.036, Math.abs(x));
    for (let i = 0; i < 4; i++) {
      const [a, b] = DEDOS[i].p;
      d -= 0.0017 * ss(0.006, 0.002, hypot(x - (a[0] + b[0]) / 2, (y - (a[1] + b[1]) / 2) * 0.5));
    }
  }
  return d;
};
/* cuánto manda cada hueso: el más cercano y, cerca de la coyuntura, el de al lado */
const pesos = (x, y, z) => {
  let m = [0, 0, 9];
  DEDOS.forEach((q, i) => {
    for (let k = 0; k < 3; k++) {
      const d = cono(x, y, z, q.p[k], q.p[k + 1], q.r[k], q.r[k + 1]);
      if (d < m[2]) m = [i, k, d];
    }
  });
  const palma = min(
      elip(x, y, z, 0.002, 0.06, 0, 0.043, 0.049, 0.0155),
      elip(x, y, z, 0.002, 0.03, 0, 0.034, 0.045, 0.017),
    ),
    [i, k] = m,
    q = DEDOS[i],
    a = q.p[k],
    b = q.p[k + 1],
    l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    t = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) / l, // m desde la coyuntura
    yo = 1 + i * 3 + k;
  if (k === 0) {
    const w = ss(-0.011, 0.012, t) * (palma < -0.004 && t < 0.004 ? 0.4 : 1);
    if (t < 0.02) return [yo, 0, w];
  }
  if (t < 0.008 && k) return [yo, yo - 1, ss(-0.008, 0.008, t)];
  if (k < 2 && l - t < 0.008) return [yo, yo + 1, 1 - ss(-0.008, 0.008, t - l)];
  return [yo, yo, 1];
};
/* lo que dura cada gesto en la cabina, en segundos */
export const DURA = { paleta: 0.24, palanca: 0.42, agua: 0.66 };
/* dibujo del dorso: una flecha clara hacia los nudillos, con filo de color */
const dorso = (x, y, c) => {
  if (c > -0.25) return 0;
  const v = y - 0.066 + Math.abs(x) * 0.75;
  return Math.abs(x) < 0.033 && y > 0.022 ? (v > -0.012 && v < 0.004 ? 3 : v > -0.019 && v < -0.012 ? 2 : 0) : 0;
};
const HECHAS = new Map();
/* e: -1 la derecha, 1 la izquierda */
const pielMano = (e, cel) => {
  const k = e + '|' + cel;
  if (HECHAS.has(k)) return HECHAS.get(k);
  const s = -e,
    { P, N, I } = tallar((x, y, z) => guante(x * s, y, z), cel, [0, -0.032, -0.03, 0.2, 0.25, 0.085], false),
    n = I.length,
    pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    que = new Float32Array(n * 2),
    si = new Uint16Array(n * 4),
    sw = new Float32Array(n * 4),
    V = [];
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z, a, b, c] = [P[i] * s, P[i + 1], P[i + 2], N[i] * s, N[i + 1], N[i + 2]];
    let o = 0;
    for (const h of [0.004, 0.011]) o += max(0, h - guante(x + a * h, y + b * h, z + c * h)) / h;
    // 0 tela, 1 cuero de la palma, 2 acolchado, 3 claro
    const nud = Math.abs(y - 0.088 + x * x * 7) < 0.0085 && Math.abs(x) < 0.041 && c < -0.3;
    let alm = 0;
    for (let q = 0; q < 4; q++) {
      const [u, v] = DEDOS[q].p;
      if (c < -0.35 && hypot(x - (u[0] + v[0]) / 2, (y - (u[1] + v[1]) / 2) * 0.5) < 0.0062) alm = 1;
    }
    V.push([
      pesos(x, y, z),
      clamp(1.05 - o * 0.42, 0.35, 1),
      nud || alm ? 2 : c > 0.35 || y < 0.004 ? 1 : dorso(x, y, c),
    ]);
  }
  for (let i = 0; i < n; i++) {
    const j = I[i],
      [[a, b, w], o, q] = V[j];
    pos.set(P.slice(j * 3, j * 3 + 3), i * 3);
    nor.set(N.slice(j * 3, j * 3 + 3), i * 3);
    que.set([o, q], i * 2);
    si.set([a, b, 0, 0], i * 4);
    sw.set([w, 1 - w, 0, 0], i * 4);
  }
  const r = { pos, nor, que, si, sw };
  HECHAS.set(k, r);
  return r;
};
/* ── poses ── por dedo [nudillo, medio, punta, hacia el lado]; el pulgar [x, y, z, medio, punta] */
const R = (a, b, c) => [1, 2, 3, 4].map((i) => [a, b, c, [0.1, 0.02, -0.05, -0.13][i - 1]]);
export const POSES = {
  aro: { d: [...R(1.12, 1.32, 0.75), [0.5, -0.35, 0.5, 0.55, 0.6]] },
  puno: { d: [...R(1.35, 1.6, 0.95), [0.75, -0.55, 0.62, 0.75, 0.7]] },
  // índice y medio estirados por detrás del aro, sobre la paleta
  paleta: {
    d: [
      [0.5, 0.45, 0.2, 0.06],
      [0.58, 0.5, 0.22, 0],
      [1.12, 1.32, 0.75, -0.05],
      [1.12, 1.32, 0.75, -0.13],
      [0.5, -0.35, 0.5, 0.55, 0.6],
    ],
  },
  tira: {
    d: [
      [1.02, 0.95, 0.35, 0.06],
      [1.08, 1.0, 0.35, 0],
      [1.16, 1.34, 0.75, -0.05],
      [1.16, 1.34, 0.75, -0.13],
      [0.55, -0.35, 0.5, 0.6, 0.65],
    ],
  },
  plana: {
    d: [
      [0.16, 0.2, 0.12, 0.03],
      [0.12, 0.18, 0.1, 0],
      [0.16, 0.2, 0.12, -0.02],
      [0.22, 0.24, 0.14, -0.05],
      [0.1, 0.1, 0.1, 0.12, 0.1],
    ],
  },
  pulgar: { d: [...R(1.4, 1.65, 0.95), [-0.1, 0, -0.35, 0, 0]] },
  // dos dedos sobre la palanquita y los demás recogidos
  pinza: {
    d: [
      [0.42, 0.35, 0.2, 0.06],
      [0.5, 0.4, 0.22, 0],
      [1.1, 1.35, 0.8, -0.05],
      [1.2, 1.4, 0.8, -0.1],
      [0.55, -0.2, 0.35, 0.35, 0.3],
    ],
  },
  floja: {
    d: [
      [0.35, 0.5, 0.3, 0.05],
      [0.42, 0.55, 0.32, 0],
      [0.48, 0.6, 0.35, -0.03],
      [0.55, 0.62, 0.35, -0.08],
      [0.3, -0.1, 0.2, 0.25, 0.2],
    ],
  },
};
const _q = new T.Quaternion();
const _e = new T.Euler();
/* dobla los dedos hacia una pose, un pedazo `k` del camino */
export const posar = (M, pose, k = 1) => {
  const { d } = POSES[pose];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      const b = M.h[1 + i * 3 + j];
      if (i < 4) _e.set(d[i][j], 0, j ? 0 : d[i][3] * -M.e);
      else if (!j) _e.set(d[4][0], d[4][1] * -M.e, d[4][2] * -M.e);
      else _e.set(d[4][2 + j] * 0.45, 0, d[4][2 + j] * -M.e);
      _q.setFromEuler(_e);
      k >= 1 ? b.quaternion.copy(_q) : b.quaternion.slerp(_q, k);
    }
};
/* una mano armada. `G` va donde se agarra, como antes: el aro pasa de arriba abajo por su origen.
   `mat` es el material (con huesos) y `pinta` prepara cada color */
export const armarMano = (q, e, mat, { cel = 0.0042, pinta = (c) => c } = {}) => {
  const p = pielMano(e, cel),
    g = new T.BufferGeometry(),
    n = p.pos.length / 3,
    c = new Float32Array(n * 3),
    tela = col(pinta(q.gu)),
    C = [tela, tela.clone().lerp(col(0x0c0d0e), 0.62), tela.clone().lerp(col(pinta(q.t2)), 0.9), col(pinta(0xe9e6df))];
  for (let i = 0; i < n; i++) {
    const k = C[p.que[i * 2 + 1]],
      o = p.que[i * 2];
    c.set([k.r * o, k.g * o, k.b * o], i * 3);
  }
  for (const [k, a, m] of [
    ['position', p.pos, 3],
    ['normal', p.nor, 3],
    ['color', c, 3],
    ['skinIndex', p.si, 4],
    ['skinWeight', p.sw, 4],
  ])
    g.setAttribute(k, new T.BufferAttribute(a, m));
  const s = -e,
    h = HUESO.map(([pa, j]) => {
      const b = new T.Bone(),
        o = pa < 0 ? [0, 0, 0] : HUESO[pa][1];
      b.position.set((j[0] - o[0]) * s, j[1] - o[1], j[2] - o[2]);
      return b;
    }),
    o = new T.SkinnedMesh(g, mat);
  HUESO.forEach(([pa], i) => pa >= 0 && h[pa].add(h[i]));
  o.add(h[0]);
  o.frustumCulled = false;
  o.bind(
    new T.Skeleton(
      h,
      HUESO.map(([, j]) => new T.Matrix4().makeTranslation(-j[0] * s, -j[1], -j[2])),
    ),
    new T.Matrix4(),
  );
  const M = { G: new T.Group(), o, h, e, mu: new T.Vector3() };
  M.G.add(o);
  agarrar(M);
  posar(M, 'aro');
  return M;
};
/* cómo se pone la mano respecto a lo que toca: agarrando el aro, o con la palma de frente */
const _m = new T.Matrix4();
const _x = new T.Vector3();
const _y = new T.Vector3();
const _z = new T.Vector3();
const AGARRE = [0, 0.082, 0.0295];
const base = (M, x, y, z) => {
  _q.setFromRotationMatrix(_m.makeBasis(_x.set(...x), _y.set(...y), _z.set(...z)));
  return _q;
};
const _p = new T.Vector3();
/* `k`: 0 agarra, 1 empuja de frente */
const _q1 = new T.Quaternion();
const _v = new T.Quaternion();
export const agarrar = (M, k = 0) => {
  const e = M.e;
  // dedos hacia adelante, palma hacia el centro del volante, pulgar arriba; girada un poco, como se agarra de verdad
  _q1.copy(base(M, [0, -e, 0], [0, 0, 1], [-e, 0, 0]));
  _q1.premultiply(_v.setFromAxisAngle(_y.set(0, 1, 0), e * 0.5));
  // empujando: la palma mira hacia adelante y los dedos quedan inclinados hacia adentro
  if (k > 0) {
    base(M, [-1, 0, 0], [0, 1, 0], [0, 0, 1]);
    _v.setFromAxisAngle(_y.set(0, 0, 1), e * 0.75);
    _q1.slerp(_v.multiply(_q), k);
  }
  M.o.quaternion.copy(_q1);
  _p.set(AGARRE[0], lerp(AGARRE[1], 0.055, k), lerp(AGARRE[2], 0.018, k)).applyQuaternion(_q1);
  M.o.position.copy(_p).negate();
  M.mu.copy(M.o.position);
};
