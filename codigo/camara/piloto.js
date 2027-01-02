import { soltar } from '../render/recursos.js';
import * as T from 'three';
import { EY } from '../fisica/base.js';
import { sv } from '../nucleo/guardado.js';
import { abs, cos, hypot, lerp, max, sin, ss } from '../nucleo/mate.js';
import { S } from '../render/escena.js';
import { merge, tex } from '../render/geometria.js';
import { pilotoDe } from '../datos/pilotos.js';
import { BM } from '../vehiculos/pintura.js';
import { adornos, bota, cascoPuesto, manga, mano, pinturaCasco, torno, torso } from '../vehiculos/tripulacion.js';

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
export let pil = null;
export const armarPiloto = () => {
  if (pil) soltar(pil.G);
  const G = new T.Group(),
    q = pilotoDe(sv),
    seg = (P) => {
      const o = new T.Mesh(merge(P), BM.c);
      o.castShadow = true;
      o.frustumCulled = false;
      G.add(o);
      return o;
    },
    al = 0.47,
    // las mangas y las piernas miden 1 de largo: se estiran hasta donde llegue el hueso
    largo = (r0, rm, r1, l, e, hombro) =>
      seg([{ v: 1, g: manga(q, [0, 0, 0], [0, l, 0], r0, rm, r1, e, 20, hombro).scale(1, 1 / l, 1) }]);
  const to = seg([{ v: 1, g: torso(q, al, 40, 8) }, ...adornos(q, al)]);
  // número en la espalda y nombre en el pecho
  const t = tex(256, 128, (g) => {
    g.clearRect(0, 0, 256, 128);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const cl = new T.Color(q.t1),
      os = cl.r * 0.3 + cl.g * 0.59 + cl.b * 0.11 > 0.5;
    g.fillStyle = os ? '#15181b' : '#f6efdd';
    g.font = 'italic 900 84px Kanit,Arial';
    g.fillText(sv.n, 128, 42);
    g.font = 'italic 900 30px Kanit,Arial';
    g.fillText(sv.nom || 'CONSTANZA', 128, 108, 240);
  });
  const dor = new T.Mesh(
    new T.CylinderGeometry(0.128, 0.128, 0.17, 12, 1, true, Math.PI - 0.85, 1.7)
      .scale(1.24, 1, 0.97)
      .translate(0, al * 0.72, 0.005),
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
  const k = [0.92, 1, 1.1][q.cu],
    br = [1, -1].map((e) => largo(0.07 * k, 0.064 * k, 0.05, 0.26, e, 1)),
    an = [1, -1].map((e) => largo(0.05, 0.053, 0.037, 0.26, e)),
    mu = [1, -1].map((e) => largo(0.094 * k, 0.088 * k, 0.064, 0.42, e)),
    pi = [1, -1].map((e) => largo(0.064, 0.064, 0.043, 0.42, e)),
    mn = [1, -1].map((e) =>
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
