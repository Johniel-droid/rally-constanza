import * as T from 'three';
import { esPov } from '../camara/vista.js';
import { CGY } from '../fisica/base.js';
import { clamp, ss } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { S, cam } from '../render/escena.js';
import { tex } from '../render/geometria.js';
import { comun } from '../render/recursos.js';

/* ═════════ LUCES DE ATRÁS ═════════
   Los faroles van siempre encendidos en rojo y suben al frenar. Cada uno lleva un resplandor que mira a la cámara, y de
   noche manchan de rojo el suelo. Todos los carros van en una sola llamada, así que sirve igual en la calidad Mínima,
   que no tiene el brillo de la imagen final. */
const MAX = 40;
let I = null;
const armar = () => {
  const t = tex(64, 64, (g) => {
    const G = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    G.addColorStop(0, 'rgba(255,255,255,1)');
    G.addColorStop(0.16, 'rgba(255,255,255,.62)');
    G.addColorStop(0.42, 'rgba(255,255,255,.17)');
    G.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = G;
    g.fillRect(0, 0, 64, 64);
  });
  I = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    comun(
      new T.MeshBasicMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        blending: T.AdditiveBlending,
      }),
    ),
    MAX,
  );
  I.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  I.frustumCulled = false;
  I.matrixAutoUpdate = false;
  I.renderOrder = 6;
  S.add(I);
};
/* la intensidad de los faroles de un carro: 0 apagado, 1 normal, 2 frenando */
export const colorCola = (m, fr) => {
  const o = TH.night || TH.llu ? 1.35 : 0.85;
  for (const s of m.stop) s.material.color.setRGB(fr ? 3.4 : o, 0, fr ? 0.05 : 0.015);
  m.fr = !!fr;
};
const focos = (m) =>
  (m.colas = m.stop.map((s) => {
    const g = s.geometry;
    g.computeBoundingBox();
    return g.boundingBox.getCenter(new T.Vector3());
  }));
const p = new T.Vector3(),
  at = new T.Vector3(),
  e = new T.Vector3(),
  m4 = new T.Matrix4(),
  llano = new T.Quaternion(),
  acostado = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2),
  color = new T.Color();
export const resplandores = (carros) => {
  if (!I) armar();
  let n = 0;
  const pon = (q, x, y, k) => {
    if (n >= MAX || k < 0.02) return;
    I.setMatrixAt(n, m4.compose(p, q, e.set(x, y, 1)));
    I.setColorAt(n++, color.setRGB(k, k * 0.02, k * 0.03));
  };
  const oscuro = TH.night || TH.llu,
    dentro = esPov();
  for (const m of carros) {
    if (!m || m.ghost || !m.root.visible || (m.mio && dentro)) continue;
    const L = m.colas || focos(m);
    at.set(0, 0, -1).applyQuaternion(m.root.quaternion); // hacia atrás
    p.copy(cam.position).sub(m.root.position);
    const d = p.length(),
      cara = ss(-0.05, 0.55, p.dot(at) / (d || 1)),
      aire = 1 - clamp((d - S.fog.near) / (S.fog.far - S.fog.near), 0, 1),
      k = cara * (0.25 + 0.75 * aire) * (m.fr ? (oscuro ? 1.5 : 1.3) : oscuro ? 0.5 : 0.16),
      // de lejos el resplandor crece un poco, para que se siga viendo quién frena
      t = (m.fr ? 0.95 : 0.6) * (1 + Math.min(1.6, d * 0.012));
    if (k > 0.02)
      L.forEach((q, i) => {
        if (m.colaRota && m.colaRota[i]) return;
        p.copy(q);
        m.caja.localToWorld(p).addScaledVector(at, 0.06);
        pon(cam.quaternion, i > 1 ? t * 1.3 : t, i > 1 ? t * 0.55 : t, i > 1 ? (m.fr ? k * 0.8 : 0) : k);
      });
    if (TH.night && d < 60) {
      p.copy(m.root.position).addScaledVector(at, 3.1);
      p.y -= CGY - 0.07;
      llano.copy(m.root.quaternion).multiply(acostado);
      pon(llano, 4.2, 3.6, (m.fr ? 0.34 : 0.1) * aire);
    }
  }
  I.count = n;
  I.visible = n > 0;
  if (!n) return;
  I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true;
};
