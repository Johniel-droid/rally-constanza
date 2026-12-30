import * as T from 'three';
import { EY, qa, vA } from '../fisica/base.js';
import { O } from './bandas.js';
import { EST } from '../nucleo/estado.js';
import { abs } from '../nucleo/mate.js';
import { Y, obstacles } from '../pistas/pista.js';

/* pacas y vallas que salen volando */
export const restaurar = () => {
  for (const o of obstacles)
    if (o.off) {
      o.off = 0;
      o.fly = null;
      if (o.x0 != null) {
        o.x = o.x0;
        o.z = o.z0;
        o.y = o.fy0;
      }
      if (o.k === 'paca') ponerPaca(o, null);
    }
  if (EST.pacas) EST.pacas.instanceMatrix.needsUpdate = true;
  for (const o of obstacles)
    if (o.o && o.q0) {
      o.o.position.copy(o.p0);
      o.o.quaternion.copy(o.q0);
    }
};
const ponerPaca = (o, q) => {
  if (o.n == null) return;
  O.position.set(o.x, o.y, o.z);
  if (q) O.quaternion.copy(q);
  else O.rotation.set(0, EST.pacas.base[o.n].ry, 0);
  O.scale.set(1, 1, 1);
  O.updateMatrix();
  EST.pacas.setMatrixAt(o.n, O.matrix);
  EST.pacas.instanceMatrix.needsUpdate = true;
};
export const volar = (dt) => {
  for (const o of obstacles) {
    const f = o.fly;
    if (!f || f.t > 5) continue;
    if (f.t == null) {
      f.t = 0;
      o.x0 = o.x;
      o.z0 = o.z;
      o.fy0 = o.y;
      f.q = new T.Quaternion();
      if (o.o) {
        o.q0 = o.o.quaternion.clone();
        o.p0 = o.o.position.clone();
        f.q.copy(o.q0);
        f.p = o.p0.clone();
      } else {
        f.q.setFromAxisAngle(EY, EST.pacas.base[o.n].ry);
        f.p = new T.Vector3(o.x, o.y, o.z);
      }
    }
    f.t += dt;
    f.v.y -= 9.81 * dt;
    f.p.addScaledVector(f.v, dt);
    const g = Y(f.p.x, f.p.z) + (o.o ? 0.2 : 0.36);
    if (f.p.y < g) {
      f.p.y = g;
      f.v.y = abs(f.v.y) * 0.25;
      f.v.x *= 0.7;
      f.v.z *= 0.7;
      f.w.multiplyScalar(0.55);
    }
    const a = f.w.length() * dt;
    if (a > 1e-5) f.q.premultiply(qa.setFromAxisAngle(vA.copy(f.w).normalize(), a));
    if (o.o) {
      o.o.position.copy(f.p);
      o.o.quaternion.copy(f.q);
    } else {
      o.x = f.p.x;
      o.y = f.p.y;
      o.z = f.p.z;
      ponerPaca(o, f.q);
    }
  }
};
