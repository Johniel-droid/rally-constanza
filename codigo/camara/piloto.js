import { soltar } from '../render/recursos.js';
import * as T from 'three';
import { EY } from '../fisica/base.js';
import { sv } from '../nucleo/guardado.js';
import { abs, cos, hypot, max, sin } from '../nucleo/mate.js';
import { S } from '../render/escena.js';
import { bola, box, cyl, merge } from '../render/geometria.js';
import { BM } from '../vehiculos/pintura.js';

export const _ql = new T.Quaternion();
/* ═════════ EL PILOTO: un muñeco articulado ═════════
   Se sube al techo a celebrar en la meta. */
const HU = [
  [0, 0.92, 0],
  [0, 1.34, 0],
  [0, 1.66, 0.02],
  [0.38, 1.16, 0.05],
  [-0.38, 1.16, 0.05],
  [0.36, 0.92, 0.16],
  [-0.36, 0.92, 0.16],
  [0.11, 0.49, 0.03],
  [-0.11, 0.49, 0.03],
  [0.12, 0.07, 0],
  [-0.12, 0.07, 0],
  [0.2, 1.4, 0],
  [-0.2, 1.4, 0],
  [0.1, 0.9, 0],
  [-0.1, 0.9, 0],
];
const HP = [
  [0, 1],
  [1, 2],
  [11, 12],
  [1, 11],
  [1, 12],
  [2, 11],
  [2, 12],
  [13, 14],
  [0, 13],
  [0, 14],
  [11, 13],
  [12, 14],
  [11, 14],
  [12, 13],
  [11, 3],
  [3, 5],
  [12, 4],
  [4, 6],
  [13, 7],
  [7, 9],
  [14, 8],
  [8, 10],
].map(([a, b2]) => [a, b2, hypot(HU[a][0] - HU[b2][0], HU[a][1] - HU[b2][1], HU[a][2] - HU[b2][2])]);
export let pil = null;
export const armarPiloto = () => {
  if (pil) {
    soltar(pil.G);
  }
  const G = new T.Group(),
    c1 = sv.c1,
    c2 = sv.c2,
    seg = (P) => {
      const o = new T.Mesh(merge(P), BM.c);
      o.castShadow = true;
      o.frustumCulled = false;
      G.add(o);
      return o;
    },
    tu = (r0, r1, k, x = []) => seg([{ c: k, g: cyl([0, 0, 0], [0, 1, 0], r0, r1, 8) }, ...x]);
  const to = seg([
    { c: c2, g: new T.CylinderGeometry(0.19, 0.145, 0.5, 10).scale(1, 1, 0.68).translate(0, 0.24, 0) },
    { c: 0xf4efe2, g: new T.CylinderGeometry(0.196, 0.18, 0.09, 10).scale(1, 1, 0.69).translate(0, 0.36, 0) },
    { c: 0x15171a, g: new T.CylinderGeometry(0.15, 0.15, 0.05, 10).scale(1, 1, 0.7).translate(0, 0.02, 0) },
    { c: c2, g: bola(0.15, 0, -0.03, 0, 1, 0.8, 0.75, 8) },
    { c: 0x15171a, g: cyl([0, 0.46, 0], [0, 0.56, 0], 0.06, 0.06, 8) },
  ]);
  const ca = seg([
    { c: c1, g: bola(0.145, 0, 0, 0, 1, 1.06, 1.1, 14) },
    { c: 0x101315, g: bola(0.128, 0, -0.005, 0.045, 1, 0.62, 1, 12) },
    { c: c2, g: box(0.05, 0.03, 0.3, 0, 0.14, 0) },
    { c: c1, g: box(0.2, 0.07, 0.1, 0, -0.09, 0.1) },
  ]);
  const br = [0, 1].map(() => tu(0.062, 0.052, c2)),
    an = [0, 1].map(() => tu(0.052, 0.042, c2)),
    mu = [0, 1].map(() => tu(0.088, 0.066, c2)),
    pi = [0, 1].map(() => tu(0.066, 0.052, c2)),
    mn = [0, 1].map(() => seg([{ c: 0x1b1d20, g: bola(0.055, 0, 0, 0, 1, 1.15, 0.9, 8) }])),
    pe = [0, 1].map(() => seg([{ c: 0x1b1d20, g: box(0.09, 0.09, 0.25, 0, 0.0, 0.05) }]));
  G.visible = false;
  S.add(G);
  pil = {
    G,
    to,
    ca,
    br,
    an,
    mu,
    pi,
    mn,
    pe,
    p: HU.map(() => new T.Vector3()),
    q: HU.map(() => new T.Vector3()),
    on: 0,
    t: 0,
  };
};
const _x = new T.Vector3();
const _y = new T.Vector3();
const _z = new T.Vector3();
const _m4 = new T.Matrix4();
const _d1 = new T.Vector3();
const dibujarPiloto = () => {
  const P = pil.p,
    tubo = (o, a, b2) => {
      _y.copy(P[b2]).sub(P[a]);
      const l = _y.length() || 0.01;
      o.position.copy(P[a]);
      o.quaternion.setFromUnitVectors(EY, _y.divideScalar(l));
      o.scale.set(1, l, 1);
    },
    base = (o, at0, arr) => {
      _y.copy(arr).normalize();
      _x.copy(P[11]).sub(P[12]).normalize();
      _z.crossVectors(_x, _y).normalize();
      _x.crossVectors(_y, _z);
      o.quaternion.setFromRotationMatrix(_m4.makeBasis(_x, _y, _z));
      o.position.copy(at0);
    };
  base(pil.to, P[0], _d1.copy(P[1]).sub(P[0]));
  base(pil.ca, P[2], _d1.copy(P[2]).sub(P[1]));
  for (const i of [0, 1]) {
    tubo(pil.br[i], 11 + i, 3 + i);
    tubo(pil.an[i], 3 + i, 5 + i);
    tubo(pil.mu[i], 13 + i, 7 + i);
    tubo(pil.pi[i], 7 + i, 9 + i);
    pil.mn[i].position.copy(P[5 + i]);
    pil.mn[i].quaternion.copy(pil.an[i].quaternion);
    pil.pe[i].quaternion
      .setFromUnitVectors(
        EY,
        _y
          .copy(P[7 + i])
          .sub(P[9 + i])
          .normalize(),
      )
      .multiply(_ql.setFromAxisAngle(EY, Math.atan2(_z.x, _z.z)));
    pil.pe[i].position.copy(P[9 + i]);
  }
};
/* pose de pie en un sitio: alza los brazos, salta o levanta el pulgar */
export const dePie = (o, x, y, z, h, t, modo) => {
  const s = sin(h),
    c = cos(h),
    j = modo === 'fiesta' ? abs(sin(t * 5.2)) * 0.2 : 0,
    ag = modo === 'fiesta' ? 0.05 + 0.07 * max(0, -sin(t * 10.4)) : 0,
    w = sin(t * 9) * 0.1;
  HU.forEach((q, i) => {
    let [a, b2, d] = q;
    if (i < 3 || i > 10) b2 -= ag;
    if (i === 7 || i === 8) {
      d += ag * 1.6;
      b2 -= ag * 0.4;
    }
    if (modo === 'fiesta') {
      if (i === 3 || i === 4) {
        const e = i === 3 ? 1 : -1;
        a = e * 0.4;
        b2 = 1.6 - ag;
        d = 0.05;
      }
      if (i === 5 || i === 6) {
        const e = i === 5 ? 1 : -1;
        a = e * (0.36 + w);
        b2 = 1.88 - ag;
        d = 0.05;
      }
    } else if (modo === 'ok') {
      if (i === 3) {
        a = 0.36;
        b2 = 1.22;
        d = 0.18;
      }
      if (i === 5) {
        a = 0.3;
        b2 = 1.44;
        d = 0.32;
      }
      if (i === 4) {
        a = -0.34;
        b2 = 1.15;
        d = -0.03;
      }
      if (i === 6) {
        a = -0.2;
        b2 = 0.98;
        d = 0.06;
      }
    }
    o[i].set(x + a * c + d * s, y + b2 + j, z - a * s + d * c);
  });
};
export const animarPiloto = () => {
  if (pil && pil.on) dibujarPiloto();
};
