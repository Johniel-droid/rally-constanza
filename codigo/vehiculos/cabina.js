import * as T from 'three';
import { EST } from '../nucleo/estado.js';
import { EY } from '../fisica/base.js';
import { PI, abs, clamp, cos, lerp, max, min, sin, ss } from '../nucleo/mate.js';
import { anim } from '../render/escena.js';
import { START } from '../pistas/pista.js';
import { CB, tabRoto } from './rotura.js';

/* ── los relojes ── tres maneras de decir lo mismo: velocidad, vueltas y marcha */
const fondo = (x, c) => {
  x.fillStyle = c;
  x.fillRect(0, 0, 256, 104);
};
const marcha = (g) => (g === 0 ? 'N' : g < 0 ? 'R' : g);
const agujas = (x, r, kmh, g) => {
  fondo(x, '#0b0d0e');
  for (const [cx, n, paso, val, u, rojo] of [
    [64, 8, 1, r, 'x1000', 6.9],
    [192, 9, 20, kmh / 180, 'km/h', 99],
  ]) {
    x.fillStyle = '#15181a';
    x.beginPath();
    x.arc(cx, 52, 48, 0, 7);
    x.fill();
    const an = (t) => PI * 0.78 + t * PI * 1.44;
    for (let i = 0; i <= n * 2; i++) {
      const a = an(i / (n * 2)),
        gr = i % 2 === 0;
      x.strokeStyle = (i / 2) * paso >= rojo ? '#ff4a2e' : '#f4efe2';
      x.lineWidth = gr ? 2.4 : 1.2;
      x.beginPath();
      x.moveTo(cx + cos(a) * 45, 52 + sin(a) * 45);
      x.lineTo(cx + cos(a) * (gr ? 37 : 40), 52 + sin(a) * (gr ? 37 : 40));
      x.stroke();
      if (gr && (paso === 1 || i % 4 === 0)) {
        x.fillStyle = (i / 2) * paso >= rojo ? '#ff4a2e' : '#f4efe2';
        x.font = '700 11px Kanit,Arial';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText((i / 2) * paso, cx + cos(a) * 28, 53 + sin(a) * 28);
      }
    }
    x.textBaseline = 'middle';
    x.textAlign = 'center';
    x.fillStyle = '#a9b1b6';
    x.font = '500 9px Kanit,Arial';
    x.fillText(u, cx, 70);
    const a = an(min(1, val));
    x.strokeStyle = '#ff5a26';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(cx - cos(a) * 9, 52 - sin(a) * 9);
    x.lineTo(cx + cos(a) * 39, 52 + sin(a) * 39);
    x.stroke();
    x.fillStyle = '#2b2f33';
    x.beginPath();
    x.arc(cx, 52, 6, 0, 7);
    x.fill();
  }
  x.fillStyle = '#ffc46b';
  x.font = '900 22px Kanit,Arial';
  x.fillText(marcha(g), 128, 88);
};
const pantalla = (x, r, kmh, g, c) => {
  fondo(x, '#07110f');
  for (let i = 0; i < 24; i++) {
    const u = i / 24,
      on = u < r;
    x.fillStyle = on ? (u > 0.86 ? '#ff3a22' : u > 0.72 ? '#ffb02a' : '#7de08a') : '#1c2b27';
    x.fillRect(10 + i * 9.9, 4 + 7 * (1 - u), 7.6, 14 - 4 * (1 - u));
  }
  x.fillStyle = '#fff3da';
  x.textBaseline = 'alphabetic';
  x.textAlign = 'center';
  x.font = '900 56px Kanit,Arial';
  x.fillText(marcha(g), 128, 68);
  x.textAlign = 'left';
  x.font = '700 36px Kanit,Arial';
  x.fillText(Math.round(kmh), 12, 52);
  x.font = '500 14px Kanit,Arial';
  x.fillText('km/h', 12, 68);
  x.textAlign = 'right';
  x.font = '700 30px Kanit,Arial';
  x.fillText((Math.round((c.rpm || 0) / 100) / 10).toFixed(1), 246, 50);
  x.font = '500 14px Kanit,Arial';
  x.fillText('x1000 rpm', 246, 68);
};
/* los de colores de los ochenta: la cifra grande y las vueltas en una curva de barras que sube */
const numeros = (x, r, kmh, g) => {
  fondo(x, '#0c0705');
  for (let i = 0; i < 30; i++) {
    const u = i / 30,
      h = 6 + 20 * u * u;
    x.fillStyle = u < r ? (u > 0.84 ? '#ff3a22' : u > 0.55 ? '#ffb02a' : '#4fe0c0') : '#26170f';
    x.fillRect(10 + i * 7.9, 29 - h, 6, h);
  }
  x.textBaseline = 'alphabetic';
  x.textAlign = 'left';
  x.fillStyle = '#ff8a2a';
  x.font = '900 46px Kanit,Arial';
  x.fillText(Math.round(kmh), 12, 69);
  x.font = '700 13px Kanit,Arial';
  x.fillText('km/h', 98, 69);
  x.fillStyle = '#4fe0c0';
  x.font = '900 44px Kanit,Arial';
  x.textAlign = 'right';
  x.fillText(marcha(g), 244, 69);
};
/* una barra de luces de lado a lado y la marcha enorme, como en las pantallas de competencia */
const barra = (x, r, kmh, g) => {
  fondo(x, '#05070a');
  for (let i = 0; i < 16; i++) {
    const u = i / 16,
      on = u < (r - 0.35) / 0.55;
    x.fillStyle = on ? (i > 12 ? '#3f8fff' : i > 8 ? '#ff3a22' : i > 4 ? '#ffc42a' : '#3ddc6a') : '#171c22';
    x.beginPath();
    x.arc(16 + i * 14.9, 12, 5.6, 0, 7);
    x.fill();
  }
  x.fillStyle = '#10161d';
  x.fillRect(90, 24, 76, 52);
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  x.fillStyle = '#ffffff';
  x.font = '900 58px Kanit,Arial';
  x.fillText(marcha(g), 128, 71);
  x.font = '900 34px Kanit,Arial';
  x.fillText(Math.round(kmh), 46, 58);
  x.fillText(Math.round(r * 80) / 10, 210, 58);
  x.fillStyle = '#7f8b96';
  x.font = '700 12px Kanit,Arial';
  x.fillText('km/h', 46, 73);
  x.fillText('rpm x1000', 210, 73);
};
/* medio círculo que se va llenando, con la velocidad en medio */
const radar = (x, r, kmh, g) => {
  fondo(x, '#08090d');
  const a0 = PI * 1.02,
    a1 = PI * 1.98;
  x.lineWidth = 13;
  x.strokeStyle = '#1b2029';
  x.beginPath();
  x.arc(128, 88, 72, a0, a1);
  x.stroke();
  const q = x.createLinearGradient(50, 0, 206, 0);
  q.addColorStop(0, '#2fd6c4');
  q.addColorStop(0.6, '#f2c21c');
  q.addColorStop(0.85, '#ff3a22');
  x.strokeStyle = q;
  x.beginPath();
  x.arc(128, 88, 72, a0, a0 + (a1 - a0) * max(0.01, min(1, r)));
  x.stroke();
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  x.fillStyle = '#ffffff';
  x.font = '900 44px Kanit,Arial';
  x.fillText(Math.round(kmh), 128, 72);
  x.fillStyle = '#9fb0ba';
  x.font = '700 12px Kanit,Arial';
  x.fillText('km/h', 24, 70);
  x.fillStyle = '#f2c21c';
  x.font = '900 40px Kanit,Arial';
  x.fillText(marcha(g), 232, 70);
};
const RELOJ = { pantalla, agujas, numeros, barra, radar };
/* medidor del copiloto: lo andado desde la salida y lo que falta */
const medidor = (x, c) => {
  x.fillStyle = '#0a1408';
  x.fillRect(0, 108, 256, 52);
  x.textBaseline = 'middle';
  x.fillStyle = '#9df07a';
  x.font = '900 34px Kanit,Arial';
  x.textAlign = 'left';
  x.fillText((max(0, c.s - START) / 1000).toFixed(2), 12, 137);
  x.fillStyle = '#ffc46b';
  x.textAlign = 'right';
  x.fillText((max(0, EST.FIN - c.s) / 1000).toFixed(2), 244, 137);
  x.font = '700 11px Kanit,Arial';
  x.fillText('FALTA', 244, 116);
  x.fillStyle = '#9df07a';
  x.textAlign = 'left';
  x.fillText('ANDADO km', 12, 116);
};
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
  if (m.muneco) {
    // el gallito cuelga de un resorte blando: se va para atrás al acelerar y para afuera en la curva
    const q = (m.mu = m.mu || { x: 0, z: 0, vx: 0, vz: 0 }),
      h = min(dt, 0.03),
      fx = clamp(-(m.ac || 0) * 1.1, -16, 16) + (c.air ? 9 : 0),
      fz = clamp((c.A ? c.A.y : 0) * (c.v || 0) * 1.3, -18, 18);
    q.vx += (-q.x * 240 - q.vx * 4.2 + fx * 4) * h;
    q.vz += (-q.z * 240 - q.vz * 4.2 + fz * 4) * h;
    q.x = clamp(q.x + q.vx * h, -0.6, 0.6);
    q.z = clamp(q.z + q.vz * h, -0.6, 0.6);
    m.muneco.rotation.set(q.x, 0, q.z);
  }
  m.tT = (m.tT || 0) - dt;
  if (m.tT <= 0 && m.tab) {
    m.tT = 0.05;
    const x = m.tab.g,
      r = clamp((c.rpm || 0) / 8000, 0, 1);
    RELOJ[m.tab.tipo](x, r, abs(c.v) * 3.6, g, c);
    medidor(x, c);
    // testigos: freno de mano y cambio de luces
    const tes = (t, c, xt) => {
      x.fillStyle = c;
      x.fillRect(xt, 76, 24, 20);
      x.fillStyle = '#07110f';
      x.textBaseline = 'alphabetic';
      x.textAlign = 'center';
      x.font = '900 16px Kanit,Arial';
      x.fillText(t, xt + 12, 92);
    };
    if ((c.mn || 0) > 0.5) tes('P', '#ff3a22', 100);
    if (EST.boc > 0) tes('L', '#6fb6ff', 132);
    if (r > 0.86 && ((performance.now() / 70) | 0) % 2) {
      x.strokeStyle = '#ff3a22';
      x.lineWidth = 6;
      x.strokeRect(3, 3, 250, 98);
    }
    tabRoto(m, x);
    m.tab.t.needsUpdate = true;
  }
};
