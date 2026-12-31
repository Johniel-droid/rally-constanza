import { pisoEn } from '../pistas/piso.js';
import * as T from 'three';
import { esPov } from './vista.js';
import { CV } from '../datos/ajustes.js';
import { EY } from '../fisica/base.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, ang, atan2, calm, clamp, cos, exp, lerp, max, min, sin, ss, vn } from '../nucleo/mate.js';
import { H, TH, at, chA, ground } from '../pistas/pista.js';
import { anim, cam } from '../render/escena.js';
import { pt, vG } from '../render/particulas.js';
import { CB } from '../vehiculos/rotura.js';

export const sd = new T.Vector3();
export const lx = new T.Vector3();
export const ly = new T.Vector3();
/* CÁMARA. Un brazo con resorte sigue la dirección en que te mueves, no la trompa: así se ve el derrape. */
export const lk = new T.Vector3();
const mir = new T.Vector3();
const QY = new T.Quaternion().setFromAxisAngle(EY, PI);
const qc = new T.Quaternion();
const qp = new T.Quaternion();
const EX = new T.Vector3(1, 0, 0);
const _eu = new T.Euler();
const _cb = new T.Vector3();
let cL = 0;
let cVa = null;
export let cAc = 0;
let cQ = 0;
let cY = 0;
let cD = 6;
let cS = 0;
let cM = 0;
let hY = 0; // altura de la cabeza: baja al caer y flota en los badenes
let hV = 0;
let vyA = 0;
const temblor = () => {
  const q = EST.shake * CV.vib * 2,
    t0 = anim.value * 19;
  return calm || q < 0.002 ? [0, 0, 0] : [(vn(t0, 1) - 0.5) * q, (vn(t0, 7) - 0.5) * q, (vn(t0 * 0.8, 13) - 0.5) * q];
};
export function placeCam(k, dt = 1) {
  const ya = k === 1,
    am = EST.b.air ? 0 : at(chA, EST.b.s) * min(1, EST.b.v / 14);
  if (EST.state === 'run')
    EST.shake = max(
      EST.shake,
      am * 0.05,
      EST.b.air ? 0 : 0.018 * ss(17, 37, EST.b.v) * (0.6 + 0.4 * min(1.4, pisoEn(EST.b.s, EST.b.d).bac)),
    );
  const w = temblor(),
    f = (q) => (ya ? 1 : 1 - exp(-q * dt)),
    atras = !!keys.back;
  if (esPov() || (EST.state === 'menu' && EST.camM > 1)) {
    const cab = EST.camM === 2,
      nu = ya || cam.pov !== EST.camM;
    // cabeza del piloto: se carga hacia afuera en la curva, se va adelante al frenar y mira hacia donde sigue el camino
    const a = nu ? 0 : EST.b.acc || 0,
      lat = (EST.b.A ? EST.b.A.y : 0) * max(0, EST.b.v);
    cVa = EST.b.v;
    cAc = nu ? 0 : lerp(cAc, a, f(6));
    cL = nu ? 0 : lerp(cL, clamp(lat, -14, 14), f(5));
    {
      // la cabeza pesa: la aceleración vertical del carro la mueve con un resorte bien amortiguado
      const vy = EST.b.V ? EST.b.V.y : 0,
        ay = nu || dt <= 0 ? 0 : clamp((vy - vyA) / max(dt, 0.004), -45, 45),
        h = min(dt, 0.03);
      vyA = vy;
      if (nu) hY = hV = 0;
      hV += (-hY * 210 - hV * 19 - ay * (calm ? 0.04 : 0.14)) * h;
      hY = clamp(hY + hV * h, -0.035, 0.025);
    }
    if (EST.b.moto)
      pt(
        EST.b,
        cab && EST.me.ojo ? EST.me.ojo.x * 1.3 : 0,
        cab ? (EST.me.ojo ? EST.me.ojo.y + 0.03 : 1.74) : 1.36,
        cab ? (EST.me.ojo ? EST.me.ojo.z - 0.02 : 0) : 0.66 - cAc * 0.004,
      );
    else
      pt(
        EST.b,
        (cab ? 0.36 : 0) - cL * (cab ? 0.0042 : 0),
        (cab ? 1.198 + (CV.alt - 1) * 0.09 : 1.2) - abs(cL) * 0.0008 + (cab ? hY : hY * 0.4),
        (cab ? -0.075 - (CV.dist - 1) * 0.22 : 1.0) - cAc * (cab ? 0.005 : 0.003),
      );
    cam.position.copy(vG);
    const vd = EST.b.vel > 6 && EST.b.v > 2 ? ang(atan2(EST.b.vx, EST.b.vz) - EST.b.h) : 0,
      cm = EST.b.v > 3 ? ang(at(H, EST.b.s + 5 + EST.b.v * 0.55) - EST.b.h) : 0,
      m = clamp(vd * 0.55 + clamp(cm, -0.7, 0.7) * 0.3, -0.42, 0.42);
    cM = nu ? m : lerp(cM, m, f(4.2));
    qp.copy(EST.b.rQ || EST.b.Q);
    {
      const e = _eu.setFromQuaternion(qp, 'YXZ');
      e.z *= EST.b.moto ? 0.68 : 0.45;
      e.x *= EST.b.moto ? 0.62 : 0.8;
      qp.setFromEuler(e);
    }
    qp.multiply(qc.setFromAxisAngle(EY, cM))
      .multiply(QY)
      .multiply(qc.setFromAxisAngle(EX, (EST.b.moto ? (cab ? -0.33 : -0.16) : cab ? -0.075 : -0.05) + cAc * 0.0022));
    if (!cam.qb) cam.qb = new T.Quaternion();
    if (nu) cam.quaternion.copy(qp);
    else cam.quaternion.copy(cam.qb).slerp(qp, f(cab ? 17 : 20));
    cam.pov = EST.camM;
    cam.rotateZ(w[2] * 0.05 - cL * 0.0011);
    cam.qb.copy(cam.quaternion);
    if (cab || EST.camM === 3) {
      const kz = cab ? 1 : 0.45;
      _cb
        .copy(CB.p)
        .multiplyScalar(kz)
        .applyQuaternion(EST.b.rQ || EST.b.Q);
      cam.position.add(_cb);
      cam.quaternion.multiply(qc.setFromEuler(_eu.set(CB.r.x * kz, CB.r.y * kz, CB.r.z * kz, 'YXZ')));
    }
    cam.position.y += w[1] * 0.12;
    EST.camH = EST.b.h;
    cY = EST.b.y;
    return;
  }
  cam.pov = 0;
  const vd = EST.b.vel > 5 && EST.b.v > 1 ? atan2(EST.b.vx, EST.b.vz) : EST.b.h,
    mez = EST.b.h + clamp(ang(vd - EST.b.h), -1.2, 1.2) * 0.92,
    ade = EST.b.v > 4 ? clamp(ang(at(H, EST.b.s + 4 + EST.b.v * 0.6) - vd), -0.5, 0.5) * 0.16 : 0;
  EST.camH += ang(mez + ade - EST.camH) * f(EST.b.air ? 2.2 : 4.6);
  if (ya) {
    cY = EST.b.y;
    cD = 0;
    cS = EST.cSv = 0;
  }
  cY += clamp(EST.b.y - cY, -9, 9) * f(EST.b.air ? 3 : 6 + EST.b.vel * 0.32);
  cY = clamp(cY, EST.b.y - 2.3, EST.b.y + 0.9);
  EST.cSv += (-cS * 150 - EST.cSv * 17) * min(dt, 0.03);
  cS = clamp(cS + EST.cSv * min(dt, 0.03), -0.5, 0.3);
  const lej = EST.camM === 1,
    vq = ss(9, 35, EST.b.v),
    ac = ya ? 0 : EST.b.acc || 0;
  cVa = EST.b.v;
  cAc = ya ? 0 : lerp(cAc, ac, f(5));
  cQ = ya ? vq : lerp(cQ, vq, f(vq < cQ ? 5 : 2.6));
  const D0 = (lej ? lerp(9.8, 7.4, cQ) : lerp(6.7, 4.75, cQ)) * CV.dist + clamp(cAc * 0.05, -0.5, 0.4);
  cD = ya ? D0 : lerp(cD, D0, f(6));
  const yaw = EST.camH + (atras ? PI : 0),
    sy = sin(yaw),
    cy = cos(yaw),
    x = EST.b.x - sy * cD,
    z = EST.b.z - cy * cD;
  let y = cY + (lej ? lerp(5, 3.3, cQ) : lerp(3.05, 2.0, cQ)) * CV.alt + cS;
  y = max(y, ground(x, z, EST.b.i).y + 1.05);
  for (const u of [0.35, 0.65]) {
    const gx = lerp(EST.b.x, x, u),
      gz = lerp(EST.b.z, z, u),
      g = ground(gx, gz, EST.b.i).y + 0.35,
      base = cY + 1;
    if (lerp(base, y, u) < g) y = base + (g - base) / u;
  }
  EST.camY = ya ? y : lerp(EST.camY, y, f(12 + EST.b.vel * 0.5));
  cam.position.set(x + w[0] * 0.6, EST.camY + w[1], z);
  const F = (1.9 + max(0, EST.b.v) * 0.11) * (atras ? 0.4 : 1),
    sube = clamp(ground(EST.b.x + sy * 9, EST.b.z + cy * 9, EST.b.i).y - EST.b.y, -1.4, 1.4) * 0.32;
  mir.set(
    EST.b.x + sy * F,
    cY + 1.05 + 0.42 * cQ + clamp(cAc * 0.022, -0.3, 0.14) + sube + (EST.b.y - cY) * 0.35,
    EST.b.z + cy * F,
  );
  if (ya) lk.copy(mir);
  else {
    lk.x = mir.x;
    lk.z = mir.z;
    lk.y = lerp(lk.y, mir.y, f(9));
  }
  cam.lookAt(lk);
  EST.cR = lerp(EST.cR, clamp(-(EST.b.A ? EST.b.A.y : 0) * 0.018 * min(1, EST.b.vel / 12), -0.02, 0.02), f(3));
  if (!calm) cam.rotateZ((atras ? 1 : -1) * EST.cR + w[2] * 0.1);
}
