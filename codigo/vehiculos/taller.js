import { S } from '../render/escena.js';
import { trozos } from './danos.js';
import { montarM } from './modelo_moto.js';
import { BM } from './pintura.js';
import { limpiarRotura } from './rotura.js';

export const tirar = (m) => {
  if (m.moto) {
    montarM(m);
    S.remove(m.root);
    m.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    (m.root.userData.mats || []).forEach((q) => {
      q.map.dispose();
      q.dispose();
    });
    if (m.pb) {
      S.remove(m.pb.o);
      m.pb.t.dispose();
      m.pb.o.material.dispose();
    }
    if (m.gu) S.remove(m.gu);
    return;
  }
  reparar(m);
  S.remove(m.root);
  m.defs.forEach((o) => o.geometry.dispose());
  m.mats.forEach((q) => {
    q.map.dispose();
    q.dispose();
  });
};
export function reparar(m) {
  if (m.moto) {
    montarM(m);
    m.torc = 0;
    m.rider.visible = true;
    return;
  }
  limpiarRotura(m);
  for (const o of m.defs) {
    const G = o.geometry;
    G.attributes.position.array.set(G.userData.base);
    G.attributes.position.needsUpdate = true;
    if (o.material === BM.gf) o.material = BM.g;
  }
  m.chueca = null;
  m.abo = false;
  m.rus.forEach((r) => (r.G.visible = true));
  for (let i = trozos.length - 1; i >= 0; i--)
    if (trozos[i].dueno === m) {
      S.remove(trozos[i].G);
      trozos.splice(i, 1);
    }
  for (const id in m.piezas) {
    const q = m.piezas[id];
    q.hp = q.hp0;
    if (!q.on) {
      q.on = true;
      q.pad.add(q.G);
      q.G.position.set(0, 0, 0);
      q.G.quaternion.set(0, 0, 0, 1);
      q.G.scale.set(1, 1, 1);
      q.G.visible = true;
      const i = trozos.findIndex((t) => t.G === q.G);
      if (i >= 0) trozos.splice(i, 1);
    }
  }
  m.faros.forEach((f) => f.material.color.setRGB(1.05, 1, 0.86));
  m.roto = false;
  if (!m.ghost) m.vid.material = BM.v;
}
