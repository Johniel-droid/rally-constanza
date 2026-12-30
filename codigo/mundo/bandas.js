import * as T from 'three';
import { EST } from '../nucleo/estado.js';
import { floor, max } from '../nucleo/mate.js';
import { S, cc, col } from '../render/escena.js';

export const far = new T.Group();
S.add(far);
/* cada grupo sabe dónde está: solo se dibuja lo que entra en cámara, y solo da sombra lo cercano */
const _bx = new T.Box3();
export const band = (o, z0, z1, mx = 1e9) => {
  let s = o.userData.sph;
  if (!s) {
    o.updateMatrixWorld(true);
    _bx.setFromObject(o);
    s = new T.Sphere();
    _bx.getBoundingSphere(s);
  }
  const cs = [];
  o.traverse((q) => {
    if (q.isMesh && q.castShadow) cs.push(q);
  });
  EST.bands.push({ o, s, mx, cs, on: true });
  EST.W.add(o);
};
export const O = new T.Object3D();
export const inst = (g, m, list, shadow = true, recv = false, mx = 1e9, cel = 80) => {
  const by = {};
  for (const o of list) {
    const k = floor(o.x / cel) + ',' + floor(o.z / cel);
    (by[k] = by[k] || []).push(o);
  }
  if (!g.boundingSphere) g.computeBoundingSphere();
  const gr = g.boundingSphere.radius + g.boundingSphere.center.length();
  for (const k in by) {
    const l = by[k],
      I = new T.InstancedMesh(g, m, l.length);
    _bx.makeEmpty();
    let mk = 0;
    l.forEach((o, i) => {
      O.position.set(o.x, o.y, o.z);
      O.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      const q = o.k || 1;
      mk = max(mk, o.sx || q, o.sy || q, o.sz || q);
      _bx.expandByPoint(O.position);
      O.scale.set(o.sx || q, o.sy || q, o.sz || q);
      O.updateMatrix();
      I.setMatrixAt(i, O.matrix);
      I.setColorAt(i, o.c ? (o.c.isColor ? o.c : col(o.c)) : cc.setRGB(1, 1, 1));
    });
    I.castShadow = shadow;
    if (m.userData.dep) I.customDepthMaterial = m.userData.dep;
    I.receiveShadow = recv;
    I.frustumCulled = false;
    const s = new T.Sphere();
    _bx.getBoundingSphere(s);
    s.radius += gr * mk;
    I.userData.sph = s;
    band(I, 0, 0, mx);
  }
};
/* reflejos para plásticos y metal */
