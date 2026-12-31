import * as T from 'three';
import { EST } from '../nucleo/estado.js';
import { EY } from '../fisica/base.js';
import { PI, abs, clamp, cos, lerp, max, min, sin, ss } from '../nucleo/mate.js';
import { anim } from '../render/escena.js';
import { CB, tabRoto } from './rotura.js';

/* brazos y tablero, solo cuando se ve la cabina */
const _h = new T.Vector3();
const _k = new T.Vector3();
const _u = new T.Vector3();
export const cabina = (m, c, dt) => {
  const g = c.m ? c.m.g : 0;
  if (g !== m.gA) {
    m.gA = g;
    if (m.gA0) m.tP = 0.42;
    m.gA0 = 1;
  }
  m.tP = max(0, (m.tP || 0) - dt);
  const pide = (c.modo === 'manual' && c.emb > 0.55 && c.m.g === 0) || m.tP > 0;
  m.pP = lerp(m.pP || 0, pide ? 1 : 0, min(1, dt * 13));
  for (const q of m.manos) {
    const a = q.e > 0 ? PI / 2 + PI / 2 - 0.28 - 0 : 0.28,
      gz = clamp(m.gv, -1.25, 1.25),
      t = (q.e > 0 ? 0.22 : PI - 0.22) + 0,
      R0 = 0.162;
    const an = t + gz;
    _h.set(cos(an) * R0, sin(an) * R0, -0.01)
      .applyEuler(new T.Euler(m.vol.rotation.x, 0, 0))
      .add(m.vol.position);
    if (q.e < 0 && m.pP > 0.01) {
      _k.set(0, 0.222, 0).applyEuler(m.pal.rotation).add(m.pal.position);
      _h.lerp(_k, m.pP);
    }
    if (q.e < 0) {
      m.fmP = lerp(m.fmP || 0, (c.mn || 0) > 0.5 ? 1 : 0, min(1, dt * 16));
      if (m.fmP > 0.01) {
        _k.set(-0.03, 0.965, 0.075);
        _h.lerp(_k, m.fmP);
      }
    }
    if (q.e > 0) {
      // la izquierda baja a tocar la bocina
      m.boP = lerp(m.boP || 0, EST.boc > 0.12 ? 1 : 0, min(1, dt * 20));
      if (m.boP > 0.01) _h.lerp(_k.copy(m.vol.position).add(_u.set(0.01, 0.012, -0.045)), m.boP);
    }
    {
      const V = m.rot,
        s = V ? ss(0, 0.35, V.susto) * (c.muerto || V.susto > 0.5 ? 1 : 0.35) : 0,
        ca = c.muerto ? ss(1, 2.2, CB.k) : 0;
      if (s > 0 && !ca) {
        _k.set(0.36 + q.e * (0.13 + 0.05 * sin(anim.value * 21)), 1.17 + 0.03 * sin(anim.value * 27 + q.e), 0.23);
        _h.lerp(_k, s * 0.85);
      }
      if (ca) {
        _k.set(0.36 + q.e * 0.17, 0.76, 0.1);
        _h.lerp(_k, ca * (q.e < 0 ? 1 : 0.55));
      }
    }
    q.G.position.copy(_h);
    q.G.rotation.set(m.vol.rotation.x, 0, gz * (q.e < 0 ? 1 - m.pP : 1));
    _u.set(0.36 + q.e * 0.3, 0.74, -0.16)
      .sub(_h)
      .normalize();
    q.br.position.copy(_h).addScaledVector(_u, 0.018);
    q.br.quaternion.setFromUnitVectors(EY, _u);
  }
  m.tT = (m.tT || 0) - dt;
  if (m.tT <= 0 && m.tab) {
    m.tT = 0.05;
    const x = m.tab.g,
      r = clamp((c.rpm || 0) / 8000, 0, 1);
    x.fillStyle = '#07110f';
    x.fillRect(0, 0, 256, 104);
    for (let i = 0; i < 24; i++) {
      const u = i / 24,
        on = u < r;
      x.fillStyle = on ? (u > 0.86 ? '#ff3a22' : u > 0.72 ? '#ffb02a' : '#7de08a') : '#1c2b27';
      x.fillRect(10 + i * 9.9, 8 + 10 * (1 - u), 7.6, 20 - 6 * (1 - u));
    }
    x.fillStyle = '#fff3da';
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    x.font = '900 62px Kanit,Arial';
    x.fillText(g === 0 ? 'N' : g < 0 ? 'R' : g, 128, 94);
    x.textAlign = 'left';
    x.font = '700 36px Kanit,Arial';
    x.fillText(Math.round(abs(c.v) * 3.6), 12, 82);
    x.font = '500 14px Kanit,Arial';
    x.fillText('km/h', 12, 99);
    x.textAlign = 'right';
    x.font = '700 30px Kanit,Arial';
    x.fillText((Math.round((c.rpm || 0) / 100) / 10).toFixed(1), 246, 80);
    x.font = '500 14px Kanit,Arial';
    x.fillText('x1000 rpm', 246, 98);
    // testigos: freno de mano y cambio de luces
    const tes = (t, c, y) => {
      x.fillStyle = c;
      x.fillRect(172, y, 24, 20);
      x.fillStyle = '#07110f';
      x.textAlign = 'center';
      x.font = '900 16px Kanit,Arial';
      x.fillText(t, 184, y + 16);
    };
    if ((c.mn || 0) > 0.5) tes('P', '#ff3a22', 40);
    if (EST.boc > 0) tes('L', '#6fb6ff', 66);
    if (r > 0.86 && ((performance.now() / 70) | 0) % 2) {
      x.strokeStyle = '#ff3a22';
      x.lineWidth = 6;
      x.strokeRect(3, 3, 250, 98);
    }
    tabRoto(m, x);
    m.tab.t.needsUpdate = true;
  }
};
