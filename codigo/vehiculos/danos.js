import { separar } from './fusion.js';
import { comun } from '../render/recursos.js';
import * as T from 'three';
import { sfx } from '../audio/mezcla.js';
import { CGY, qa, vA } from '../fisica/base.js';
import { abs, hypot, min, rr } from '../nucleo/mate.js';
import { ground } from '../pistas/pista.js';
import { S, col } from '../render/escena.js';

/* ── abolladuras: hunde los vértices cercanos al golpe y suelta las piezas que ya no aguantan ── */
/* de 0 a 1, con aristas: dobleces de unos 25 cm y otros más finos encima */
const pliegue = (x, y, z, s) => {
  const o = (v) => 1 - abs(((((v % 1) + 1) % 1) - 0.5) * 2);
  return (
    0.68 * o(x * 2.1 + y * 1.3 + 0.35 * Math.sin(z * 5 + s) + s) * 0.5 +
    0.68 * o(z * 2.3 - x * 1.1 + 0.3 * Math.sin(y * 7 + s * 2) + s * 1.7) * 0.5 +
    0.32 * o(y * 5.3 + z * 4.1 - x * 3.7 + s * 0.6)
  );
};
export const trozos = [];
export function abollar(m, g, c) {
  separar(m);
  const p = vA.copy(g.p);
  p.y += CGY;
  const R0 = 0.5 + g.sev * 0.95,
    am = 0.07 + g.sev * 0.42;
  for (const o of m.defs) {
    const G = o.geometry,
      a = G.attributes.position,
      A = a.array,
      Bs = G.userData.base;
    let toc = false;
    const R2 = R0 * R0;
    for (let i = 0; i < A.length; i += 3) {
      // casi todos quedan lejos del golpe: se descartan con cuentas baratas
      const ez = A[i + 2] - p.z;
      if (ez > R0 || ez < -R0) continue;
      const ex = A[i] - p.x,
        ey = (A[i + 1] - p.y) * 0.75;
      if (ex * ex + ey * ey + ez * ez >= R2) continue;
      const d = hypot(ex, ey, ez);
      // la chapa se arruga en pliegues grandes y continuos, no vértice por vértice
      const u = Bs[i],
        w = Bs[i + 1],
        t = Bs[i + 2],
        q = pliegue(u, w, t, 0),
        q2 = pliegue(u, w, t, 2.1),
        f = am * (1 - d / R0) ** 1.3 * (0.5 + 0.95 * q);
      let x = A[i] + g.n.x * f + (q2 - 0.5) * f * 0.55,
        y = A[i + 1] + g.n.y * f * 0.6 + (pliegue(t, u, w, 4.7) - 0.5) * f * 0.6,
        z = A[i + 2] + g.n.z * f + (q2 - 0.5) * f * 0.25;
      const dx = x - Bs[i],
        dy = y - Bs[i + 1],
        dz = z - Bs[i + 2],
        L = hypot(dx, dy, dz),
        k = L > 0.46 ? 0.46 / L : 1;
      A[i] = Bs[i] + dx * k;
      A[i + 1] = Bs[i + 1] + dy * k;
      A[i + 2] = Bs[i + 2] + dz * k;
      toc = true;
    }
    if (toc) {
      a.needsUpdate = true;
      if (o === m.cuerpo) m.abo = true;
      if (o.material === m.pin.g) o.material = m.pin.gf;
    }
  }
  if (g.rueda >= 0) {
    m.chueca = m.chueca || [0, 0, 0, 0];
    m.chueca[g.rueda] = 1;
    const r = m.rus[g.rueda];
    if (g.fuera && r.G.visible) {
      r.G.visible = false;
      m.root.updateMatrixWorld(true);
      const k = r.G.clone();
      k.traverse((o) => o.layers.enable(0));
      S.add(k);
      const w = new T.Vector3();
      r.G.matrixWorld.decompose(w, k.quaternion, k.scale);
      trozos.push({
        G: k,
        cen: w,
        off: new T.Vector3(),
        dueno: m,
        v: new T.Vector3(c.V.x * 0.7 + rr(5), 3 + g.sev * 3, c.V.z * 0.7 + rr(5)),
        w: new T.Vector3(rr(16), rr(6), rr(16)),
        t: 0,
        i: c.i,
      });
    }
  }
  for (const id in m.piezas) {
    const q = m.piezas[id];
    if (!q.on) continue;
    const d = q.anc.distanceTo(p);
    if (d < 1.5) {
      q.hp -= g.sev * (1 - d / 1.6);
      if (q.hp <= 0 && !(id === 'capo' && m.mio)) soltarPieza(m, id, c, g);
    }
  }
  if (g.sev > 0.3 && g.p.z > 0.8 && m.faros.length) m.faros[g.p.x > 0 ? 0 : 1].material.color.setRGB(0.05, 0.05, 0.05);
  if (g.sev > 0.3 && g.p.z < -0.8) (m.colaRota = m.colaRota || [])[g.p.x > 0 ? 0 : 1] = true;
  if (g.sev > 0.42 && !m.roto) {
    m.roto = true;
    m.vid.material = vidrioRoto;
    if (!g.callado) sfx('vidrio', { v: 0.8, eco: 0.2 });
  }
}
export const vidrioRoto = comun(
  new T.MeshStandardMaterial({
    color: col(0xcfdadd),
    roughness: 0.5,
    transparent: true,
    opacity: 0.42,
    side: T.DoubleSide,
    flatShading: true,
  }),
);
function soltarPieza(m, id, c, g) {
  const q = m.piezas[id];
  q.on = false;
  m.root.updateMatrixWorld(true);
  const w = q.G.matrixWorld.clone();
  q.pad = q.G.parent;
  S.attach(q.G);
  const cen = q.anc.clone().applyMatrix4(w);
  trozos.push({
    G: q.G,
    cen,
    off: q.anc,
    v: new T.Vector3(c.V.x * 0.6 + rr(4), 3 + g.sev * 4, c.V.z * 0.6 + rr(4)),
    w: new T.Vector3(rr(12), rr(8), rr(12)),
    t: 0,
    i: c.i,
  });
  if (g.callado)
    trozos[trozos.length - 1].t = 10; // ya venía sin esa pieza: no la suelta aquí
  else sfx('chapa', { v: 0.7, r: 0.9 + Math.random() * 0.4, eco: 0.25 });
}
export const moverTrozos = (dt) => {
  for (const q of trozos) {
    q.t += dt;
    if (q.t > 9) {
      q.G.visible = false;
      continue;
    }
    q.v.y -= 9.81 * dt;
    q.cen.addScaledVector(q.v, dt);
    const g = ground(q.cen.x, q.cen.z, q.i);
    q.i = g.i;
    if (q.cen.y < g.y + 0.12) {
      q.cen.y = g.y + 0.12;
      if (q.v.y < -1.5 && q.t < 4) sfx('chapa', { v: min(0.4, -q.v.y * 0.06), r: 1.2 + Math.random() * 0.5 });
      q.v.y = abs(q.v.y) * 0.3;
      q.v.x *= 0.72;
      q.v.z *= 0.72;
      q.w.multiplyScalar(0.6);
    }
    const a = q.w.length() * dt;
    if (a > 1e-5) q.G.quaternion.premultiply(qa.setFromAxisAngle(vA.copy(q.w).normalize(), a));
    q.G.position.copy(q.cen).sub(vA.copy(q.off).applyQuaternion(q.G.quaternion));
  }
};
