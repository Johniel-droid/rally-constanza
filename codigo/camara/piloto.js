import * as T from 'three';
import { sfx } from '../audio/mezcla.js';
import { DT, EY, vA } from '../fisica/base.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { PI, abs, clamp, cos, exp, floor, hypot, lerp, max, min, rr, sin, ss } from '../nucleo/mate.js';
import { TH, Y, ground, obstacles } from '../pistas/pista.js';
import { S, cam } from '../render/escena.js';
import { bola, box, cyl, merge } from '../render/geometria.js';
import { dust, pt, tone } from '../render/particulas.js';
import { BM } from '../vehiculos/pintura.js';

export const _ql = new T.Quaternion();
/* ═════════ EL PILOTO: un muñeco articulado ═════════
   Sale volando en los choques más bruscos y se sube al techo a celebrar en la meta. */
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
    S.remove(pil.G);
    pil.G.traverse((o) => o.geometry && o.geometry.dispose());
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
export const volarPiloto = (c, g) => {
  armarPiloto();
  const D1 = _d1.copy(g.n).applyQuaternion(c.Q).multiplyScalar(-1);
  D1.y = 0;
  D1.normalize();
  const v = clamp(g.vi * 0.62, 8.5, 15),
    r = () => Math.random() - 0.5;
  HU.forEach((q, i) => {
    const w = pt(
      c,
      (c.moto ? 0 : 0.36) + q[0] * 0.8,
      0.42 + q[1] * 0.62 + (i > 6 && i < 11 ? 0.2 : 0),
      -0.1 + q[2] + (i > 6 && i < 11 ? 0.45 : 0) + (q[1] - 0.9) * 0.55,
    );
    pil.p[i].copy(w);
    const al = (q[1] - 0.8) * 3.2;
    pil.q[i]
      .copy(w)
      .sub(vA.set(D1.x * (v + al) + r() * 1.6, 2.9 + q[1] * 1.0 + r(), D1.z * (v + al) + r() * 1.6).multiplyScalar(DT));
  });
  pil.on = 1;
  pil.lim = 0;
  pil.t = 0;
  pil.ac = 0;
  pil.i = c.i;
  pil.D = D1.clone();
  pil.caido = 0;
  pil.golpe = 0;
  pil.G.visible = true;
  pil.h = Math.atan2(D1.x, D1.z) + PI;
  pil.lado = 0;
  pil.cp = null;
  sfx('giro', { v: 0.7, r: 0.8, eco: 0.2 });
};
export const animarPiloto = (dt) => {
  if (!pil || !pil.on) return;
  if (pil.on === 2) {
    dibujarPiloto();
    return;
  }
  pil.t += dt;
  pil.ac += dt;
  const P = pil.p,
    Qp = pil.q;
  if (pil.t < (pil.lim || 2.7)) {
    while (pil.ac >= DT) {
      pil.ac -= DT;
      for (let i = 0; i < 15; i++) {
        vA.copy(P[i]).sub(Qp[i]).multiplyScalar(0.9993);
        Qp[i].copy(P[i]);
        P[i].add(vA);
        P[i].y -= 9.81 * DT * DT;
      }
      for (let k = 0; k < 7; k++) {
        for (const [a, b2, l] of HP) {
          vA.copy(P[b2]).sub(P[a]);
          const d = vA.length() || 1e-4,
            f = ((d - l) / d) * 0.5;
          P[a].addScaledVector(vA, f);
          P[b2].addScaledVector(vA, -f);
        }
      }
      const n = ground(P[0].x, P[0].z, pil.i);
      pil.i = n.i;
      for (let i = 0; i < 15; i++) {
        const y = (i === 0 ? n.y : Y(P[i].x, P[i].z)) + (i === 2 ? 0.15 : i < 2 || i > 10 ? 0.13 : 0.06);
        if (P[i].y < y) {
          const vy = P[i].y - Qp[i].y;
          if (i < 3 && vy < -0.02 && pil.t - pil.golpe > 0.12) {
            pil.golpe = pil.t;
            const w = min(1, -vy / DT / 9);
            sfx('golpe', { v: 0.35 + 0.5 * w, r: 1.15 });
            for (let q = 0; q < 9; q++)
              dust.add(
                P[i].x + rr(0.5),
                y,
                P[i].z + rr(0.5),
                rr(2),
                0.6 + Math.random(),
                rr(2),
                0.9,
                tone(TH.dust, 1),
                0.4,
                1.7,
              );
          }
          P[i].y = y;
          Qp[i].y = y + vy * 0.28;
          Qp[i].x = lerp(Qp[i].x, P[i].x, 0.13);
          Qp[i].z = lerp(Qp[i].z, P[i].z, 0.13);
        }
      }
      for (let b2 = max(0, floor(n.s / 8) - 1); b2 <= floor(n.s / 8) + 1; b2++)
        for (const o of EST.obIdx[b2] || []) {
          if ((o.k !== 'arbol' && o.k !== 'casa' && o.k !== 'torre') || pil.t < 0.12) continue;
          for (const i of [0, 1, 2]) {
            const dx = P[i].x - o.x,
              dz = P[i].z - o.z,
              R0 = (o.rr || 0.3) + 0.16,
              d = hypot(dx, dz);
            if (d < R0 && d > 1e-3 && P[i].y < o.y + 7) {
              P[i].x = o.x + (dx / d) * R0;
              P[i].z = o.z + (dz / d) * R0;
              Qp[i].x = lerp(Qp[i].x, P[i].x, 0.5);
              Qp[i].z = lerp(Qp[i].z, P[i].z, 0.5);
            }
          }
        }
    }
  } else {
    // se levanta y avisa que está bien
    if (!pil.caido) {
      pil.caido = 1;
      pil.x = P[0].x;
      pil.z = P[0].z;
      pil.o = P.map((p) => p.clone());
      pil.de = HU.map(() => new T.Vector3());
    }
    const u = ss(pil.lim || 2.7, (pil.lim || 2.7) + 0.9, pil.t);
    dePie(pil.de, pil.x, Y(pil.x, pil.z) + 0.05, pil.z, pil.hc ?? pil.h, pil.t, 'ok');
    for (let i = 0; i < 15; i++) {
      P[i].lerpVectors(pil.o[i], pil.de[i], u);
      P[i].y += sin(u * PI) * (i < 3 ? 0.02 : 0);
      Qp[i].copy(P[i]);
    }
  }
  dibujarPiloto();
};
export const volando = () => pil && pil.on === 1 && (EST.b.muerto || EST.b.cae > 0);
/* cámara que persigue al piloto por el aire desde el costado más despejado */
export const camVuelo = (dt) => {
  const c = pil.p[1],
    D1 = pil.D;
  if (!pil.cp) {
    let mj = -1e9;
    for (const e of [1, -1]) {
      let p = 0;
      for (const o of obstacles) {
        const X2 = o.x - EST.b.x,
          Z2 = o.z - EST.b.z,
          al = X2 * D1.x + Z2 * D1.z,
          la = (X2 * D1.z - Z2 * D1.x) * e;
        if (al > -3 && al < 13 && la > 0.5 && la < 6.5) p -= o.k === 'arbol' ? 1 : 0.4;
      }
      const y = Y(EST.b.x + D1.x * 4 + D1.z * e * 5, EST.b.z + D1.z * 4 - D1.x * e * 5) - EST.b.y;
      p -= max(0, y - 1);
      if (p > mj) {
        mj = p;
        pil.lado = e;
      }
    }
    pil.cp = new T.Vector3(
      EST.b.x - D1.x * 1.5 + D1.z * pil.lado * 4.6,
      EST.b.y + 1.15,
      EST.b.z - D1.z * 1.5 - D1.x * pil.lado * 4.6,
    );
    pil.cl = c.clone();
    EST.fov = 48;
  }
  const lej = pil.t > 2.7 ? 3.4 : 4.6,
    at2 = pil.t > 2.7 ? -0.2 : -1.6;
  vA.set(c.x + D1.x * at2 + D1.z * pil.lado * lej, c.y + 0.35, c.z + D1.z * at2 - D1.x * pil.lado * lej);
  pil.cp.lerp(vA, 1 - exp(-dt * (pil.t > 2.7 ? 2 : 3.4)));
  pil.cp.y = max(pil.cp.y, ground(pil.cp.x, pil.cp.z, pil.i).y + 0.7);
  pil.cl.lerp(c, 1 - exp(-dt * 9));
  cam.position.copy(pil.cp);
  cam.lookAt(pil.cl);
  pil.hc = Math.atan2(cam.position.x - c.x, cam.position.z - c.z);
  EST.fov += ((pil.t > 2.7 ? 40 : 50) - EST.fov) * min(1, dt * 2);
};
