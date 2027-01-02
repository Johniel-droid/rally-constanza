import * as T from 'three';
import { EST } from '../nucleo/estado.js';
import { PI, abs, atan, atan2, clamp, cos, floor, lerp, max, min, sin, ss } from '../nucleo/mate.js';
import { START, chop, near, place, terr } from '../pistas/pista.js';

/* ═════════ FÍSICA DEL CARRO ═════════
   Cuerpo rígido en 3D con cuatro ruedas. Cada rueda tiene suspensión y su propio agarre; el motor pasa por
   embrague y caja. Los choques son impulsos en el punto del golpe: empujan, hacen girar y abollan. */
export const DT = 1 / 120;
export const RR = 0.32;
// paso de tiempo y radio de la rueda
export const AUTO = {
  masa: 1190,
  inercia: [1450, 1250, 560], // kg; cabeceo, guiñada, balanceo
  muelle: 23500,
  amort: 3300,
  barra: 10500, // suspensión: recorrido largo de rally, que se hunde al frenar y se acuesta en la curva
  freno: 4300,
  frenoMano: 1, // par de freno por eje
  giroMax: 0.6,
  ayuda: 1, // ángulo de dirección; ayuda de estabilidad (0 a 1)
};
/* CAJA: cuánto multiplica cada marcha la fuerza del motor (reversa, neutro, 1.ª a 5.ª) */
export const CAJA = [-16.5, 0, 16.6, 11.2, 8.4, 6.7, 5.4];
const PAR = [
  [0, 0],
  [600, 130],
  [1200, 215],
  [2000, 350],
  [2800, 450],
  [4000, 460],
  [5200, 405],
  [6200, 325],
  [7000, 240],
  [7300, 170],
  [7900, 0],
];
// rpm → fuerza (Nm)
const par = (r) => {
  for (let i = 1; i < PAR.length; i++)
    if (r < PAR[i][0]) {
      const [a, x] = PAR[i - 1],
        [c, y] = PAR[i];
      return x + ((y - x) * (r - a)) / (c - a);
    }
  return 0;
};
export const RPS = 60 / (2 * PI);
export const VMAX = (g) => (7200 / RPS / CAJA[g + 1]) * RR;
// velocidad (m/s) a 7200 rpm en cada marcha
export const motorNuevo = () => ({ we: 95, g: 0, on: true, lim: 0, om: 0, tc: 0 });
/* TREN MOTRIZ: motor → embrague → caja → ruedas. Lo usan igual la pista y la escuela de cambios.
   emb: 1 = pedal pisado (motor suelto), 0 = pedal arriba (motor unido a las ruedas) */
export function tren(m, gas, emb, dt, I, carga, pot = 1, fin = 1) {
  const n = 8,
    h = dt / n,
    rel = CAJA[m.g + 1] * fin,
    cap = 820 * (1 - emb) ** 1.7;
  let tc = 0;
  m.calo = false;
  for (let k = 0; k < n; k++) {
    const rpm = m.we * RPS;
    m.lim = max(0, m.lim - h);
    if (rpm > 7450) m.lim = 0.045;
    let te = 0;
    if (m.on) {
      te =
        (m.lim > 0 ? 0 : par(rpm) * clamp(gas * 1.15 - (rpm / 8000) * (1 - gas) * 0.9, 0, 1) * pot) -
        (18 + rpm * 0.0125);
      if (rpm < 950) te += min(150, (950 - rpm) * 0.75);
    } else te = -m.we * 1.2;
    tc = m.g ? clamp((m.we - m.om * rel) * 13, -cap, cap) : 0;
    m.we = max(0, m.we + ((te - tc) / 0.2) * h);
    m.om += ((tc * rel * 0.92 - carga(m.om)) / I) * h;
  }
  if (m.on && m.we * RPS < 430) {
    m.on = false;
    m.calo = true;
  }
  m.tc = tc;
  m.resb = m.g ? m.we - m.om * rel : 0;
  return tc;
}
export const _v = () => new T.Vector3();
export const vA = _v();
export const vB = _v();
export const vC = _v();
export const vD = _v();
export const vE = _v();
export const vF = _v();
export const vN = _v();
export const fw = _v();
export const up = _v();
export const lf = _v();
export const FT = _v();
export const TT = _v();
export const qi = new T.Quaternion();
export const qa = new T.Quaternion();
export const EY = new T.Vector3(0, 1, 0);
export const CGY = 0.52;
export const SUSP = 0.74;
export const RU = [
  [0.76, 0.12, 1.27],
  [-0.76, 0.12, 1.27],
  [0.76, 0.12, -1.23],
  [-0.76, 0.12, -1.23],
];
// izquierda es +x
export const suelo = (x, z, i) => {
  let n = near(x, z, i, 12);
  if (abs(n.d) > 13) n = near(x, z);
  n.y = terr(x, z, n) + chop(n.s, n.d) * 0.4;
  return n;
};
export const PC = [
  [0.78, -0.19, 1.98],
  [-0.78, -0.19, 1.98],
  [0.78, -0.17, -1.95],
  [-0.78, -0.17, -1.95],
  [0.84, 0.3, 1.7],
  [-0.84, 0.3, 1.7],
  [0.84, 0.36, -1.8],
  [-0.84, 0.36, -1.8],
  [0.6, 0.88, 0.15],
  [-0.6, 0.88, 0.15],
  [0.6, 0.9, -1.05],
  [-0.6, 0.9, -1.05],
];
export const PH = [
  [0.84, 1.98],
  [-0.84, 1.98],
  [0.84, -1.95],
  [-0.84, -1.95],
  [0, 2.02],
  [0, -2],
  [0.86, 0.7],
  [-0.86, 0.7],
  [0.86, -0.7],
  [-0.86, -0.7],
];
export function fresh(s, d, o) {
  const p = place(s, d),
    g = suelo(p.x, p.z, floor(s)),
    c = {
      P: new T.Vector3(p.x, g.y + CGY + 0.05, p.z),
      Q: new T.Quaternion().setFromAxisAngle(EY, p.h),
      V: _v(),
      A: _v(),
      m: motorNuevo(),
      modo: 'auto',
      emb: 1,
      sus: [0.1, 0.1, 0.1, 0.1],
      cont: [1, 1, 1, 1],
      giro: 0,
      ry: [0, 0, 0, 0],
      dn: { motor: 0, dir: 0, tot: 0 },
      golpes: [],
      pow: 1,
      lane: d,
      falls: 0,
      i: floor(s),
      s,
      d,
      air: false,
      airT: 0,
      slip: 0,
      cd: 0,
      quieto: 0,
      volc: 0,
      pen: 0,
      gasE: 0,
      ev: null,
      hit: 0,
    };
  Object.assign(c, o);
  {
    const g2 = suelo(p.x + sin(p.h) * 1.25, p.z + cos(p.h) * 1.25, floor(s)).y,
      g3 = suelo(p.x - sin(p.h) * 1.25, p.z - cos(p.h) * 1.25, floor(s)).y,
      g4 = suelo(p.x + cos(p.h) * 0.76, p.z - sin(p.h) * 0.76, floor(s)).y,
      g5 = suelo(p.x - cos(p.h) * 0.76, p.z + sin(p.h) * 0.76, floor(s)).y;
    c.Q.setFromEuler(new T.Euler(-atan((g2 - g3) / 2.5), p.h, atan((g4 - g5) / 1.52), 'YXZ'));
    c.P.y = max(g.y, (g2 + g3) / 2) + CGY + 0.03;
  }
  espejo(c);
  return c;
}
/* copia los datos que usan la cámara, el sonido y el marcador */
export function espejo(c) {
  fw.set(0, 0, 1).applyQuaternion(c.Q);
  up.set(0, 1, 0).applyQuaternion(c.Q);
  lf.set(1, 0, 0).applyQuaternion(c.Q);
  c.x = c.P.x;
  c.y = c.P.y - CGY;
  c.z = c.P.z;
  c.h = atan2(fw.x, fw.z);
  c.vx = c.V.x;
  c.vz = c.V.z;
  c.v = c.V.dot(fw);
  c.vel = c.V.length();
  c.pitch = Math.asin(clamp(fw.y, -1, 1));
  c.lean = clamp(lf.y, -1, 1) * 1.2;
  c.crash = up.y < 0.25 ? 1 : 0;
  c.rpm = c.m.we * RPS;
  c.g = c.m.g;
}
export function recolocar(c, pen = 0) {
  const s = clamp(c.s, START, EST.N - 8),
    n = fresh(s, clamp(c.lane || 0, -1, 1));
  c.P.copy(n.P);
  c.Q.copy(n.Q);
  c.V.set(0, 0, 0);
  c.A.set(0, 0, 0);
  c.m = motorNuevo();
  c.emb = 1;
  c.lejos = false;
  c.rev = false;
  c.revT = 0;
  c.st = c.bd = c.wv = 0;
  c.gT2 = 1;
  c.i = n.i;
  c.s = n.s;
  c.d = n.d;
  c.quieto = c.volc = 0;
  c.pen += pen;
  c.ev = 'vuelve';
  espejo(c);
}
/* fuerza del motor según las vueltas: abajo, a media y arriba; y el turbo, que tarda en soplar y se vacía al soltar */
export const empuje = (c, gas, dt) => {
  const r = c.rpm || 900,
    M = c.mapa;
  let k = 1;
  if (M) {
    const u = clamp((r - 1800) / 2500, 0, 1),
      w = clamp((r - 4300) / 2300, 0, 1);
    k = M[0] + (M[1] - M[0]) * u + (M[2] - M[1]) * w;
  }
  if (c.lag) {
    const ob = gas * ss(1700, 4200, r);
    c.sop = (c.sop || 0) + (ob - (c.sop || 0)) * (1 - Math.exp(-dt / (ob > (c.sop || 0) ? c.lag : 0.25)));
    k *= 1 - 0.34 * min(1, c.lag * 1.25) * (1 - c.sop);
  }
  return (k * (c.pow || 1)) / (c.mas || 1);
};
/* impulso en un punto; r = del centro al punto, n = normal que empuja al carro. Devuelve la velocidad del golpe */
export const invI = (c, v) => {
  qi.copy(c.Q).conjugate();
  v.applyQuaternion(qi);
  v.x /= AUTO.inercia[0];
  v.y /= AUTO.inercia[1];
  v.z /= AUTO.inercia[2];
  return v.applyQuaternion(c.Q);
};
export function impulso(c, r, n, e, mu, mx = 1e9, otra = null) {
  vC.copy(c.A).cross(r).add(c.V);
  if (otra) vC.sub(otra.vp);
  const vn = vC.dot(n);
  if (vn >= 0) return 0;
  vD.copy(r).cross(n);
  const k1 = 1 / AUTO.masa + invI(c, vE.copy(vD)).cross(r).dot(n) + (otra ? otra.k : 1 / mx);
  const J = (-(1 + (vn < -1.5 ? e : 0)) * vn) / k1;
  vF.copy(n).multiplyScalar(J);
  vB.copy(vC).addScaledVector(n, -vn);
  const vt = vB.length();
  if (vt > 0.05) {
    vB.multiplyScalar(-1 / vt);
    vF.addScaledVector(vB, min(mu * J, vt * AUTO.masa * 0.35));
  }
  c.V.addScaledVector(vF, 1 / AUTO.masa);
  c.A.add(invI(c, vE.copy(r).cross(vF)));
  return -vn;
}
/* registra el golpe: abolladura para el dibujo y daño para la mecánica */
export const DANO = { real: true, no: false };
const LIM = {
  arbol: 10.5,
  piedra: 11,
  tronco: 10.5,
  torre: 10.5,
  casa: 10,
  poste: 13,
  riel: 14,
  carro: 12.5,
  suelo: 12.5,
};
/* con daños reales un golpe fuerte, o muchos medianos, deja el carro sin funcionar */
export function romper(c, tipo) {
  if (c.muerto || c.red) return; // el que viene por la red decide él mismo cuándo se rompe
  c.muerto = { tipo, kmh: Math.round((c.vel || 0) * 3.6) };
  c.m.on = false;
  c.ev = 'golpe';
}
export function danar(c, lx, ly, lz, n, vi, tipo) {
  if (vi < 2.2 || c.red) return;
  const sev = clamp((vi - 1.8) / 13, 0, 1);
  let rueda = -1,
    fuera = false;
  c.hit = max(c.hit, vi);
  c.ev = 'golpe';
  if (tipo !== 'paca' && tipo !== 'suelo') c.gT2 = min(c.gT2 ?? 1, 1 - clamp((vi - 3) / 7, 0, 1));
  if (tipo !== 'paca' && vi > 6.5 && abs(lx) > 0.5 && abs(abs(lz) - 1.4) < 0.75) {
    rueda = (lz > 0 ? 0 : 2) + (lx > 0 ? 0 : 1);
    fuera = vi * (c.duro || 1) > 11.5;
    if (DANO.real && !(c.duro && !fuera)) {
      c.llanta = c.llanta || [0, 0, 0, 0];
      if (!c.llanta[rueda]) c.ev2 = 'llanta';
      c.llanta[rueda] = max(c.llanta[rueda], fuera ? 2 : 1);
    }
  }
  qi.copy(c.Q).conjugate();
  c.golpes.push({ p: new T.Vector3(lx, ly, lz), n: n.clone().applyQuaternion(qi), sev, vi, tipo, rueda, fuera });
  if (DANO.no) return; // el golpe se siente, pero el carro queda igual
  if (tipo === 'paca') {
    c.dn.tot = min(0.9, c.dn.tot + sev * 0.08);
    return;
  } // una paca abolla, pero no rompe el carro
  if (lz > 0.7) c.dn.motor = min(1, c.dn.motor + sev * (DANO.real ? 0.6 : 0.24) * (c.duro || 1));
  if (abs(lx) > 0.5 && sev > 0.12)
    c.dn.dir = clamp(c.dn.dir + (lx > 0 ? 1 : -1) * sev * (DANO.real ? 0.12 : 0.05), -0.14, 0.14);
  c.dn.tot = min(1, c.dn.tot + sev * (DANO.real ? 0.5 : 0.24) * (c.duro || 1));
  if (DANO.real && (vi * (c.duro || 1) >= (LIM[tipo] || 99) || c.dn.tot >= 1 || c.dn.motor >= 1)) romper(c, tipo);
}
/* DIRECCIÓN GUIADA. Una tecla es todo o nada; un volante no. Se calcula cuánto giro pide el camino aquí y la tecla se
   mezcla con eso: al sostenerla en una curva el carro traza la curva, y en recta cambia de línea con suavidad.
   Nunca maneja solo: sin tecla apenas acompaña, y si vienes pasado de velocidad te sales igual. */
export function guiar(c, L, sp, g, inp) {
  if (!c.guia || inp.mano || sp < 5 || abs(c.d) > 6.2) return L;
  const lk = 5 + sp * 0.6,
    ca = clamp(c.d, -1.9, 1.9),
    p = place(c.s + lk, ca),
    hv = atan2(c.V.x, c.V.z);
  let e = atan2(p.x - c.P.x, p.z - c.P.z) - hv;
  e = atan2(sin(e), cos(e));
  if (abs(e) > 1.1) return L;
  const need = clamp((((2 * sin(e)) / lk) * sp) / min(sp / 7.2, g / max(sp, 5)), -1, 1),
    a = min(1, abs(L) * 2.5),
    k = lerp(0.42, 0.74, a) * (L * need < 0 ? 0.62 : 1) * c.guia * (1 - ss(4.4, 6.2, abs(c.d)) * 0.3);
  return lerp(L, need, k);
}
