import * as T from 'three';
import { DIA, STC } from '../datos/tramos.js';
import { HAB } from '../datos/habilidades.js';
import { NORMAS, limpiaNormas } from '../datos/normas.js';
import { RIV } from '../datos/reglas.js';
import { EST } from '../nucleo/estado.js';
import { sanear, save, sv } from '../nucleo/guardado.js';
import { clamp, max } from '../nucleo/mate.js';
import { Sala } from '../red/sala.js';
import { llegaFoto, olvidaMovs } from './duelo_pos.js';
import { DU, campeon, corrido, enSala, finales, hayOtro, jefe, presentes, reparte, yo } from './mesa.js';

/* ═════════ CARRERA CON AMIGOS ═════════
   Cada quien simula solo su propio vehículo y manda su posición (duelo_pos.js). Aquí va lo demás: lo que cada uno dice
   de sí, y lo que decide quien manda: pista, reglas, salida y marcador. Todos guardan copia de lo decidido, para que
   si quien manda se va, el siguiente siga donde iban. */
export const VER = '@@VERSION@@';
const VISTE = [
  'c1',
  'c2',
  'c3',
  'rc',
  'n',
  'nom',
  'mod',
  'dis',
  'ale',
  'rn',
  'vd',
  'emb',
  'pat',
  'caja',
  'guia',
  'pi',
  'inr',
];
const num = (v, a = -1e9, z = 1e9) => (typeof v === 'number' && v >= a && v <= z ? v : null);
const ent = (v, a, z) => (Number.isInteger(v) && v >= a && v <= z ? v : null);
const PERSONA = 2 ** 32 - 1;

/* ── lo que digo de mí, una vez por segundo y cuando algo cambia ── */
let cfgA = '';
/* mis reglas para cuando yo creo la sala; la primera vez salen con los daños de mis Ajustes */
export const reglas = () => DU.reg || limpiaNormas({ dano: sv.dano, ...sv.reg });
export const ponRegla = (o) => {
  const r = { ...reglas(), ...o };
  sv.reg = r;
  if (DU.reg) DU.reg = r;
  save();
  revisaPista();
};
const config = () => ({ tr: sv.stage, dia: DU.dia || DIA, reg: reglas() });
const mio = () => ({
  as: Object.fromEntries(VISTE.map((k) => [k, sv[k]])),
  ver: VER,
  mi: +!!EST.hablo,
  n: DU.n,
  cor: DU.cor,
  lis: DU.lis,
  c: DU.c,
  px: DU.px,
  sin: DU.sala ? +DU.sala.sincronizado : 0,
  fin: DU.fin,
  gs: DU.gs,
  hs: DU.hs,
  pas: DU.pas,
  fr: DU.fr,
  sal: DU.sal,
  mar: DU.mar,
  marN: DU.marN,
  sig: DU.sig,
  ...(DU.sala && DU.sala.anfitrion ? { cfg: config() } : {}),
});
export const empuja = () => DU.sala && DU.sala.empuja();
/* quien manda cambió de pista o de reglas */
export const revisaPista = () => {
  if (!DU.sala || !DU.sala.anfitrion) return;
  const k = JSON.stringify(config());
  EST.norma = reglas();
  if (k !== cfgA) {
    if (cfgA) DU.c++;
    cfgA = k;
    DU.lis = 0;
    DU.ya = 0;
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
const habil = (h) =>
  h &&
  ent(h.i, 1, 1e9) != null &&
  ent(h.k, 0, HAB.length - 1) != null &&
  num(h.s, 0, 1e5) != null &&
  num(h.d, -40, 40) != null &&
  num(h.v, 0, 90) != null &&
  num(h.T, 0, 1e14) != null
    ? { i: h.i, n: ent(h.n, 0, 1e6), k: h.k, s: h.s, d: h.d, v: h.v, T: h.T }
    : null;
/* lo que usé: sale enseguida, que de eso depende que al otro le dé */
export const anotaHab = (l) => {
  if (!l.length) return;
  for (const h of l.splice(0))
    DU.hs.push({
      i: ++DU.hN,
      n: DU.n,
      k: h.k,
      s: +h.s.toFixed(2),
      d: +h.d.toFixed(2),
      v: +h.v.toFixed(1),
      T: DU.sala.ahora(),
    });
  DU.hs = DU.hs.slice(-5);
  empuja();
};
const leerSalida = (s) => {
  if (!s || ent(s.n, 1, 1e6) == null || num(s.T, 0, 1e14) == null || !Array.isArray(s.q)) return null;
  const q = [...new Set(s.q)];
  if (q.length < 2 || q.length > 4 || !q.every((y) => ent(y, 1, PERSONA) != null)) return null;
  return { n: s.n, T: s.T, q, h: ent(s.h, 1, PERSONA) || q[0] };
};
const leerMarcador = (m) => {
  if (!m || ent(m.k, 0, 9999) == null || !m.l || typeof m.l !== 'object') return null;
  const l = Object.entries(m.l).slice(0, 12);
  if (
    !l.every(
      ([y, v]) => ent(+y, 1, PERSONA) && Array.isArray(v) && v.length === 2 && v.every((x) => ent(x, 0, 99999) != null),
    )
  )
    return null;
  return { k: m.k, l: Object.fromEntries(l) };
};
/* nada de lo que llega se usa sin revisar */
const leer = (m) => {
  const as = sanear(m.as)[0],
    f = m.fin && typeof m.fin === 'object' ? m.fin : null,
    o = {
      as: Object.fromEntries(VISTE.map((k) => [k, as[k]])),
      igual: m.ver === VER,
      sin: !!m.sin,
      mi: !!m.mi,
      sig: ent(m.sig, 1, STC.length - 1),
      fin: f && ent(f.n, 1, 1e6) != null ? { n: f.n, t: num(f.t, 0, 36000), s: num(f.s, 0, 1e5) || 0 } : null,
      gs: Array.isArray(m.gs) ? m.gs.slice(0, 6).map(golpe).filter(Boolean) : [],
      hs: Array.isArray(m.hs) ? m.hs.slice(0, 6).map(habil).filter(Boolean) : [],
      fr:
        Array.isArray(m.fr) && ent(m.fr[0], 0, 99) != null && ent(m.fr[1], 0, 1e6) != null
          ? [m.fr[0], m.fr[1]]
          : [0, 0],
      sal: leerSalida(m.sal),
      mar: leerMarcador(m.mar),
    };
  for (const k of ['n', 'cor', 'lis', 'c', 'px', 'pas', 'marN']) o[k] = ent(m[k], 0, 1e6) || 0;
  if (m.cfg && typeof m.cfg === 'object') {
    const tr = ent(m.cfg.tr, 0, STC.length - 1),
      dia = ent(m.cfg.dia, 20200101, 21000101);
    if (tr != null && dia != null) o.cfg = { tr, dia, reg: limpiaNormas(m.cfg.reg) };
  }
  return o;
};
/* el tramo que viene, si las reglas dicen que cambie; lo decide quien manda */
const siguiente = () => {
  const r = EST.norma.sig,
    n = STC.length - 1;
  if (r === 'orden') return (sv.stage % n) + 1;
  if (r !== 'azar') return null;
  const l = STC.map((_, i) => i).filter((i) => i && i !== sv.stage);
  return l[Math.floor(Math.random() * l.length)];
};
export const proxima = () => DU.sig;
/* pasar a la pista siguiente: lo puede pedir cualquiera cuando todos terminaron */
export const pasa = () => {
  if (!DU.sala) return;
  if (!DU.sala.anfitrion) {
    DU.pas = DU.n;
    return empuja();
  }
  if (DU.sig == null || !finales()) return;
  sv.stage = DU.sig;
  DU.dia = 0;
  save();
  revisaPista();
  DU.avisa();
};

/* ── quien manda reparte puntos y da la salida ── */
const cuenta = () => {
  DU.marN = DU.n;
  DU.mar = reparte();
};
/* los que pueden correr la que viene: { van: listos, faltan } */
export const listos = () => {
  const k = DU.n + 1,
    l = presentes().filter((q) => q.igual),
    va = (q) => q.sin && q.lis === k && q.c === DU.c && q.px === DU.c;
  return { van: l.filter(va), faltan: l.filter((q) => !va(q)) };
};
const arbitra = () => {
  if (!DU.sala || !DU.sala.anfitrion) return;
  if (DU.sal && finales() && DU.marN < DU.n) {
    cuenta();
    DU.sig = siguiente();
    empuja();
  }
  if (DU.n && DU.sig != null && presentes().some((q) => q.pas === DU.n)) return pasa();
  const k = DU.n + 1,
    { van, faltan } = listos();
  if (DU.lis !== k || DU.px !== DU.c || !van.length || (faltan.length && DU.ya !== k)) return;
  if (DU.sal && DU.marN < DU.n) cuenta(); // salen sin esperar a uno que sigue en pista
  if (campeon()) DU.mar = { k: 0, l: {} }; // empieza otra serie
  // con más de dos, el puesto de salida rota de una carrera a otra
  const q = [yo(), ...van.map((x) => x.yo)],
    r = q.length > 2 ? (k - 1) % q.length : 0;
  const s = { n: k, T: DU.sala.ahora() + 5800, q: [...q.slice(r), ...q.slice(0, r)], h: yo() };
  acepta(s);
  empuja();
  setTimeout(empuja, 250);
};
/* sale ya con los que dijeron «listo», sin esperar a los demás */
export const sinEsperar = () => {
  DU.ya = DU.n + 1;
  if (DU.lis !== DU.n + 1) listo();
  else arbitra();
};
let alSalir = 0;
const corriendo = () =>
  DU.cor === DU.n && DU.n > 0 && !(DU.fin && DU.fin.n === DU.n) && EST.mode === 'amigo' && EST.state !== 'menu';
const acepta = (s) => {
  if (!s || s.n <= DU.n) return;
  const falta = s.T - DU.sala.ahora(),
    voy = s.q.includes(yo());
  if (voy && (falta < -1500 || falta > 20000)) return; // salida vieja, de antes de recargar la página
  DU.n = s.n;
  DU.sal = s;
  DU.fin = null;
  DU.fines = {};
  DU.gs = [];
  DU.hs = [];
  if (voy) {
    DU.cor = s.n;
    clearTimeout(alSalir);
    alSalir = setTimeout(() => DU.sala && DU.larga(), max(0, falta - 4500));
  }
  DU.avisa();
};
export const listo = () => {
  if (!DU.sala) return;
  DU.lis = DU.lis === DU.n + 1 ? 0 : DU.n + 1;
  if (DU.lis) DU.nuevas = [];
  else DU.ya = 0;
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
export const FRASES = ['¡Dale!', 'Buena carrera', 'Otra más', 'Espérenme', '¡Qué suerte!', 'Esta es mía'];
let fraseT = 0;
export const di = (i) => {
  const hoy = performance.now();
  if (!DU.sala || !FRASES[i] || hoy - fraseT < 1200) return false;
  fraseT = hoy;
  DU.fr = [i, DU.fr[1] + 1];
  empuja();
  return true;
};

/* ── entrar y salir ── */
const olvida = () => {
  Object.assign(DU, { n: 0, cor: 0, lis: 0, px: 0, fin: null, sal: null, mar: { k: 0, l: {} }, marN: 0, fines: {} });
  Object.assign(DU, {
    gs: [],
    gN: 0,
    hs: [],
    hN: 0,
    fr: [0, 0],
    otros: [],
    cfg: null,
    sig: null,
    pas: 0,
    ya: 0,
    nuevas: [],
    noms: {},
  });
  Object.assign(DU, { llena: false, echado: false, reg: null, dia: 0 });
  olvidaMovs();
};
const estado = (p, m) => {
  const q = leer(m),
    i = DU.otros.findIndex((x) => x.yo === p.yo),
    a = DU.otros[i],
    manda = p.yo === DU.sala.jefe;
  q.yo = p.yo;
  q.p = p;
  if (i < 0) DU.otros.push(q);
  else DU.otros[i] = q;
  ordena();
  DU.llena = false;
  // dos sin nombre no se pueden llamar igual
  DU.noms[q.yo] = q.as.nom || (DU.otros.length > 1 ? 'Piloto ' + (1 + DU.sala.mesa.indexOf(q.yo)) : 'Tu amigo');
  if (q.fin && q.fin.n === DU.n) DU.fines[q.yo] = { t: q.fin.t, s: q.fin.s };
  if (a && q.fr[1] > a.fr[1]) DU.dicen(q.yo, FRASES[q.fr[0]]);
  if (DU.sala.anfitrion) {
    // recargué la página: sigo la cuenta y el marcador de los demás
    if (q.n > DU.n && !corriendo()) {
      DU.n = q.n;
      DU.sal = q.sal;
      DU.marN = q.marN;
      if (q.mar) DU.mar = q.mar;
      if (q.fin && q.fin.n === DU.n) DU.fines[q.yo] = { t: q.fin.t, s: q.fin.s };
    }
  } else if (manda) {
    if (q.cfg) {
      const v = DU.cfg;
      if (v) {
        const l = NORMAS.map((x) => x[0]).filter((k) => v.reg[k] !== q.cfg.reg[k]);
        DU.nuevas = [...new Set([...DU.nuevas, ...l])];
      }
      DU.cfg = q.cfg;
      EST.norma = q.cfg.reg;
    }
    if (q.c !== DU.c) {
      DU.c = q.c;
      DU.lis = 0;
    }
    DU.sig = q.sig;
    if (q.n > DU.n && !corriendo()) {
      acepta(q.sal);
      if (q.n > DU.n) {
        DU.n = q.n;
        DU.sal = q.sal;
        DU.fines = {};
      }
    }
    if (q.mar && q.n === DU.n) {
      DU.mar = q.mar;
      DU.marN = q.marN;
    }
  }
  arbitra();
  const ve = (x) => JSON.stringify([x.as, x.n, x.lis, x.c, x.px, x.fin, x.mar, x.sig, x.igual, x.cfg]);
  DU.avisa(!!a && ve(a) === ve(q));
};
const ordena = () => {
  const M = DU.sala.mesa;
  DU.otros.sort((a, b) => M.indexOf(a.yo) - M.indexOf(b.yo));
};
export const entra = (clave, anfitrion) => {
  sale();
  olvida();
  DU.c = anfitrion ? 1 : 0;
  EST.norma = anfitrion ? reglas() : null;
  cfgA = anfitrion ? JSON.stringify(config()) : '';
  DU.sala = new Sala(clave, anfitrion, {
    mio,
    estado,
    foto: llegaFoto,
    voz: (p, t) => DU.voz(p.yo, t),
    cambio: () => {
      arbitra(); // si alguien se cayó, los demás pueden estar esperando por él
      DU.avisa();
    },
    llega: (p) => olvidaMovs(p.yo),
    llena: () => {
      if (hayOtro()) return;
      DU.llena = true;
      DU.avisa();
    },
    fuera: () => {
      DU.echado = true;
      DU.avisa();
    },
    adios: (p) => {
      DU.otros = DU.otros.filter((q) => q.yo !== p.yo);
      arbitra();
      DU.avisa();
    },
    /* cambió quién manda */
    mando: () => {
      if (DU.sala.anfitrion) {
        DU.reg = EST.norma || reglas();
        if (DU.cfg) {
          DU.dia = DU.cfg.dia;
          sv.stage = DU.cfg.tr;
        }
        cfgA = JSON.stringify(config());
        EST.norma = DU.reg;
      } else {
        DU.reg = null;
        DU.dia = 0;
        DU.ya = 0;
      }
      DU.alMandar(DU.sala.anfitrion);
      DU.avisa();
    },
  });
};
export const sale = () => {
  if (!DU.sala) return;
  clearTimeout(alSalir);
  DU.sala.cierra();
  DU.sala = null;
  EST.norma = null;
  olvida();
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

/* cómo se ven los vehículos de los demás. Si un color se parece al mío o al de otro que ya salió, se cambia aquí por el
   más distinto de todos, para no confundirlos */
const lejos = (a, b) => [16, 8, 0].reduce((s, k) => s + Math.abs(((a >> k) & 255) - ((b >> k) & 255)), 0);
export const ropas = (l) => {
  const usados = [sv.c1],
    cerca = (c) => Math.min(...usados.map((u) => lejos(c, u)));
  return l.map((y) => {
    const q = DU.otros.find((x) => x.yo === y),
      a = { ...(q ? q.as : {}) };
    if (a.c1 == null || cerca(a.c1) < 130) {
      const z = RIV.reduce((x, v) => (cerca(v[0]) > cerca(x[0]) ? v : x));
      [a.c1, a.c2] = z;
      a.c3 = z[5];
    }
    usados.push(a.c1);
    return a;
  });
};
export { DU, corrido, enSala, jefe };
