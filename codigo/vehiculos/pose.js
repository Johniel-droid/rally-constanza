import { pisoEn } from '../pistas/piso.js';
import { CGY, RR, RU, SUSP } from '../fisica/base.js';
import { PI, clamp, lerp, min, vn } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { poseMoto } from './moto.js';

/* coloca el modelo según la física */
export const pose = (m, c, fr, dt = 0.016) => {
  if (m.moto) return poseMoto(m, c, fr, dt);
  m.root.position.copy(c.rP || c.P);
  m.root.quaternion.copy(c.rQ || c.Q);
  {
    const v = c.vel || 0,
      t = (m.tv = (m.tv || 0) + dt * (9 + v * 0.7)),
      q = c.air || !v ? 0 : min(1, v / 22) * (0.3 + 0.7 * min(1.3, pisoEn(c.s, c.d).bac)),
      a = c.acc || 0;
    m.ac = lerp(m.ac || 0, a, min(1, dt * 9));
    m.caja.position.y = -CGY + (vn(t, 3) - 0.5) * 0.007 * q;
    m.caja.rotation.set(-m.ac * 0.0042 + (vn(t * 0.9, 11) - 0.5) * 0.0028 * q, 0, (vn(t * 0.8, 23) - 0.5) * 0.004 * q);
  }
  m.rus.forEach((r, i) => {
    const s = clamp(c.sus[i], -0.1, 0.27);
    m.susv = m.susv || [0.1, 0.1, 0.1, 0.1];
    m.susv[i] = lerp(m.susv[i], s, min(1, dt * 30));
    r.G.position.set(RU[i][0] * 1.0, RU[i][1] + CGY - (SUSP - m.susv[i]) + RR, RU[i][2]);
    r.G.rotation.y = i < 2 ? c.giro : 0;
    r.G.rotation.z = m.chueca && m.chueca[i] ? 0.2 * (i % 2 ? 1 : -1) : 0;
    r.Gi.rotation.x = c.ry[i] % (2 * PI);
  });
  {
    const st = c.st != null ? c.st : -c.giro * 2.4;
    m.gv = lerp(m.gv || 0, clamp(st, -1, 1) * 1.95, min(1, dt * 16));
    m.vol.rotation.z = m.gv;
  } // positivo = derecha, visto por el piloto
  const g = c.m ? c.m.g : c.g || 1,
    [gx, gz] = [
      [0, 0],
      [0.0, 0],
      [1, 1],
      [1, -1],
      [0, 1],
      [0, -1],
      [-1, 1],
    ][g + 1] || [0, 0];
  if (g === -1) m.pal.rotation.set(-0.34, 0, 0.3);
  else {
    m.pal.rotation.x = lerp(m.pal.rotation.x, gz * 0.3, min(1, dt * 16));
    m.pal.rotation.z = lerp(m.pal.rotation.z, -gx * 0.26, min(1, dt * 16));
  }
  m.stop.forEach((s) => s.material.color.setRGB(fr ? 3.2 : 0.5, fr ? 0.12 : 0.02, fr ? 0.08 : 0.02));
  m.pod.visible = (!!TH.night || !!m.far) && !m.ghost;
};
