import * as T from 'three';
import { MOTOS } from '../datos/vehiculos.js';
import { CGY, DANO, DT, RPS, espejo, guiar, recolocar, suelo, vB } from './base.js';
import { EST } from '../nucleo/estado.js';
import { abs, ang, atan2, clamp, cos, exp, floor, hypot, lerp, max, min, rr, sin, ss, vn } from '../nucleo/mate.js';
import { agarre, rinde } from '../pistas/piso.js';
import { H, K, ST, at, berma, hole, near, obstacles, riel, terr } from '../pistas/pista.js';

/* FÍSICA DE LA MOTO. Dos ruedas sobre el relieve real: la suspensión sigue el suelo y, cuando el suelo cae más rápido que la moto,
   despega. En el aire, el gas levanta la trompa y el freno la baja. Hay que caer con la moto alineada al suelo. */
const TOPE = [0, 9.5, 15.5, 22.5, 29.5, 37.5];
export const RMX = 11000;
export const marchaM = (c, dg) => {
  const g = c.m.g + dg;
  if (g < 0 || g > 5 || c.cd > 0) return false;
  if (c.modo !== 'manual' && dg < 0 && g > 0 && c.vel / TOPE[g] > 1.12) {
    c.ev2 = 'pasada';
    return false;
  }
  if (c.modo === 'manual' && c.emb < 0.4 && c.vel > 3 && dg < 0 && c.vel / TOPE[max(1, g)] > 1.2) {
    c.ev2 = 'rasca';
    return false;
  }
  c.m.g = g;
  c.cd = 0.1;
  c.ev2 = dg > 0 ? 'sube' : 'baja';
  return true;
};
const caer = (c, tipo, vi, n) => {
  if (c.cae > 0 || c.muerto || c.red) return;
  c.cae = 2.9;
  c.caidas = (c.caidas || 0) + 1;
  c.cv = { vi, tipo, n: n ? n.clone() : null, ya: 0 };
  c.dn.tot = min(0.9, c.dn.tot + 0.12);
  c.lnC = (c.ln || 0) >= 0 ? 1 : -1;
  if (DANO.real && !c.duro && vi >= 15.5) {
    c.dn.tot = 1;
    c.muerto = { tipo, kmh: Math.round((c.vel || 0) * 3.6) };
    c.m.on = false;
  }
  c.ev = 'golpe';
};
const PM = {};
const _eM = new T.Euler(0, 0, 0, 'YXZ');
export function stepMoto(c, inp) {
  c.ev = null;
  const M = MOTOS[c.mm || 0],
    dg = 9.81;
  let sp = hypot(c.V.x, c.V.z);
  if (c.hd == null) c.hd = c.h;
  if (sp > 0.7) {
    const a = atan2(c.V.x, c.V.z);
    if (abs(ang(a - c.hd)) > 1.6 && (c.vv || 0) > -0.1 && c.hdN !== 1) c.hd = a;
    if ((c.vv || 0) >= 0) c.hd = a;
  }
  c.hdN = 0;
  let vv = (c.vv || 0) < 0 ? -sp : sp;
  const sF = (e) => {
    const x = c.P.x + sin(c.h) * e,
      z = c.P.z + cos(c.h) * e;
    return suelo(x, z, c.i);
  };
  let a = sF(0.74),
    r = sF(-0.74),
    y0 = (a.y + r.y) / 2,
    sl = atan2(a.y - r.y, 1.48),
    dd = (a.d + r.d) / 2;
  c.gT2 = 1;
  c.cd = max(0, c.cd - DT);
  agarre((a.s + r.s) / 2, dd, PM);
  const rin2 = rinde(c, PM),
    kGr = PM.lat * rin2, // para doblar
    kLo = PM.lon * rin2 * 1.12; // para acelerar y frenar
  // ── en el suelo después de una caída
  if (c.cae > 0 || c.muerto) {
    c.cae = max(0, (c.cae || 0) - DT);
    const f = exp(-DT * (c.air ? 0.2 : 2.6));
    vv *= f;
    c.V.x *= f;
    c.V.z *= f;
    c.V.y -= dg * DT;
    c.P.addScaledVector(c.V, DT);
    const n = near(c.P.x, c.P.z, c.i, 16);
    c.i = n.i;
    c.s = n.s;
    c.d = n.d;
    const y1 = terr(c.P.x, c.P.z, n);
    if (c.P.y - CGY < y1) {
      c.P.y = y1 + CGY;
      c.V.y = max(0, -c.V.y * 0.25);
      c.air = false;
    }
    c.ln = lerp(c.ln || 0, c.lnC * 1.42, 1 - exp(-DT * 9));
    c.yp = lerp(c.yp || 0, sl, 1 - exp(-DT * 6));
    c.m.we = lerp(c.m.we, 0, 1 - exp(-DT * 3));
    c.gasE = 0;
    c.slip = c.air ? 0 : min(6, abs(vv) * 0.6);
    c.h += c.lnC * DT * 2.2 * exp(-(2.9 - c.cae) * 2);
    _eM.set(-c.yp, c.h, c.ln);
    c.Q.setFromEuler(_eM);
    c.vv = vv;
    espejo(c);
    c.crash = 1;
    c.volc = 0;
    c.quieto = 0;
    if (c.cae <= 0 && !c.muerto) {
      recolocar(c);
      c.vv = 0;
      c.hd = c.h;
      c.bd = c.mn = c.ln = 0;
      c.ev = 'monta';
    }
    return;
  }
  // ── motor y caja
  let gas = +inp.gas || 0,
    fr = +inp.brake || 0;
  if (inp.quieto) gas = max(gas, 0);
  c.m.on = true;
  if (c.m.g < 1 && c.modo !== 'manual') c.m.g = 1;
  const G0 = max(1, c.m.g),
    em = c.modo === 'manual' ? (c.emb = clamp(+inp.emb || 0, 0, 1)) : 0,
    x = abs(vv) / TOPE[G0],
    suelto = c.m.g === 0 || em > 0.5 || inp.quieto || c.air;
  if (c.modo === 'auto' && !inp.quieto && c.cd <= 0 && !c.air) {
    c.esp = max(0, (c.esp || 0) - DT);
    if (c.esp <= 0) {
      if (x > 0.93 && G0 < 5 && gas > 0.1) {
        marchaM(c, 1);
        c.esp = 0.3;
      } else if (G0 > 1 && vv < TOPE[G0 - 1] * (gas > 0.5 ? 0.8 : 0.62)) {
        marchaM(c, -1);
        c.esp = 0.2;
      }
    }
  }
  const obR = suelto ? 2100 + gas * 7900 : max(1900 + gas * 1500 * (x < 0.3 ? 1 : 0), x * RMX);
  c.m.lim = max(0, c.m.lim - DT);
  if (obR > RMX * 1.03) c.m.lim = 0.05;
  c.m.we += (min(obR, RMX * 1.05) / RPS - c.m.we) * (1 - exp(-DT * (suelto ? 9 : 22)));
  c.gasE = gas;
  const xr = (c.m.we * RPS) / RMX,
    par2 = M.dos
      ? clamp(0.34 + 0.8 * ss(0.38, 0.62, xr) - 0.35 * ss(0.93, 1.05, xr), 0.25, 1.14)
      : clamp(0.62 + 1.05 * xr - 0.95 * xr * xr * xr, 0.25, 1.02),
    emp = suelto || c.cd > 0 || c.m.lim > 0 ? 0 : ((gas * par2 * 17 * 9.5) / (TOPE[G0] + 1.5)) * M.pot * (c.pow || 1);
  if (c.st == null) c.st = 0;
  c.st += ((+inp.steer || 0) - c.st) * (1 - exp(-DT * 10));
  const tira = !!inp.mano && !c.air && vv > 4;
  if (tira && !c.mnA) c.ev2 = c.ev2 || 'mano';
  c.mnA = tira;
  c.mn = c.mn || 0;
  c.mn = tira ? c.mn + (1 - c.mn) * (1 - exp(-DT * 11)) : c.mn * exp(-DT / (gas > 0.3 ? 0.5 : 0.24));
  if (c.mn < 0.004) c.mn = 0;
  const yb = c.P.y - CGY;
  let sus = 0;
  if (!c.air) {
    c.airT = 0;
    const ag = at(hole, c.s) > 0.12 ? 1 : 0;
    if (ag && !c.ag && sp > 5) c.ev = 'agua';
    c.ag = ag;
    let ac =
      min(emp, kLo * 8.6) -
      dg * sin(sl) -
      (0.32 + 0.0027 * vv * vv) * Math.sign(vv) -
      (gas < 0.08 ? 0.9 * Math.sign(vv) : 0) -
      PM.rod * dg * min(1, abs(vv) / 3) * Math.sign(vv) -
      ag * vv * 0.35;
    if (inp.quieto) {
      vv = 0;
      ac = 0;
    } else if (c.rev) {
      if (gas > 0.1) {
        c.rev = false;
      } else ac = fr > 0.1 ? clamp((-1.8 - vv) * 4, -4, 4) : clamp(-vv * 5, -6, 6);
    } else {
      if (fr > 0.05) ac -= vv > 0.25 ? fr * 9.6 * min(1.15, kLo / 1.3) : clamp(vv * 20, -6, 6);
      if (tira) ac -= 3.4 * Math.sign(vv);
      if (fr > 0.5 && abs(vv) < 0.4) {
        c.revT = (c.revT || 0) + DT;
        if (c.revT > 0.45) c.rev = true;
      } else c.revT = 0;
    }
    vv += ac * DT;
    // dirección: el camino, la pierna afuera y la cola suelta con el freno trasero
    const bm = ST.mx ? min(1, berma(c.s, c.d) / 1.1) : 0;
    let L0 = -c.st;
    if (tira && abs(L0) < 0.2 && c.guia) {
      const kk = at(K, c.s + 5 + sp * 0.4);
      if (abs(kk) > 0.014) L0 = Math.sign(kk) * 0.85;
    }
    const L = guiar(c, L0, sp, dg * kGr, inp),
      tope = (dg * kGr * (0.76 + 0.24 * c.mn) * (1 + 0.42 * bm)) / max(sp, 4),
      men = PM.ser * 0.8 * (vn(c.s * 0.13, 5 + (c.lane || 0) * 3) - 0.5) * 2 * ss(5, 14, sp),
      wd = clamp(L * min(sp / (5.4 - 1.6 * c.mn), tope * 1.02) + men, -tope, tope);
    c.wv = (c.wv || 0) + (wd - (c.wv || 0)) * (1 - exp(-DT * 9));
    if (vv < 0) c.wv *= -0.4;
    c.hd += c.wv * DT;
    c.hdN = 1;
    const bd = clamp(L * (0.05 + 0.09 * gas) * ss(5, 14, sp) + L * 0.78 * c.mn * ss(3.5, 8, sp), -0.95, 0.95);
    c.bd = (c.bd || 0) + (bd - (c.bd || 0)) * (1 - exp(-DT * (8 + 6 * c.mn)));
    if (c.mn > 0.3) vv -= vv * abs(c.bd) * 0.55 * DT;
    c.V.x = sin(c.hd) * vv;
    c.V.z = cos(c.hd) * vv;
    c.P.x += c.V.x * DT;
    c.P.z += c.V.z * DT;
    const n = near(c.P.x, c.P.z, c.i, 16);
    c.i = n.i;
    c.s = n.s;
    c.d = n.d;
    c.h = c.hd + c.bd;
    const a1 = sF(0.74),
      r1 = sF(-0.74),
      y1 = (a1.y + r1.y) / 2;
    c.vyG = (c.vyG || 0) + ((y1 - y0) / DT - (c.vyG || 0)) * (1 - exp(-DT * 34));
    const lib = yb + (c.vyS ?? c.vyG) * DT - 0.5 * dg * DT * DT;
    c.vyS = c.vyS ?? c.vyG;
    const bal = c.vyS - dg * DT;
    if (c.vyG < bal - 0.35 && sp > 5 && lib > y1 + 0.004) {
      c.air = true;
      c.airT = 0;
      c.V.y = bal + min(0.7, gas * 0.5);
      c.P.y = max(lib, y1) + CGY;
      c.yr = ((sl - (c.slA ?? sl)) / DT) * 0.0;
      c.yp = sl;
      c.tq = 0;
    } else {
      c.vyS = c.vyG < c.vyS ? max(c.vyG, bal) : c.vyG;
      c.P.y = y1 + CGY;
      c.V.y = c.vyG;
      const pr = c.yq || 0;
      c.yq = pr + (sl - pr) * (1 - exp(-DT * 26));
      c.yp = c.yq;
      c.yr = 0;
      const g2 = clamp((c.vyG - (c.vyA ?? c.vyG)) / DT, -60, 90);
      c.vyA = c.vyG;
      c.sq =
        (c.sq || 0) +
        (clamp(g2 * 0.0024 + 0.05 + (fr > 0.2 ? 0.03 : 0), -0.02, 0.2) - (c.sq || 0)) * (1 - exp(-DT * 16));
    }
    sus = c.sq || 0;
    c.slip = max(0, abs(c.bd) * sp * 0.55 - 0.6) + (gas > 0.8 && sp < 9 ? 1.5 : 0);
    const lnX = Math.atan((-sp * c.wv) / dg),
      lnO = (0.5 + 0.24 * bm) * Math.tanh(lnX / (0.62 + 0.1 * bm));
    c.ln = (c.ln || 0) + (lnO - (c.ln || 0)) * (1 - exp(-DT * 6.5));
  } else {
    c.airT += DT;
    {
      const q = -c.st * 0.2 * M.aire * DT,
        x = c.V.x;
      c.V.x = x * cos(q) + c.V.z * sin(q);
      c.V.z = c.V.z * cos(q) - x * sin(q);
      c.hd += q;
      c.hdN = 1;
    }
    c.V.y -= dg * DT;
    c.P.addScaledVector(c.V, DT);
    const n = near(c.P.x, c.P.z, c.i, 16);
    c.i = n.i;
    c.s = n.s;
    c.d = n.d;
    // apunta la moto hacia donde va a caer; el piloto puede corregir
    const te = clamp((c.P.y - CGY - y0) / max(3, -c.V.y + 4), 0.1, 0.8),
      qx = c.P.x + c.V.x * te,
      qz = c.P.z + c.V.z * te,
      g1 = suelo(qx + sin(c.hd) * 0.8, qz + cos(c.hd) * 0.8, c.i).y,
      g2 = suelo(qx - sin(c.hd) * 0.8, qz - cos(c.hd) * 0.8, c.i).y,
      ob = atan2(g1 - g2, 1.6) + 0.05,
      ay = c.guia == null ? 1 : max(0.25, c.guia);
    const wA =
      (ob - c.yp) * (3.4 * ay + 0.6) * (1 - 0.5 * min(1, gas * 0.6 + fr)) +
      ((gas > 0.6 ? 0.42 : 0) - fr * 2.3) * M.aire +
      (c.hi || 0);
    c.yr = (c.yr || 0) + (wA - (c.yr || 0)) * (1 - exp(-DT * 7));
    c.yp = clamp(c.yp + c.yr * DT, -1.3, 1.3);
    const wh = clamp(-c.st * 0.5 * M.aire, -0.57, 0.57) * ss(0.12, 0.5, c.airT);
    c.bd = (c.bd || 0) + (wh * (c.P.y - CGY - y0 > 1 ? 1 : 0.25) - (c.bd || 0)) * (1 - exp(-DT * 4.5));
    c.h = c.hd + c.bd;
    c.ln = (c.ln || 0) + (clamp(-c.bd * (0.95 + 0.45 * (M.aire - 0.84)), -0.7, 0.7) - (c.ln || 0)) * (1 - exp(-DT * 5));
    sus = -0.05;
    c.slip = 0;
    const a1 = sF(0.74),
      r1 = sF(-0.74),
      y1 = (a1.y + r1.y) / 2,
      s1 = atan2(a1.y - r1.y, 1.48);
    if (c.P.y - CGY <= y1) {
      const vr = vv * Math.tan(s1) - c.V.y,
        df = abs(c.yp - s1);
      c.P.y = y1 + CGY;
      c.air = false;
      c.vyG = c.vyS = c.vyA = vv * Math.tan(s1);
      c.yq = c.yp;
      c.sq = clamp(0.05 + vr * 0.016, 0.05, 0.2);
      const lim = 15 * M.du * (c.duro ? 1.35 : 1);
      if (c.airT > 0.12 && (vr > lim || df > 1.15 || abs(c.bd) > 0.62)) {
        caer(c, 'caida', max(5, vr * 0.8 + df * 4), null);
      } else {
        if (c.airT > 0.33) {
          c.ev = 'cae';
          c.lastAir = c.airT;
          c.hit = vr;
        }
        vv *= 1 - min(0.22, max(0, vr - 4) * 0.03 + df * 0.12);
      }
      c.V.x = sin(c.hd) * vv;
      c.V.z = cos(c.hd) * vv;
      c.airT = 0;
    }
  }
  // ── obstáculos
  const B0 = max(0, floor(c.s / 8) - 1);
  for (let q = B0; q <= B0 + 2; q++)
    for (const o of (EST.obIdx && EST.obIdx[q]) || []) {
      if (o.off) continue;
      const dx = c.P.x - o.x,
        dz = c.P.z - o.z,
        R0 = (o.rr || 0.35) + 0.36,
        d = hypot(dx, dz);
      if (d >= R0 || c.P.y - CGY > o.y + (o.alto || 9)) continue;
      vB.set(dx / (d || 1), 0, dz / (d || 1));
      const vi = -(c.V.x * vB.x + c.V.z * vB.z);
      c.P.x += vB.x * (R0 - d);
      c.P.z += vB.z * (R0 - d);
      if (vi <= 0) continue;
      if (o.k === 'paca') {
        o.off = 1;
        if (o.o) for (const w of obstacles) if (w.o === o.o) w.off = 1;
        o.fly = {
          v: new T.Vector3(-vB.x * vi * 0.8 + rr(2), 2.4 + vi * 0.2, -vB.z * vi * 0.8 + rr(2)),
          w: new T.Vector3(rr(9), rr(5), rr(9)),
          y0: o.y,
        };
        c.pacaG = vi;
        c.V.x *= 0.72;
        c.V.z *= 0.72;
        if (vi > 12.5) caer(c, 'paca', vi * 0.6, vB);
      } else if (vi > (o.k === 'riel' ? 6.5 : 4.6)) caer(c, o.k, vi * (c.duro || 1), vB);
      else {
        c.V.x += vB.x * vi * 1.1;
        c.V.z += vB.z * vi * 1.1;
      }
    }
  if (riel.length && abs(c.d) > 5.2 && abs(c.d) < 7 && !c.air) {
    const e = c.d > 0 ? 1 : -1;
    if (riel[clamp(floor(c.s), 0, EST.N - 1)] & (e > 0 ? 1 : 2)) {
      const h0 = at(H, c.s);
      vB.set(cos(h0) * e, 0, -sin(h0) * e);
      const vi = -(c.V.x * vB.x + c.V.z * vB.z);
      if (vi > 0) {
        c.P.addScaledVector(vB, 0.03);
        c.V.x += vB.x * vi * 1.05;
        c.V.z += vB.z * vi * 1.05;
        c.chispa = max(c.chispa || 0, min(1, sp / 18));
        if (vi > 6.5) caer(c, 'riel', vi, vB);
      }
    }
  }
  vv = Math.sign(vv || 1) * hypot(c.V.x, c.V.z);
  c.vv = abs(vv) < 0.02 ? 0 : vv;
  c.acc = (c.acc || 0) + (clamp((vv - (c.vl0 ?? vv)) / DT, -18, 14) - (c.acc || 0)) * (1 - exp(-DT * 7));
  c.vl0 = vv;
  for (let i = 0; i < 4; i++) {
    c.sus[i] = c.air ? -0.06 : sus;
    c.cont[i] = c.air ? 0 : 1;
    c.ry[i] +=
      (i > 1 && tira ? 0 : (c.air ? max(vv, gas * 20) : vv) / 0.35 + (i > 1 && gas > 0.8 && sp < 9 ? 14 : 0)) * DT;
  }
  c.giro = c.st * -0.35;
  _eM.set(-c.yp, c.h, c.ln || 0);
  c.Q.setFromEuler(_eM);
  c.A.set(0, c.wv || 0, 0);
  c.N4 = null;
  c.raspa = 0;
  espejo(c);
  c.crash = 0;
  c.v = vv;
  c.volc = 0;
  c.quieto = sp < 0.8 && !inp.quieto ? c.quieto + DT : 0;
  if (abs(c.d) > 42 || c.P.y < y0 - 8) c.lejos = true;
}
/* moto contra moto: se empujan; un golpe fuerte tumba al que recibe */
export const entreMoto = (a, o) => {
  if (a.cae > 0 || o.cae > 0 || abs(a.P.y - o.P.y) > 1.2) return;
  const dx = a.P.x - o.P.x,
    dz = a.P.z - o.P.z,
    d = hypot(dx, dz);
  if (d >= 1.05 || d < 1e-3) return;
  const nx = dx / d,
    nz = dz / d,
    p = (1.05 - d) / 2;
  a.P.x += nx * p;
  a.P.z += nz * p;
  o.P.x -= nx * p;
  o.P.z -= nz * p;
  const v = (o.V.x - a.V.x) * nx + (o.V.z - a.V.z) * nz;
  if (v > 0) {
    a.V.x += nx * v * 0.55;
    a.V.z += nz * v * 0.55;
    o.V.x -= nx * v * 0.55;
    o.V.z -= nz * v * 0.55;
    if (v > 1.5 && (a === EST.b || o === EST.b)) {
      EST.shake = max(EST.shake, 0.12);
      if (a.toT !== floor(EST.t * 4)) {
        a.toT = floor(EST.t * 4);
        EST.b.roce = v; // el juego le pone el sonido
      }
    }
    if (v > 7.5) {
      const q = a.V.x * nx + a.V.z * nz < 0 ? a : o;
      caer(q, 'carro', v, vB.set(nx, 0, nz));
    }
  }
};
