import { comun, soltar } from '../render/recursos.js';
import { bulto } from '../vehiculos/malla.js';
import { HUESOS, TALLA, huesoEn, pielDe, sobre } from '../vehiculos/piel.js';
import * as T from 'three';
import { EY } from '../fisica/base.js';
import { sv } from '../nucleo/guardado.js';
import { abs, cos, hypot, lerp, max, sin, ss } from '../nucleo/mate.js';
import { S } from '../render/escena.js';
import { merge, tex } from '../render/geometria.js';
import { pilotoDe } from '../datos/pilotos.js';
import { BM } from '../vehiculos/pintura.js';
import { bota, cascoPuesto, mano, pinturaCasco, torno } from '../vehiculos/tripulacion.js';

export const _ql = new T.Quaternion();
/* ═════════ EL PILOTO: un muñeco articulado ═════════
   Se sube al techo a celebrar en la meta. */
const HU = [
  [0, 0.92, 0],
  [0, 1.34, 0],
  [0, 1.635, 0.02],
  [0.38, 1.16, 0.05],
  [-0.38, 1.16, 0.05],
  [0.36, 0.92, 0.16],
  [-0.36, 0.92, 0.16],
  [0.11, 0.49, 0.03],
  [-0.11, 0.49, 0.03],
  [0.12, 0.07, 0],
  [-0.12, 0.07, 0],
  [0.172, 1.365, 0],
  [-0.172, 1.365, 0],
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
const TELA = comun(
  new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: T.DoubleSide, skinning: true }),
);
export let pil = null;
export const armarPiloto = () => {
  if (pil) {
    pil.cu.skeleton.dispose();
    soltar(pil.G);
  }
  const G = Object.assign(new T.Group(), { userData: { piloto: 1 } }),
    q = pilotoDe(sv),
    seg = (P) => {
      const o = new T.Mesh(merge(P), BM.c);
      o.castShadow = true;
      o.frustumCulled = false;
      G.add(o);
      return o;
    },
    piel = pielDe(q, 0.0125);
  // el traje: una sola piel amarrada a nueve huesos
  const gp = new T.BufferGeometry();
  for (const [k, A, n] of [
    ['position', piel.pos, 3],
    ['normal', piel.nor, 3],
    ['color', piel.col, 3],
    ['skinIndex', piel.si, 4],
    ['skinWeight', piel.sw, 4],
  ])
    gp.setAttribute(k, new T.BufferAttribute(A, n));
  const hu = HUESOS.map(() => {
      const b = new T.Bone();
      G.add(b);
      return b;
    }),
    cu = new T.SkinnedMesh(gp, TELA);
  cu.castShadow = true;
  cu.frustumCulled = false;
  G.add(cu);
  cu.bind(
    new T.Skeleton(
      hu,
      HUESOS.map(([a]) => new T.Matrix4().makeTranslation(-TALLA[a][0], -TALLA[a][1], -TALLA[a][2])),
    ),
    new T.Matrix4(),
  );
  // parches, hebilla y el número de la espalda van con el tronco: se apoyan sobre la tela
  const y0 = TALLA[0][1],
    sb = (x, y, at) => sobre(piel.F, x, y, at),
    par = [
      { c: 0xb5bbc0, g: bulto(0.022, 0.0145, 0.006, 0, 0.972 - y0, sb(0, 0.972) + 0.002, 0.4, 10) },
      { c: 0xf4efe2, g: bulto(0.034, 0.013, 0.0035, 0.085, 1.3 - y0, sb(0.085, 1.3) + 0.001, 0.35, 10) },
      { c: 0xff7d1f, g: bulto(0.026, 0.011, 0.0035, -0.085, 1.3 - y0, sb(-0.085, 1.3) + 0.001, 0.35, 10) },
      // soporte del cuello, con sus dos brazos hacia el pecho
      { c: 0x202428, g: bulto(0.088, 0.036, 0.022, 0, 1.43 - y0, sb(0, 1.43, 1) - 0.004, 0.6, 14) },
      ...[-1, 1].map((e) => ({
        c: 0x202428,
        g: bulto(0.022, 0.0115, 0.085, 0, 0, 0, 0.6, 12)
          .rotateX(0.5)
          .translate(e * 0.082, 1.425 - y0, 0.028),
      })),
    ],
    to = seg(par);
  const t = tex(256, 128, (g) => {
    g.clearRect(0, 0, 256, 128);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const cl = new T.Color(q.td === 0 ? q.t1 : q.td === 3 ? 0x777777 : q.t1),
      os = cl.r * 0.3 + cl.g * 0.59 + cl.b * 0.11 > 0.5;
    g.fillStyle = os ? '#15181b' : '#f6efdd';
    g.font = 'italic 900 84px Kanit,Arial';
    g.fillText(sv.n, 128, 42);
    g.font = 'italic 900 30px Kanit,Arial';
    g.fillText(sv.nom || 'GO RALLY', 128, 108, 240);
  });
  const gd = new T.PlaneGeometry(0.21, 0.13, 10, 6),
    Pd = gd.attributes.position;
  for (let i = 0; i < Pd.count; i++) {
    const x = -Pd.getX(i),
      y = 1.185 + Pd.getY(i);
    Pd.setXYZ(i, x, y - y0, sb(x, y, 1) - 0.0025);
  }
  gd.computeVertexNormals();
  const dor = new T.Mesh(
    gd,
    new T.MeshStandardMaterial({
      map: t,
      transparent: true,
      roughness: 0.9,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  dor.frustumCulled = false;
  to.add(dor);
  const K = cascoPuesto(q, 1),
    ca = seg(K.P),
    con = new T.Mesh(K.concha, pinturaCasco(K.lienzo));
  con.castShadow = true;
  con.frustumCulled = false;
  ca.add(con);
  const mn = [1, -1].map((e) =>
      seg([
        ...mano(q, e).map((o) => ({ ...o, g: o.g.rotateZ(e * 1.45).translate(0, 0.05, 0) })),
        {
          c: q.gu,
          g: torno(
            [
              [-0.07, 0.05, 0.05],
              [-0.02, 0.043, 0.043],
              [0.03, 0.03, 0.031],
            ],
            12,
          ),
        },
      ]),
    ),
    pe = [0, 1].map(() => seg(bota(q)));
  G.visible = false;
  S.add(G);
  pil = {
    G,
    to,
    ca,
    hu,
    cu,
    mn,
    pe,
    p: HU.map(() => new T.Vector3()),
    q: HU.map(() => new T.Vector3()),
    on: 0,
    t: 0,
  };
};
const _h = { p: new T.Vector3(), q: new T.Quaternion(), k: 1 };
const _x = new T.Vector3();
const _y = new T.Vector3();
const _z = new T.Vector3();
const _m4 = new T.Matrix4();
const _d1 = new T.Vector3();
const dibujarPiloto = () => {
  const P = pil.p,
    base = (o, at0, arr) => {
      _y.copy(arr).normalize();
      _x.copy(P[11]).sub(P[12]).normalize();
      _z.crossVectors(_x, _y).normalize();
      _x.crossVectors(_y, _z);
      o.quaternion.setFromRotationMatrix(_m4.makeBasis(_x, _y, _z));
      o.position.copy(at0);
    };
  // el brazo mide lo que mide: la mano va hacia donde pide la pose, sin estirarse
  for (const i of [0, 1])
    for (const [a, b] of [
      [11 + i, 3 + i],
      [3 + i, 5 + i],
    ]) {
      const l = hypot(TALLA[a][0] - TALLA[b][0], TALLA[a][1] - TALLA[b][1], TALLA[a][2] - TALLA[b][2]);
      _y.copy(P[b]).sub(P[a]).setLength(l);
      if (b < 5) _d1.copy(P[5 + i]).sub(P[b]);
      P[b].copy(P[a]).add(_y);
      if (b < 5) P[5 + i].copy(P[b]).add(_d1);
    }
  base(pil.to, P[0], _d1.copy(P[1]).sub(P[0]));
  base(pil.ca, P[2], _d1.copy(P[2]).sub(P[1]));
  pil.hu.forEach((h, i) => {
    huesoEn(i, P, _h);
    h.position.copy(_h.p);
    h.quaternion.copy(_h.q);
  });
  for (const i of [0, 1]) {
    pil.mn[i].position.copy(P[5 + i]);
    pil.mn[i].quaternion.setFromUnitVectors(
      EY,
      _y
        .copy(P[5 + i])
        .sub(P[3 + i])
        .normalize(),
    );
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
    } else if (modo === 'garaje') {
      // de pie junto al carro: respira, se acomoda y de vez en cuando saluda
      const re = sin(t * 1.6) * 0.006,
        sa = ss(0, 0.35, sin(t * 0.42) - 0.55) * (i === 3 || i === 5 ? 1 : 0),
        e = i % 2 ? 1 : -1;
      if (i < 3 || (i > 10 && i < 13)) b2 += re;
      if (i === 2) a += sin(t * 0.5) * 0.012;
      if (i === 3 || i === 4) {
        a = e * lerp(0.325, 0.4, sa);
        b2 = lerp(1.13, 1.3, sa) + re;
        d = lerp(-0.045, 0.06, sa);
      }
      if (i === 5 || i === 6) {
        a = e * lerp(0.335, 0.44 + sin(t * 8) * 0.07, sa);
        b2 = lerp(0.89, 1.6, sa) + re;
        d = lerp(0.05, 0.12, sa);
      }
      if (i === 9 || i === 10) a = e * 0.15;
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
