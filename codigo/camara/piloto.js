import { comun, soltar } from '../render/recursos.js';
import { bulto } from '../vehiculos/malla.js';
import { HUESOS, TALLA, huesoEn, pielDe, sobre } from '../vehiculos/piel.js';
import * as T from 'three';
import { EY } from '../fisica/base.js';
import { sv } from '../nucleo/guardado.js';
import { abs, cos, hypot, lerp, max, sin, ss } from '../nucleo/mate.js';
import { BAJO } from '../render/equipo.js';
import { S } from '../render/escena.js';
import { merge } from '../render/geometria.js';
import { lienzoTraje, telaTraje } from '../vehiculos/traje.js';
import { pilotoDe } from '../datos/pilotos.js';
import { BM } from '../vehiculos/pintura.js';
import { armarMano, posar } from '../vehiculos/mano.js';
import { GUANTE } from '../vehiculos/interior.js';
import { bota, cascoPuesto, pinturaCasco, torno } from '../vehiculos/tripulacion.js';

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
/* brazos cruzados: el derecho pasa por debajo */
const CRUZADO = { 3: [0.195, 1.12, 0.12], 5: [-0.05, 1.155, 0.212], 4: [-0.195, 1.12, 0.085], 6: [0.055, 1.17, 0.148] };
/* hacia dónde se doblan las muñecas: cada mano, al brazo contrario */
const APOYA = [
  [-0.24, 1.2, 0.1],
  [0.2, 1.215, 0.075],
];
/* el cristal de las gafas */
const ESPEJO = comun(
  new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.2,
    metalness: 0.1,
    envMapIntensity: 0.6,
    side: T.DoubleSide,
  }),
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
    piel = pielDe(q, BAJO ? 0.019 : 0.0145);
  // el traje: una sola piel amarrada a nueve huesos
  const gp = new T.BufferGeometry();
  for (const [k, A, n] of [
    ['position', piel.pos, 3],
    ['normal', piel.nor, 3],
    ['color', piel.col, 3],
    ['uv', piel.uv, 2],
    ['skinIndex', piel.si, 4],
    ['skinWeight', piel.sw, 4],
  ])
    gp.setAttribute(k, new T.BufferAttribute(A, n));
  const hu = HUESOS.map(() => {
      const b = new T.Bone();
      G.add(b);
      return b;
    }),
    cu = new T.SkinnedMesh(gp, telaTraje(lienzoTraje(q, sv.n, sv.nom), { skinning: true }));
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
  // la hebilla y el soporte del cuello van con el tronco: se apoyan sobre la tela
  const y0 = TALLA[0][1],
    sb = (x, y, at) => sobre(piel.F, x, y, at),
    par = [
      { c: 0xb5bbc0, g: bulto(0.022, 0.0145, 0.006, 0, 0.972 - y0, sb(0, 0.972) + 0.002, 0.4, 10) },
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
  const K = cascoPuesto(q, 1),
    ca = seg(K.P),
    con = new T.Mesh(K.concha, pinturaCasco(K.lienzo, undefined, K.sombra));
  con.castShadow = true;
  con.frustumCulled = false;
  ca.add(con);
  if (K.lente) ca.add(Object.assign(new T.Mesh(K.lente, ESPEJO), { frustumCulled: false }));
  // manos con dedos: se doblan según lo que esté haciendo. El puño del guante tapa la manga
  const mn = [1, -1].map((e) => {
      const M = armarMano(q, e, GUANTE, { cel: BAJO ? 0.006 : 0.0045 });
      M.o.quaternion.set(0, 0, 0, 1);
      M.o.position.set(0, 0, 0);
      M.o.castShadow = true;
      const pu = new T.Mesh(
        merge([
          {
            c: q.gu,
            g: torno(
              [
                [-0.065, 0.046, 0.046],
                [-0.02, 0.04, 0.038],
                [0.012, 0.03, 0.026],
              ],
              14,
            ),
          },
          { c: q.t2, g: bulto(0.031, 0.0085, 0.029, 0, -0.004, 0, 0.7, 14) },
        ]),
        BM.c,
      );
      pu.frustumCulled = false;
      M.G.add(pu);
      G.add(M.G);
      return M;
    }),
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
    cruz: 0,
    apoya: [new T.Vector3(), new T.Vector3()],
  };
};
const _h = { p: new T.Vector3(), q: new T.Quaternion(), k: 1 };
const _x = new T.Vector3();
const _y = new T.Vector3();
const _z = new T.Vector3();
const _m4 = new T.Matrix4();
const _d1 = new T.Vector3();
const _z2 = new T.Vector3();
const _x2 = new T.Vector3();
/* orienta `o` con +y hacia `y` y +z lo más parecido a `z` */
const base2 = (z, y, o) => {
  z.addScaledVector(y, -z.dot(y)).normalize();
  _x2.crossVectors(y, z);
  o.quaternion.setFromRotationMatrix(_m4.makeBasis(_x2, y, z));
};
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
    // los dedos siguen al antebrazo y la palma mira al cuerpo; con los brazos en alto, hacia adelante
    const M = pil.mn[i],
      alto = ss(
        0.1,
        0.6,
        _y
          .copy(P[5 + i])
          .sub(P[3 + i])
          .normalize().y,
      );
    // con los brazos cruzados la muñeca se dobla y la mano descansa en el otro brazo
    if (pil.cruz > 0.01)
      _y.lerp(
        _d1
          .copy(pil.apoya[i])
          .sub(P[5 + i])
          .normalize(),
        pil.cruz,
      ).normalize();
    _d1
      .copy(P[1])
      .sub(P[5 + i])
      .normalize();
    base2(_z2.copy(_z).lerp(_d1, 1 - alto), _y, M.G);
    M.G.position.copy(P[5 + i]);
    posar(M, (pil.ges && pil.ges[i]) || 'floja', 0.25);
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
  const saluda = modo === 'garaje' ? ss(0, 0.35, sin(t * 0.42 - 0.6) - 0.62) : 0;
  if (pil) {
    pil.cruz = modo === 'garaje' ? 1 - ss(0, 0.5, saluda) : 0;
    APOYA.forEach(([a, b2, d], i) => pil.apoya[i].set(x + a * c + d * s, y + b2, z - a * s + d * c));
    pil.ges =
      modo === 'fiesta'
        ? ['puno', 'puno']
        : modo === 'ok'
          ? ['pulgar', 'floja']
          : [saluda > 0.4 ? 'plana' : 'floja', 'floja'];
  }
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
      // de pie junto al carro con los brazos cruzados: respira, mira a los lados y de vez en cuando saluda
      const re = sin(t * 1.6) * 0.006,
        sa = saluda,
        e = i % 2 ? 1 : -1,
        v = CRUZADO[i];
      if (i < 3 || (i > 10 && i < 13)) b2 += re;
      if (i === 2) a += sin(t * 0.5) * 0.012;
      if (v) {
        const w =
          i === 3
            ? [0.4, 1.3, 0.06]
            : i === 5
              ? [0.44 + sin(t * 8) * 0.07, 1.6, 0.12]
              : i === 4
                ? [-0.325, 1.13, -0.03]
                : [-0.335, 0.89, 0.06];
        a = lerp(v[0], w[0], sa);
        b2 = lerp(v[1], w[1], sa) + re;
        // al abrir los brazos pasan por delante del pecho, no a través
        d = lerp(v[2], w[2], sa) + sin(sa * 3.1416) * 0.08;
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
