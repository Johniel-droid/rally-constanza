import * as T from 'three';
import { CGY, RPS, espejo, suelo } from '../fisica/base.js';
import { EST } from '../nucleo/estado.js';
import { clamp, exp, max, min } from '../nucleo/mate.js';
import { reparar } from '../vehiculos/taller.js';
import { oir } from './bocina.js';
import { leDi, usarOtro } from './habilidades.js';
import { DU, de } from './mesa.js';

/* ═════════ DÓNDE ESTÁ CADA QUIEN ═════════
   De los demás llega dónde estaban hace un instante; con su velocidad y su giro se calcula dónde están ahora, y las
   diferencias se reparten en unos cuadros para que no salten. */
/* ── mi posición ── */
const F = 23;
const vista = new DataView(new ArrayBuffer(11 + F * 4));
let mandada = 0;
let cuando = 0; // a qué hora corresponde la posición que tengo: la del cuadro anterior
const V_ = new T.Vector3();
const manda = () => {
  const c = EST.b,
    s = DU.sala,
    hoy = performance.now();
  // directo 30 veces por segundo; por los servidores la sala manda menos
  if (hoy - mandada < 31) return;
  mandada = hoy;
  vista.setUint8(0, DU.cor & 255);
  vista.setUint8(
    1,
    (c.air ? 1 : 0) |
      (c.muerto ? 2 : 0) |
      (c.fre ? 8 : 0) |
      (EST.boc > 0 ? 16 : 0) |
      (c.esc > 0 ? 4 : 0) |
      (c.tro > 0 ? 128 : 0) |
      (EST.repN & 1 ? 32 : 0) |
      (c.fant > 0 ? 64 : 0),
  );
  vista.setInt8(2, c.m.g);
  vista.setFloat64(3, cuando);
  const l = [c.P.x, c.P.y, c.P.z, c.V.x, c.V.y, c.V.z, c.Q.x, c.Q.y, c.Q.z, c.Q.w, c.A.x, c.A.y, c.A.z];
  l.push(c.giro, c.gasE || 0, c.m.we * RPS, c.slip || 0, c.sus[0], c.sus[2], c.acc || 0, c.bd || 0, c.ry[0], c.dn.tot);
  l.forEach((x, i) => vista.setFloat32(11 + i * 4, x));
  s.foto(new Uint8Array(vista.buffer.slice(0)));
};

/* ── la de los demás ── de cada uno: u, lo último que llegó; previa, con qué se dibujaba; eP y eQ, lo que falta corregir */
const movs = new Map();
const mov = (y) => {
  if (!movs.has(y))
    movs.set(y, { u: null, nueva: false, previa: null, eP: new T.Vector3(), eQ: new T.Quaternion(), gol: 0, hab: 0 });
  return movs.get(y);
};
export const olvidaMovs = (y) => (y ? movs.delete(y) : movs.clear());
export const llegaFoto = (p, v) => {
  if (v.byteLength !== 11 + F * 4) return;
  const l = [];
  for (let i = 0; i < F; i++) l.push(v.getFloat32(11 + i * 4));
  const T0 = v.getFloat64(3);
  if (!l.every((x) => Number.isFinite(x) && Math.abs(x) < 1e6) || !Number.isFinite(T0)) return;
  const f = mov(p.yo);
  if (f.u && f.u.n === v.getUint8(0) && T0 <= f.u.T) return;
  const Q = new T.Quaternion(l[6], l[7], l[8], l[9]);
  if (Q.length() < 0.5) return;
  f.u = {
    n: v.getUint8(0),
    f: v.getUint8(1),
    g: clamp(v.getInt8(2), -1, 5),
    T: T0,
    P: new T.Vector3(l[0], l[1], l[2]),
    V: new T.Vector3(l[3], l[4], l[5]).clampLength(0, 90),
    Q: Q.normalize(),
    A: new T.Vector3(l[10], l[11], l[12]).clampLength(0, 12),
    l,
  };
  f.nueva = true;
};
/* dónde está ahora, según lo último que se supo */
const EYE = new T.Vector3(0, 1, 0);
const giro = new T.Quaternion();
const calcula = (u, dt, P, Q) => {
  // el recorrido se curva con el giro que llevaba
  V_.copy(u.V).applyQuaternion(giro.setFromAxisAngle(EYE, u.A.y * dt * 0.5));
  P.copy(u.P).addScaledVector(V_, dt);
  if (u.f & 1) P.y -= 4.905 * dt * dt;
  const w = u.A.length();
  Q.copy(u.Q);
  if (w > 0.02) Q.premultiply(giro.setFromAxisAngle(V_.copy(u.A).divideScalar(w), w * dt));
  return P;
};
const pP = new T.Vector3();
const pQ = new T.Quaternion();
const UNO = new T.Quaternion();
const ADELANTO = 0.45; // s; más allá sería inventar
/* al empezar cada cuadro */
export const mueveAmigos = (dt) => {
  if (!DU.sala) return;
  if (cuando && (EST.state === 'run' || EST.state === 'count' || EST.state === 'done')) manda();
  cuando = DU.sala.ahora();
  EST.riv.forEach((q, i) => q.red && mueve(q, EST.rm[i], dt));
};
const mueve = (q, modelo, dt) => {
  const f = mov(q.de),
    u = f.u;
  if (!u || u.n !== (DU.cor & 255)) {
    q.viejo = true;
    return;
  }
  const edad = (cuando - u.T) / 1000,
    ad = clamp(edad, 0, ADELANTO);
  q.edad = edad;
  q.viejo = edad > 0.7;
  calcula(u, ad, pP, pQ);
  if (f.nueva) {
    f.nueva = false;
    if (f.previa && f.previa.n === u.n) {
      // lo que se estaba dibujando menos lo que ahora se sabe: se va corrigiendo en unos cuadros
      f.eP.copy(q.P).sub(pP);
      f.eQ.copy(q.Q).multiply(giro.copy(pQ).invert());
      if (f.eP.length() > 7) {
        f.eP.set(0, 0, 0);
        f.eQ.copy(UNO);
      }
    } else {
      f.eP.set(0, 0, 0);
      f.eQ.copy(UNO);
    }
    f.previa = u;
  }
  const k = 1 - exp(-7 * dt);
  f.eP.multiplyScalar(1 - k);
  f.eQ.slerp(UNO, min(1, k * 1.4));
  q.P.copy(pP).add(f.eP);
  q.Q.copy(f.eQ).multiply(pQ).normalize();
  const g = suelo(q.P.x, q.P.z, q.i),
    aire = !!(u.f & 1);
  // en el suelo no se hunde ni flota aunque el cálculo se adelante en una loma
  if (!aire) {
    const g0 = suelo(u.P.x, u.P.z, q.i).y;
    q.P.y = g.y + clamp(u.P.y - g0, -0.3, 1.6);
  } else q.P.y = max(q.P.y, g.y + CGY - 0.2);
  q.i = g.i;
  q.s = g.s;
  q.d = g.d;
  q.V.copy(u.V);
  if (edad > ADELANTO) q.V.multiplyScalar(0);
  q.A.copy(u.A);
  const l = u.l;
  q.air = aire;
  q.giro = clamp(l[13], -1, 1);
  q.gasE = clamp(l[14], 0, 1);
  q.m.we = clamp(l[15], 0, 14000) / RPS;
  q.m.g = u.g;
  q.slip = clamp(l[16], 0, 12);
  for (let i = 0; i < 4; i++) q.sus[i] = clamp(l[i < 2 ? 17 : 18], -0.3, 0.4);
  q.acc = clamp(l[19], -20, 20);
  q.bd = clamp(l[20], -2, 2);
  q.fre = u.f & 8 ? 1 : 0;
  if (u.f & 16 && !q.toca) oir(q, (EST.rm[EST.riv.indexOf(q)] || {}).mod);
  q.toca = u.f & 16;
  if (!(u.f & 4) && q.esc < 6) q.esc = 0;
  if (u.f & 128 && !q.dabaV) {
    q.tro = q.troT = 1.1;
    q.troL = 1.5;
    leDi(q);
  }
  q.dabaV = u.f & 128;
  q.fant = u.f & 64 ? 1 : 0;
  const w = q.V.length() / 0.32;
  for (let i = 0; i < 4; i++) q.ry[i] += w * dt;
  if (u.f & 2 && !q.muerto) {
    q.muerto = { tipo: '', kmh: 0 };
    q.dn.motor = 0.7;
  }
  // quedó fuera pero reparó y siguió, o reparó en plena carrera
  if (q.muerto && !(u.f & 2)) {
    q.muerto = null;
    q.ido = 0;
  }
  if ((u.f & 32) !== (q.rep || 0)) {
    q.rep = u.f & 32;
    q.dn = { motor: 0, dir: 0, tot: 0 };
    if (modelo) {
      reparar(modelo);
      modelo.fat = 0;
    }
  }
  if (q.muerto) q.ido = (q.ido || 0) + dt;
  espejo(q);
  q.vuelve = q.P.clone();
  const o = de(q.de);
  if (o)
    for (const h of o.hs)
      if (h.i > f.hab) {
        f.hab = h.i;
        if (h.n === DU.cor) usarOtro(q, h, (DU.sala.ahora() - h.T) / 1000);
      }
  if (o)
    for (const h of o.gs)
      if (h.i > f.gol) {
        f.gol = h.i;
        if (h.n === DU.cor)
          q.golpes.push({
            p: h.p.clone(),
            n: h.q.clone(),
            sev: h.sev,
            vi: h.vi,
            tipo: h.tipo,
            rueda: h.rueda,
            fuera: h.fuera,
          });
      }
};
/* un choque de este lado empuja a mi carro; al del otro lo mueve él */
export const fija = (q) => {
  if (!q.vuelve) return;
  q.P.copy(q.vuelve);
  const u = mov(q.de).u;
  if (u) {
    q.V.copy(q.edad > ADELANTO ? V_.set(0, 0, 0) : u.V);
    q.A.copy(u.A);
  }
};
