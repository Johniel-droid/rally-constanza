import * as T from 'three';
import { RIV } from '../datos/reglas.js';
import { CGY, RPS, espejo, suelo } from '../fisica/base.js';
import { oir } from './bocina.js';
import { DIA, STC } from '../datos/tramos.js';
import { NORMAS, limpiaNormas } from '../datos/normas.js';
import { EST } from '../nucleo/estado.js';
import { reparar } from '../vehiculos/taller.js';
import { sanear, save, sv } from '../nucleo/guardado.js';
import { clamp, exp, max, min } from '../nucleo/mate.js';
import { Sala } from '../red/sala.js';

/* ═════════ CARRERA CONTRA UN AMIGO ═════════
   Cada quien simula solo su propio vehículo y manda su posición. Del otro llega dónde estaba hace un instante; con su
   velocidad y su giro se calcula dónde está ahora, y las diferencias se reparten en unos cuadros para que no salte. */
export const DU = {
  sala: null,
  n: 0, // número de carrera
  lis: 0, // para qué carrera dije «listo»
  c: 1, // versión de la pista elegida; al cambiar, los «listo» de antes no valen
  px: 0, // versión que ya tengo armada
  fin: null, // cómo terminé: { n, t, s }
  sal: null, // salida acordada: { n, T } en el reloj común
  mar: [0, 0], // carreras ganadas: quien creó la sala, su invitado
  marN: 0,
  sig: null, // tramo que viene después de esta carrera, si las reglas dicen que cambie
  pas: 0, // carrera después de la cual pedí pasar a la pista siguiente
  nuevas: [], // reglas que cambió quien creó la sala desde la última vez que dije «listo»
  gs: [], // mis últimos golpes, para que se vean del otro lado
  gN: 0,
  otro: null, // lo último que dijo el otro
  llena: false,
  avisa: () => {}, // estas tres las pone la interfaz
  larga: () => {},
  alSalir: () => {},
};
export const VER = '@@VERSION@@';
const VISTE = ['c1', 'c2', 'c3', 'rc', 'n', 'nom', 'mod', 'dis', 'ale', 'rn', 'vd', 'emb', 'pat', 'caja', 'guia'];
const num = (v, a = -1e9, z = 1e9) => (typeof v === 'number' && v >= a && v <= z ? v : null);
const ent = (v, a, z) => (Number.isInteger(v) && v >= a && v <= z ? v : null);
export const enSala = () => !!DU.sala;
export const amigo = () => EST.mode === 'amigo' && !!DU.sala;
export const nombre = () => (DU.otro && DU.otro.as.nom) || 'Tu amigo';
export const hayOtro = () => !!DU.sala && DU.sala.conectado && !!DU.otro;

/* ── lo que digo de mí, una vez por segundo y cuando algo cambia ── */
let cfgA = '';
/* mis reglas para cuando yo creo la sala; la primera vez salen con los daños de mis Ajustes */
export const reglas = () => limpiaNormas({ dano: sv.dano, ...sv.reg });
export const ponRegla = (o) => {
  sv.reg = { ...reglas(), ...o };
  save();
  revisaPista();
};
const config = () => ({ tr: sv.stage, dia: DIA, reg: reglas() });
const mio = () => {
  const h = DU.sala && DU.sala.anfitrion,
    o = {
      as: Object.fromEntries(VISTE.map((k) => [k, sv[k]])),
      ver: VER,
      n: DU.n,
      lis: DU.lis,
      c: DU.c,
      px: DU.px,
      sin: DU.sala ? +DU.sala.sincronizado : 0,
      fin: DU.fin,
      gs: DU.gs,
      pas: DU.pas,
    };
  return h ? { ...o, cfg: config(), sal: DU.sal, mar: DU.mar, sig: DU.sig } : o;
};
export const empuja = () => DU.sala && DU.sala.empuja();
/* quien creó la sala cambió de pista o de reglas */
export const revisaPista = () => {
  if (!DU.sala || !DU.sala.anfitrion) return;
  const k = JSON.stringify(config());
  EST.norma = reglas();
  if (k !== cfgA) {
    if (cfgA) DU.c++;
    cfgA = k;
    DU.lis = 0;
    DU.sig = null;
    empuja();
  }
};
const golpe = (g) => {
  if (!g || ent(g.i, 1, 1e9) == null || !Array.isArray(g.p) || !Array.isArray(g.q)) return null;
  const v = [...g.p, ...g.q, g.sev, g.vi];
  if (v.length !== 8 || !v.every((x) => num(x, -60, 60) != null)) return null;
  return {
    i: g.i,
    n: ent(g.n, 0, 1e6),
    p: new T.Vector3(clamp(g.p[0], -1.2, 1.2), clamp(g.p[1], -1, 2), clamp(g.p[2], -2.5, 2.5)),
    q: new T.Vector3(...g.q).normalize(),
    sev: clamp(g.sev, 0, 1),
    vi: clamp(g.vi, 0, 60),
    tipo: ['paca', 'carro', 'riel', 'piedra'].includes(g.tipo) ? g.tipo : 'arbol',
    rueda: ent(g.rueda, -1, 3) ?? -1,
    fuera: !!g.fuera,
  };
};
/* nada de lo que llega se usa sin revisar */
const leer = (m) => {
  const as = sanear(m.as)[0],
    f = m.fin && typeof m.fin === 'object' ? m.fin : null;
  const o = {
    as: Object.fromEntries(VISTE.map((k) => [k, as[k]])),
    n: ent(m.n, 0, 1e6) || 0,
    lis: ent(m.lis, 0, 1e6) || 0,
    c: ent(m.c, 0, 1e6) || 0,
    px: ent(m.px, 0, 1e6) || 0,
    sin: !!m.sin,
    igual: m.ver === VER,
    pas: ent(m.pas, 0, 1e6) || 0,
    sig: ent(m.sig, 1, STC.length - 1),
    fin: f && ent(f.n, 1, 1e6) != null ? { n: f.n, t: num(f.t, 0, 36000), s: num(f.s, 0, 1e5) || 0 } : null,
    gs: Array.isArray(m.gs) ? m.gs.slice(0, 6).map(golpe).filter(Boolean) : [],
  };
  if (m.cfg && typeof m.cfg === 'object') {
    const tr = ent(m.cfg.tr, 0, STC.length - 1),
      dia = ent(m.cfg.dia, 20200101, 21000101);
    if (tr != null && dia != null) o.cfg = { tr, dia, reg: limpiaNormas(m.cfg.reg) };
  }
  if (m.sal && ent(m.sal.n, 1, 1e6) != null && num(m.sal.T, 0, 1e12) != null) o.sal = { n: m.sal.n, T: m.sal.T };
  if (Array.isArray(m.mar) && m.mar.length === 2 && m.mar.every((x) => ent(x, 0, 9999) != null)) o.mar = m.mar;
  return o;
};
/* 1 si gané la serie, -1 si la ganó el otro, 0 si sigue */
export const serie = () => {
  const m = EST.norma ? +EST.norma.serie : 0,
    [a, b] = DU.sala && DU.sala.anfitrion ? DU.mar : [DU.mar[1], DU.mar[0]];
  return !m ? 0 : a >= m ? 1 : b >= m ? -1 : 0;
};
/* el tramo que viene, si las reglas dicen que cambie; lo decide quien creó la sala */
const siguiente = () => {
  const r = EST.norma.sig,
    n = STC.length - 1;
  if (r === 'orden') return (sv.stage % n) + 1;
  if (r !== 'azar') return null;
  const l = STC.map((_, i) => i).filter((i) => i && i !== sv.stage);
  return l[Math.floor(Math.random() * l.length)];
};
export const proxima = () => (DU.sala && !DU.sala.anfitrion ? (DU.otro ? DU.otro.sig : null) : DU.sig);
/* pasar a la pista siguiente: lo puede pedir cualquiera de los dos cuando ambos terminaron */
export const pasa = () => {
  if (!DU.sala) return;
  if (!DU.sala.anfitrion) {
    DU.pas = DU.n;
    return empuja();
  }
  if (DU.sig == null || !finales()) return;
  sv.stage = DU.sig;
  save();
  revisaPista();
  DU.avisa();
};

/* ── ¿quién ganó? ── */
/* 1 gané, -1 perdí, 0 empate, null todavía no se sabe */
export const resultado = () => {
  const a = DU.fin && DU.fin.n === DU.n ? DU.fin : null,
    b = DU.otro && DU.otro.fin && DU.otro.fin.n === DU.n ? DU.otro.fin : null;
  if (a && a.t != null && b && b.t != null) return Math.abs(a.t - b.t) < 0.0005 ? 0 : a.t < b.t ? 1 : -1;
  if (a && a.t != null) return 1;
  if (b && b.t != null) return -1;
  if (a && b) return Math.abs(a.s - b.s) < 1 ? 0 : a.s > b.s ? 1 : -1;
  return a && !hayOtro() ? 0 : null;
};
export const finales = () =>
  DU.n > 0 && DU.fin && DU.fin.n === DU.n && DU.otro && DU.otro.fin && DU.otro.fin.n === DU.n;
const arbitra = () => {
  if (!DU.sala || !DU.sala.anfitrion) return;
  if (finales() && DU.marN !== DU.n) {
    DU.marN = DU.n;
    const r = resultado();
    if (r) DU.mar = [DU.mar[0] + (r > 0), DU.mar[1] + (r < 0)];
    DU.sig = siguiente();
    empuja();
  }
  const q = DU.otro,
    k = DU.n + 1;
  if (q && DU.sig != null && q.pas === DU.n && DU.n) return pasa();
  if (
    !q ||
    !q.igual ||
    !hayOtro() ||
    !q.sin ||
    DU.lis !== k ||
    q.lis !== k ||
    q.c !== DU.c ||
    q.px !== DU.c ||
    DU.px !== DU.c
  )
    return;
  if (serie()) DU.mar = [0, 0]; // empieza otra serie
  DU.sal = { n: k, T: DU.sala.ahora() + 5800 };
  empuja();
  setTimeout(empuja, 250);
  acepta(DU.sal);
};
let alSalir = 0;
const acepta = (s) => {
  if (!s || s.n <= DU.n) return;
  const falta = s.T - DU.sala.ahora();
  if (falta < -1500 || falta > 20000) return; // salida vieja, de antes de recargar la página
  DU.n = s.n;
  DU.sal = s;
  DU.fin = null;
  DU.gs = [];
  clearTimeout(alSalir);
  alSalir = setTimeout(() => DU.sala && DU.larga(), max(0, falta - 4500));
  DU.avisa();
};
export const listo = () => {
  if (!DU.sala) return;
  DU.lis = DU.lis === DU.n + 1 ? 0 : DU.n + 1;
  if (DU.lis) DU.nuevas = [];
  empuja();
  arbitra();
  DU.avisa();
};
export const armada = (c) => {
  DU.px = c;
  empuja();
  arbitra();
};
export const termina = (t) => {
  DU.fin = { n: DU.n, t, s: Math.round(EST.b.s) };
  empuja();
  setTimeout(empuja, 200);
  arbitra();
};

/* ── entrar y salir ── */
export const entra = (clave, anfitrion) => {
  sale();
  Object.assign(DU, { n: 0, lis: 0, c: anfitrion ? 1 : 0, px: 0, fin: null, sal: null, mar: [0, 0], marN: 0 });
  Object.assign(DU, { gs: [], gN: 0, otro: null, llena: false, sig: null, pas: 0, nuevas: [] });
  EST.norma = anfitrion ? reglas() : null;
  cfgA = anfitrion ? JSON.stringify(config()) : '';
  DU.sala = new Sala(clave, anfitrion, {
    mio,
    cambio: () => DU.avisa(),
    llega: () => {
      golV = 0;
      fotos.u = null;
    },
    llena: () => {
      if (hayOtro()) return;
      DU.llena = true;
      DU.avisa();
    },
    adios: () => {
      DU.lis = 0;
      DU.otro = null;
      DU.fuera = DU.n;
      DU.avisa();
    },
    estado: (m) => {
      const q = leer(m),
        a = DU.otro;
      DU.otro = q;
      DU.llena = false;
      if (q.n > DU.n && DU.sala.anfitrion) DU.n = DU.marN = q.n; // recargué la página: sigo la cuenta del otro
      if (!DU.sala.anfitrion) {
        if (q.mar) DU.mar = q.mar;
        if (q.cfg) {
          const v = a && a.cfg;
          if (v) {
            const l = NORMAS.map((x) => x[0]).filter((k) => v.reg[k] !== q.cfg.reg[k]);
            DU.nuevas = [...new Set([...DU.nuevas, ...l])];
          }
          EST.norma = q.cfg.reg;
        }
        if (q.c !== DU.c) {
          DU.c = q.c;
          DU.lis = 0;
        }
        if (q.n > DU.n && !q.sal) DU.n = q.n;
        acepta(q.sal);
        if (q.n > DU.n) DU.n = q.n;
      }
      arbitra();
      if (
        !a ||
        JSON.stringify([a.as, a.n, a.lis, a.c, a.px, a.fin, a.mar, a.sig]) !==
          JSON.stringify([q.as, q.n, q.lis, q.c, q.px, q.fin, q.mar, q.sig])
      )
        DU.avisa();
      else DU.avisa(true);
    },
    foto: llegaFoto,
  });
};
export const sale = () => {
  if (!DU.sala) return;
  clearTimeout(alSalir);
  DU.sala.cierra();
  DU.sala = null;
  DU.otro = null;
  EST.norma = null;
  fotos.u = null;
};

/* ── mi posición ── */
const F = 23;
const vista = new DataView(new ArrayBuffer(11 + F * 4));
let mandada = 0;
const V_ = new T.Vector3();
let cuando = 0; // a qué hora corresponde la posición que tengo: la del cuadro anterior
const manda = () => {
  const c = EST.b,
    s = DU.sala,
    hoy = performance.now();
  // directo 30 veces por segundo; por los servidores, 12
  if (hoy - mandada < (s.dir.vivo ? 31 : 80)) return;
  mandada = hoy;
  vista.setUint8(0, DU.n & 255);
  vista.setUint8(
    1,
    (c.air ? 1 : 0) |
      (c.muerto ? 2 : 0) |
      (c.fre ? 8 : 0) |
      (EST.boc > 0 ? 16 : 0) |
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

/* ── la posición del otro ── */
const fotos = { u: null, nueva: false };
const llegaFoto = (v) => {
  if (v.byteLength !== 11 + F * 4) return;
  const l = [];
  for (let i = 0; i < F; i++) l.push(v.getFloat32(11 + i * 4));
  const T0 = v.getFloat64(3);
  if (!l.every((x) => Number.isFinite(x) && Math.abs(x) < 1e6) || !Number.isFinite(T0)) return;
  if (fotos.u && fotos.u.n === v.getUint8(0) && T0 <= fotos.u.T) return;
  const Q = new T.Quaternion(l[6], l[7], l[8], l[9]);
  if (Q.length() < 0.5) return;
  fotos.u = {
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
  fotos.nueva = true;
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
const eP = new T.Vector3();
const eQ = new T.Quaternion();
const UNO = new T.Quaternion();
const ADELANTO = 0.45; // s; más allá sería inventar
let golV = 0;
let previa = null;
/* al empezar cada cuadro */
export const mueveAmigo = (dt) => {
  const q = EST.riv[0];
  if (!q || !q.red || !DU.sala) return;
  if (cuando && (EST.state === 'run' || EST.state === 'count' || EST.state === 'done')) manda();
  cuando = DU.sala.ahora();
  const u = fotos.u;
  if (!u || u.n !== (DU.n & 255)) {
    q.viejo = true;
    return;
  }
  const edad = (DU.sala.ahora() - u.T) / 1000,
    ad = clamp(edad, 0, ADELANTO);
  q.edad = edad;
  q.viejo = edad > 0.7;
  calcula(u, ad, pP, pQ);
  if (fotos.nueva) {
    fotos.nueva = false;
    if (previa && previa.n === u.n) {
      // lo que se estaba dibujando menos lo que ahora se sabe: se va corrigiendo en unos cuadros
      eP.copy(q.P).sub(pP);
      eQ.copy(q.Q).multiply(giro.copy(pQ).invert());
      if (eP.length() > 7) {
        eP.set(0, 0, 0);
        eQ.copy(UNO);
      }
    } else {
      eP.set(0, 0, 0);
      eQ.copy(UNO);
    }
    previa = u;
  }
  const k = 1 - exp(-7 * dt);
  eP.multiplyScalar(1 - k);
  eQ.slerp(UNO, min(1, k * 1.4));
  q.P.copy(pP).add(eP);
  q.Q.copy(eQ).multiply(pQ).normalize();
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
  if (u.f & 16 && !q.toca) oir(q);
  q.toca = u.f & 16;
  q.cae = u.f & 4 ? 1 : 0;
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
    if (EST.rm[0]) {
      reparar(EST.rm[0]);
      EST.rm[0].fat = 0;
    }
  }
  if (q.muerto) q.ido = (q.ido || 0) + dt;
  espejo(q);
  if (q.cae) q.crash = 1;
  q.vuelve = q.P.clone();
  if (DU.otro)
    for (const h of DU.otro.gs)
      if (h.i > golV) {
        golV = h.i;
        if (h.n === DU.n)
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
  if (fotos.u) {
    q.V.copy(q.edad > ADELANTO ? V_.set(0, 0, 0) : fotos.u.V);
    q.A.copy(fotos.u.A);
  }
};
let golE = 0;
export const anotaGolpes = (l) => {
  if (!l.length) return;
  const r = (v) => +v.toFixed(3);
  for (const g of l) {
    if (g.sev < 0.08) continue;
    DU.gs.push({
      i: ++DU.gN,
      n: DU.n,
      p: [r(g.p.x), r(g.p.y), r(g.p.z)],
      q: [r(g.n.x), r(g.n.y), r(g.n.z)],
      sev: r(g.sev),
      vi: r(g.vi),
      tipo: g.tipo,
      rueda: g.rueda,
      fuera: g.fuera,
    });
  }
  DU.gs = DU.gs.slice(-5);
  const hoy = performance.now();
  if (hoy - golE > 250) {
    golE = hoy;
    empuja();
  }
};
/* segundos desde la salida, por el reloj común */
export const corrido = () => (DU.sala && DU.sal ? (DU.sala.ahora() - DU.sal.T) / 1000 : 0);

/* cómo se ve el vehículo del otro. Si su color se parece al mío se le cambia aquí por el más distinto, para no confundirlos */
const lejos = (a, b) => [16, 8, 0].reduce((s, k) => s + Math.abs(((a >> k) & 255) - ((b >> k) & 255)), 0);
export const ropa = () => {
  const a = { ...(DU.otro ? DU.otro.as : {}) };
  if (a.c1 == null || lejos(a.c1, sv.c1) < 130) {
    const q = RIV.reduce((x, y) => (lejos(y[0], sv.c1) > lejos(x[0], sv.c1) ? y : x));
    [a.c1, a.c2] = q;
    a.c3 = q[5];
  }
  return a;
};
