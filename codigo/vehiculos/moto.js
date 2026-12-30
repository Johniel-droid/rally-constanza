import { pisoEn } from '../pistas/piso.js';
import * as T from 'three';
import { sfx } from '../audio/mezcla.js';
import { CGY } from '../fisica/base.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { PI, abs, clamp, lerp, max, min, sin, ss, vn } from '../nucleo/mate.js';
import { ST, TH, at, chA } from '../pistas/pista.js';
import { S, cam, mix } from '../render/escena.js';
import { bola, box, cyl, merge } from '../render/geometria.js';
import { EJE, HAND, rodarM, rqM, tvM } from './modelo_moto.js';
import { PV, gota, limpiarParabrisas, manchar, pintarPB } from './parabrisas.js';

/* dibujo: chasis, piloto que se para en los pedales, saca la pierna y se carga en los saltos */
export const poseMoto = (m, c, fr, dt = 0.016) => {
  m.root.position.copy(c.rP || c.P);
  m.root.position.y -= CGY - 0.02;
  m.root.quaternion.copy(c.rQ || c.Q);
  const v = c.vel || 0,
    down = c.crash > 0,
    ln = c.lean || 0,
    ac = c.acc || 0,
    g = c.gasE || 0,
    su0 = clamp(c.sus[2], -0.08, 0.2),
    air = !!c.air;
  {
    const d2 = min(dt, 0.033) / 2;
    m.sv = m.sv || 0;
    m.svv = m.svv || 0;
    for (let i = 0; i < 2; i++) {
      m.svv += ((su0 - m.sv) * 430 - m.svv * 21) * d2;
      m.sv += m.svv * d2;
    }
    m.sv = clamp(m.sv, -0.11, 0.23);
  }
  m.cab = lerp(m.cab || 0, air || down ? 0 : clamp(-ac * 0.0075, -0.045, 0.085), min(1, dt * 8));
  m.root.quaternion.multiply(rqM.setFromAxisAngle(EJE, m.cab));
  const whe = air || down ? 0 : clamp(g > 0.6 ? ss(3, 8, ac) * 0.3 * (1 - ss(9, 19, v)) : 0, 0, 0.3);
  m.whe = lerp(m.whe || 0, whe, min(1, dt * 7));
  if (m.whe > 0.004) {
    m.root.quaternion.multiply(rqM.setFromAxisAngle(EJE, -m.whe));
    m.root.position.y += 0.72 * sin(m.whe);
  }
  const t0 = (m.tv2 = (m.tv2 || 0) + dt * (9 + v * 0.6)),
    vb = air || !v ? 0 : min(1, v / 20) * (vn(t0, 3) - 0.5) * 0.02;
  m.body.position.y = -m.sv * 0.62 + 0.04 + vb;
  m.fork.rotation.set(0, -(c.giro || 0) * -0.9 + (air ? (c.bd || 0) * 0.6 : 0), m.torc || 0);
  m.front.position.y = 0.36 + m.sv * 0.62 - 0.04;
  m.rear.position.y = 0.36;
  m.front.rotation.x = c.ry[0] % (2 * PI);
  m.rear.rotation.x = c.ry[2] % (2 * PI);
  if (m.rag) {
    rodarM(m, c, dt);
    return;
  }
  const st = air
    ? 1
    : clamp(ss(0.03, 0.09, abs(m.sv - 0.05) * 2) + at(chA, c.s || 0) * 9 + (v < 12 && ac > 3 ? 0.5 : 0), 0, 1);
  m.pie = lerp(m.pie || 0, st, min(1, dt * 6));
  const a = (air ? -0.12 : 0) + clamp(ac * 0.012, -0.16, 0.14) * -1 + m.sv * -0.3;
  m.rider.rotation.set(a, 0, down ? 0 : ln * 0.12);
  tvM.copy(HAND).applyAxisAngle(EJE, a);
  const rz = down ? 0 : -ln * 0.46;
  m.rider.rotation.z = rz;
  m.rider.position.set(
    sin(rz) * HAND.y,
    HAND.y - tvM.y - m.sv * 0.5 + m.pie * 0.11 + (air ? 0.05 : 0),
    HAND.z - tvM.z - (air ? 0.06 : 0) - m.whe * 0.35,
  );
  (m.ojo = m.ojo || new T.Vector3()).copy(m.hd.position).applyEuler(m.rider.rotation).add(m.rider.position);
  m.hd.rotation.set((air ? 0.1 : 0) - m.whe * 0.6, (c.giro || 0) * 0.9, -ln * 0.42);
  const out = !air && !down && v > 4 ? ss(0.32, 0.62, abs(ln)) : 0;
  m.legs.forEach((g2, i) => {
    const e = i ? 1 : -1,
      on = (ln > 0 ? i === 0 : i === 1) ? out : 0;
    g2.k = lerp(g2.k || 0, on, min(1, dt * 9));
    g2.rotation.set(-1.05 * g2.k - m.pie * 0.22 * (1 - g2.k), 0, e * 0.5 * g2.k);
  });
  if (m.luz) m.luz.visible = !!TH.night || !!m.far;
};
/* visor: se ensucia y se moja; el guante lo limpia de una pasada */
export function armarVisor(m) {
  const cv = document.createElement('canvas');
  cv.width = PV.W;
  cv.height = PV.H * 1.5;
  const lo = document.createElement('canvas');
  lo.width = PV.W / 2;
  lo.height = PV.H * 0.75;
  const tx = new T.CanvasTexture(cv);
  tx.encoding = T.sRGBEncoding;
  tx.generateMipmaps = false;
  tx.minFilter = T.LinearFilter;
  const o = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: false, fog: false }),
  );
  o.renderOrder = 20;
  o.frustumCulled = false;
  o.visible = false;
  S.add(o);
  const gu = new T.Mesh(
    merge([
      { c: 0x1b1d20, g: bola(0.07, 0, 0, 0, 1.1, 0.75, 0.8, 10) },
      { c: 0x1b1d20, g: box(0.05, 0.12, 0.05, -0.045, 0.07, 0, 0, 0, 0.25) },
      { c: 0x1b1d20, g: box(0.045, 0.13, 0.05, 0.0, 0.08, 0) },
      { c: 0x1b1d20, g: box(0.045, 0.12, 0.05, 0.045, 0.07, 0, 0, 0, -0.25) },
      { c: sv.c2, g: cyl([0, -0.06, 0], [0.06, -0.42, 0.05], 0.05, 0.075, 10) },
    ]),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  gu.visible = false;
  gu.frustumCulled = false;
  S.add(gu);
  m.gu = gu;
  m.pb = {
    o,
    t: tx,
    cv,
    g: cv.getContext('2d'),
    lo,
    lg: lo.getContext('2d'),
    br: [],
    D: [],
    s: 0,
    an: 0,
    ciclos: 0,
    tT: 0,
    pol: 0,
    col: '',
  };
  limpiarParabrisas(m);
}
export const moverVisor = (m, c, dt, ver) => {
  const q = m.pb;
  if (!q) return;
  const llu = ST.tema === 'lodo',
    nie = ST.tema === 'escarcha',
    v = max(0, c.vel || 0),
    r = Math.random,
    run = EST.state === 'run' || EST.state === 'count';
  if (run) {
    if (llu || nie) {
      let n = dt * (llu ? 16 + v * 2.6 : 4 + v);
      while (n > r() && n > 0) {
        gota(q, r(), r(), llu ? 1.6 + r() * r() * 6 : 1.4 + r() * 2.2, llu ? 1 : 2);
        n--;
      }
    }
    if (!llu && !pisoEn(EST.b.s, EST.b.d).asf && v > 6) motaVisor(q, dt * v * (nie ? 0.0005 : 0.001), r);
    if (llu && v > 8 && r() < dt * 1.6) manchar(m, 2, '#4a2f20');
    q.reloj = (q.reloj || 0) + dt;
    if (llu && q.reloj > 7) {
      q.reloj = 0;
      q.ciclos = 1;
    }
  }
  if (q.ciclos > 0 && q.pas == null && ver) {
    q.pas = 0;
    sfx('goma', { v: 0.18, r: 0.8 });
  }
  if (q.pas != null) {
    const a0 = q.pas;
    q.pas += dt / 0.42;
    const u0 = 1 - ss(0, 1, a0) * 1.25 + 0.1,
      u1 = 1 - ss(0, 1, q.pas) * 1.25 + 0.1,
      g = q.lg,
      w = q.lo.width,
      h = q.lo.height;
    q.muda = 1;
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0,0,0,.9)';
    g.fillRect((1 - u0) * w, h * 0.06, (u0 - u1) * w + 2, h * 0.84);
    g.globalCompositeOperation = 'source-over';
    q.D = q.D.filter((d) => !(1 - d.u <= u0 && 1 - d.u >= u1 && d.v > 0.1 && d.v < 0.95));
    q.ux = 0.5 - u1;
    if (q.pas >= 1) {
      q.pas = null;
      q.ciclos = 0;
      q.s *= 0.2;
    }
  }
  if (!ver) {
    q.o.visible = m.gu.visible = false;
    return;
  }
  const h2 = 2 * Math.tan((cam.fov * PI) / 360) * 0.34;
  q.o.position.copy(cam.position);
  q.o.quaternion.copy(cam.quaternion);
  q.o.translateZ(-0.34);
  q.o.scale.set(h2 * cam.aspect * 1.01, h2 * 1.01, 1);
  m.gu.visible = q.pas != null;
  if (q.pas != null) {
    m.gu.position.copy(cam.position);
    m.gu.quaternion.copy(cam.quaternion);
    m.gu.translateZ(-0.33);
    m.gu.translateX(-q.ux * h2 * cam.aspect);
    m.gu.translateY(-0.04 + sin(q.pas * PI) * 0.03);
    m.gu.rotateZ(0.35);
  }
  pintarPB(q, (v - 9) * 0.012, dt);
};
const motaVisor = (q, k, r) => {
  q.pol += k;
  if (q.pol <= 0.012) return;
  const g = q.lg,
    w = q.lo.width,
    h = q.lo.height;
  g.fillStyle = q.col || (q.col = '#' + mix(TH.dust, 0xd8c0a0, 0.25).convertLinearToSRGB().getHexString());
  q.pol = 0;
  for (let i = 0; i < 20; i++) {
    g.globalAlpha = 0.06 + r() * 0.09;
    const s = 2 + r() * 12;
    g.beginPath();
    g.ellipse(r() * w, r() * h, s, s * 0.8, 0, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 20; i++) {
    g.globalAlpha = 0.35 + r() * 0.4;
    g.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6);
  }
  g.globalAlpha = 1;
  q.s = min(1, q.s + 0.012);
  q.muda = 1;
  if (q.s > 0.42) q.ciclos = 1;
};
