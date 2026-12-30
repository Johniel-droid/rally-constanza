import * as T from 'three';
import { sfx } from '../audio/mezcla.js';
import { _ql } from '../camara/piloto.js';
import { esPov } from '../camara/vista.js';
import { vA } from '../fisica/base.js';
import { O } from '../mundo/bandas.js';
import { EST } from '../nucleo/estado.js';
import { abs, clamp, lerp, max, min, rr, sin } from '../nucleo/mate.js';
import { anim } from '../render/escena.js';
import { fire, pt } from '../render/particulas.js';
import { ESTR, pintarVidrio } from './rotura.js';

const _hz = new T.Vector3(0, 0.93, 0.88);
const _gl = new T.Vector3();
/* el capó se dobla sobre su bisagra: se levanta, rebota y con viento aletea */
export const moverCapo = (m, c, dt) => {
  const p = m.piezas.capo;
  if (!p || !p.on || (!m.capoB && !m.capoA)) return;
  const ob =
    -(EST.camM === 3 && esPov() ? min(0.2, m.capoB) : m.capoB) *
    (1 + 0.05 * sin(anim.value * 23) * min(1, (c.vel || 0) / 18));
  let n = max(1, Math.ceil(dt / 0.008)),
    h = dt / n;
  while (n--) {
    m.capoV += ((ob - m.capoA) * 130 - m.capoV * 9) * h;
    m.capoA += m.capoV * h;
    if (m.capoA < -1.35) {
      m.capoA = -1.35;
      m.capoV *= -0.3;
    }
    if (m.capoA > 0) {
      m.capoA = 0;
      m.capoV *= -0.25;
    }
  }
  p.G.rotation.x = m.capoA;
  p.G.position.copy(_hz).sub(vA.copy(_hz).applyAxisAngle(EX2, m.capoA));
};
const EX2 = new T.Vector3(1, 0, 0);
export const animarRotura = (m, c, dt) => {
  const V = m.rot;
  if (!V) return;
  for (const p of V.p)
    if (p.vivo > 0) {
      p.vivo -= dt;
      for (const e of p.E) e.t += dt;
      pintarVidrio(p);
    }
  m.In.position.set(0, -0.012 * V.hund, -0.07 * V.hund);
  m.In.rotation.set(0.012 * V.hund, 0, -0.02 * V.hund);
  m.vol.rotation.y = 0.2 * V.hund * (c.muerto ? 1 : 0.4);
  V.susto = max(0, V.susto - dt);
  _gl.set(0, -9.81, 0).applyQuaternion(_ql.copy(c.Q).conjugate());
  if (V.S.length) {
    let mv = false;
    V.S.forEach((s, i) => {
      if (!s.y) {
        mv = true;
        s.v.addScaledVector(_gl, dt);
        s.p.addScaledVector(s.v, dt);
        s.q.multiply(_ql.set(s.w.x * dt * 0.5, s.w.y * dt * 0.5, s.w.z * dt * 0.5, 1).normalize());
        const te = s.p.z > 0.5 ? 0.965 : s.p.z > 0.02 && s.p.z < 0.3 && abs(s.p.x) < 0.2 ? 0.7 : 0.47;
        if (s.p.y < te) {
          s.p.y = te;
          if (abs(s.v.y) < 0.5) s.y = 1;
          s.v.y *= -0.32;
          s.v.x *= 0.55;
          s.v.z *= 0.55;
          s.w.multiplyScalar(0.5);
        }
        if (s.p.z > 0.86) {
          s.p.z = 0.86;
          s.v.z *= -0.3;
        }
        if (abs(s.p.x) > 0.68) {
          s.p.x = 0.68 * Math.sign(s.p.x);
          s.v.x *= -0.3;
        }
      }
      O.position.copy(s.p);
      O.quaternion.copy(s.q);
      O.scale.setScalar(s.k);
      O.updateMatrix();
      V.es.setMatrixAt(i, O.matrix);
    });
    for (let i = V.S.length; i < ESTR; i++) {
      O.scale.setScalar(0);
      O.updateMatrix();
      V.es.setMatrixAt(i, O.matrix);
    }
    if (mv || !V.li) {
      V.es.instanceMatrix.needsUpdate = true;
      V.li = 1;
    }
    O.rotation.set(0, 0, 0);
  }
  // espejo
  if (V.eCae && V.eT < 3) {
    V.eT += dt;
    if (V.eT < 0.7) {
      V.esp.rotation.z = lerp(V.esp.rotation.z, 1.15, min(1, dt * 9));
      V.esp.rotation.x += sin(V.eT * 40) * 0.05;
    } else if (V.esp.position.y > 0.99) {
      V.eC = (V.eC || 0) - 9.81 * dt;
      V.esp.position.y += V.eC * dt;
      V.esp.position.z += 0.5 * dt;
      V.esp.rotation.x += 5 * dt;
      if (V.esp.position.y <= 0.99) {
        V.esp.position.y = 0.99;
        V.esp.rotation.set(-1.3, 0.3, 0.5);
        V.eT = 3;
        V.eC = 0;
        sfx('chapa', { v: 0.25, r: 1.8 });
      }
    }
  } else if (!V.eCae && (V.eA || V.eV)) {
    V.eV += (-V.eA * 210 - V.eV * 3.2) * dt;
    V.eA += V.eV * dt;
    V.esp.rotation.z = clamp(V.eA, -0.7, 0.7);
    if (abs(V.eA) + abs(V.eV) * 0.05 < 0.002) V.eA = V.eV = 0;
  }
  if (V.lV && V.lib.position.y > 0.47) {
    const p = V.lib.position;
    V.lV.addScaledVector(_gl, dt);
    p.addScaledVector(V.lV, dt);
    V.lib.rotation.x += V.lW.x * dt;
    V.lib.rotation.y += V.lW.y * dt;
    V.lib.rotation.z += V.lW.z * dt;
    if (p.z > 0.72) {
      p.z = 0.72;
      V.lV.z *= -0.25;
    }
    if (p.z > 0.5 && p.y < 0.985) {
      p.y = 0.985;
      V.lV.multiplyScalar(0.3);
      V.lV.y = 0;
      V.lib.rotation.set(0.1, V.lib.rotation.y, 0.12);
      if (V.lV.length() < 0.2) {
        V.lV.set(0, 0, 0);
      }
    }
    p.x = clamp(p.x, -0.6, 0.6);
  }
  // testigos y chispas del tablero
  if (V.falla > 0.05) {
    V.fT = (V.fT || 0) + dt;
    const vivo = V.apag < 2.6;
    V.te.forEach((o, i) => (o.visible = vivo && i < 1 + V.falla * 4 && sin(V.fT * (9 + i * 2.3) + i) > -0.2));
    if (c.muerto) {
      V.apag += dt;
      if (Math.random() < dt * (V.apag < 1.8 ? 9 : 1.6)) {
        const w = pt(c, 0.25 - Math.random() * 0.7, 0.9, 0.6);
        for (let k = 0; k < 4; k++)
          fire.add(
            w.x,
            w.y,
            w.z,
            c.vx + rr(1.6),
            0.5 + Math.random() * 1.4,
            c.vz + rr(1.6),
            0.14 + Math.random() * 0.2,
            0xffd080,
            0.022,
            0.006,
          );
        if (Math.random() < 0.3) sfx('rasca', { v: 0.12, r: 2.4 });
      }
    }
  }
};
