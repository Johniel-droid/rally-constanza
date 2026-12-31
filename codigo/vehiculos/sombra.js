import * as T from 'three';
import { CGY } from '../fisica/base.js';
import { S, sun } from '../render/escena.js';
import { comun } from '../render/recursos.js';
import { ground } from '../pistas/pista.js';

/* ── sombra pintada bajo cada carro ── para la calidad Mínima, que no calcula sombras. Una sola llamada para todos */
const lienzo = () => {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 64;
  const g = c.getContext('2d'),
    I = g.createImageData(32, 64);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 32; x++) {
      // rectángulo de esquinas redondas que se difumina hacia el borde
      const u = Math.abs(x - 15.5) / 16,
        v = Math.abs(y - 31.5) / 32,
        d = Math.hypot(Math.max(0, u - 0.45) / 0.55, Math.max(0, v - 0.62) / 0.38);
      I.data[(y * 32 + x) * 4 + 3] = 165 * Math.max(0, 1 - d) ** 0.8;
    }
  g.putImageData(I, 0, 0);
  return new T.CanvasTexture(c);
};
const M8 = 8;
let I = null;
const m4 = new T.Matrix4(),
  p = new T.Vector3(),
  q = new T.Quaternion(),
  arr = new T.Vector3(0, 1, 0),
  k = new T.Vector3();
const armar = () => {
  I = new T.InstancedMesh(
    new T.PlaneGeometry(2.5, 5.1).rotateX(-Math.PI / 2),
    comun(
      new T.MeshBasicMaterial({
        map: lienzo(),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    ),
    M8,
  );
  I.frustumCulled = false;
  I.matrixAutoUpdate = false;
  I.renderOrder = 1;
  S.add(I);
};
export const ponerSombras = (carros, modelos) => {
  if (sun.castShadow) {
    if (I) I.visible = false;
    return;
  }
  if (!I) armar();
  let n = 0;
  carros.forEach((c, i) => {
    const m = modelos[i];
    if (n >= M8 || !m || !m.root.visible || !c.P) return;
    q.copy(m.root.quaternion);
    p.copy(m.root.position).addScaledVector(k.copy(arr).applyQuaternion(q), -CGY + 0.05);
    let e = 1;
    if (c.air) {
      // en el aire se queda en el suelo, más chica cuanto más alto va
      const y = ground(p.x, p.z, c.i || 0).y;
      e = Math.max(0.45, 1 - Math.max(0, p.y - y) * 0.18);
      p.y = y + 0.06;
    }
    I.setMatrixAt(n++, m4.compose(p, q, k.set(e, 1, e)));
  });
  I.count = n;
  I.visible = n > 0;
  I.instanceMatrix.needsUpdate = true;
};
