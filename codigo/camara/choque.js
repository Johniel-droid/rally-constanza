import { look } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, ang, calm, cos, hypot, max, sin, ss } from '../nucleo/mate.js';
import { ground, obstacles } from '../pistas/pista.js';
import { cam } from '../render/escena.js';

export const camChoque = (dt) => {
  if (EST.caA == null) {
    EST.caT = 0;
    let mj = -1e9;
    const h0 = Math.atan2(cam.position.x - EST.b.x, cam.position.z - EST.b.z),
      ob = obstacles.filter((o) => hypot(o.x - EST.b.x, o.z - EST.b.z) < 11);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 2 * PI,
        dx = sin(a),
        dz = cos(a);
      let p = 0;
      for (const o of ob) {
        const X2 = o.x - EST.b.x,
          Z2 = o.z - EST.b.z,
          q = X2 * dx + Z2 * dz;
        if (q < -1 || q > 8.5) continue;
        const l = abs(X2 * dz - Z2 * dx),
          lim = (o.rr || 0.4) + (o.k === 'arbol' ? 1.25 : 0.6);
        if (l < lim) p -= (1 - l / lim) * (q < 1.6 ? 0.6 : 3);
      }
      const g = ground(EST.b.x + dx * 5.6, EST.b.z + dz * 5.6, EST.b.i).y - EST.b.y;
      p -= max(0, g - 0.7) * 1.4 + max(0, -g - 3) * 0.3;
      p -= abs(ang(a - h0)) * 0.22;
      p += abs(sin(a - EST.b.h)) * 0.25;
      if (cos(a - EST.b.h) > 0) p += 0.35;
      if (p > mj) {
        mj = p;
        EST.caA = a;
      }
    }
  }
  EST.caT += dt;
  const a = EST.caA + (calm ? 0 : sin(EST.caT * 0.32) * 0.22),
    D2 = 5.5 - 0.5 * ss(0, 4, EST.caT),
    x = EST.b.x + sin(a) * D2,
    z = EST.b.z + cos(a) * D2,
    y = max(EST.b.y + 1.55, ground(x, z, EST.b.i).y + 0.75);
  cam.position.set(x, y, z);
  look.set(EST.b.x, EST.b.y + 0.62, EST.b.z);
  cam.lookAt(look);
  EST.fov = 50;
};
