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
/* Muchas copias de lo mismo (árboles, piedras, postes). Se reparten en celdas para no dibujar lo que no se ve, pero
   todas las celdas visibles viajan juntas: una llamada para las que dan sombra y otra para las demás. */
export const inst = (g, m, list, shadow = true, recv = false, mx = 1e9, cel = 80) => {
  if (!list.length) return;
  const by = {};
  for (const o of list) {
    const k = floor(o.x / cel) + ',' + floor(o.z / cel);
    (by[k] = by[k] || []).push(o);
  }
  if (!g.boundingSphere) g.computeBoundingSphere();
  const gr = g.boundingSphere.radius + g.boundingSphere.center.length(),
    celdas = Object.values(by).map((l) => {
      const M = new Float32Array(l.length * 16),
        C = new Float32Array(l.length * 3);
      let mk = 0;
      _bx.makeEmpty();
      l.forEach((o, i) => {
        O.position.set(o.x, o.y, o.z);
        O.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
        const q = o.k || 1;
        mk = max(mk, o.sx || q, o.sy || q, o.sz || q);
        _bx.expandByPoint(O.position);
        O.scale.set(o.sx || q, o.sy || q, o.sz || q);
        O.updateMatrix();
        O.matrix.toArray(M, i * 16);
        (o.c ? (o.c.isColor ? o.c : col(o.c)) : cc.setRGB(1, 1, 1)).toArray(C, i * 3);
      });
      const s = new T.Sphere();
      _bx.getBoundingSphere(s);
      s.radius += gr * mk;
      return { s, n: l.length, M, C, v: 0 };
    });
  const malla = (da) => {
    const I = new T.InstancedMesh(g, m, list.length);
    I.instanceColor = new T.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
    I.instanceMatrix.usage = I.instanceColor.usage = T.DynamicDrawUsage;
    I.castShadow = da;
    I.receiveShadow = recv;
    I.frustumCulled = false;
    I.count = 0;
    if (m.userData.dep) I.customDepthMaterial = m.userData.dep;
    EST.W.add(I);
    return I;
  };
  EST.montones.push({ mx, celdas, sombra: shadow ? malla(true) : null, luz: malla(false) });
};
const cargar = (I, celdas, v) => {
  let n = 0;
  for (const c of celdas)
    if (c.v === v) {
      I.instanceMatrix.array.set(c.M, n * 16);
      I.instanceColor.array.set(c.C, n * 3);
      n += c.n;
    }
  I.count = n;
  I.visible = n > 0;
  if (!n) return;
  I.instanceMatrix.updateRange.count = n * 16;
  I.instanceColor.updateRange.count = n * 3;
  I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true;
};
/* `ve(esfera, alcance)` dice si algo se ve, y `da(esfera)` si su sombra puede entrar en cuadro */
export const verMontones = (ve, da) => {
  for (const q of EST.montones) {
    let cambia = false;
    for (const c of q.celdas) {
      const v = !ve(c.s, q.mx, !!q.sombra) ? 0 : q.sombra && da(c.s) ? 2 : 1;
      if (v !== c.v) {
        c.v = v;
        cambia = true;
      }
    }
    if (!cambia) continue;
    if (q.sombra) cargar(q.sombra, q.celdas, 2);
    cargar(q.luz, q.celdas, 1);
  }
};
