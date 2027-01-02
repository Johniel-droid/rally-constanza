import { VOL } from '../datos/ajustes.js';
import { CLIMAS } from '../datos/climas.js';
import { limpiaNormas } from '../datos/normas.js';
import { ADORNOS, AROS, BUTACAS, CAMBIOS, FRENTES, JAULAS, LUCES, PALANCAS, RELOJES } from '../datos/interiores.js';
import { CARAS, CASCOS, COPILOTOS, CUERPOS, DISENOS, TRAJES, VISORES } from '../datos/pilotos.js';
import { ALE, DIS, EMB, MOD, RINN, VID } from '../datos/vehiculos.js';
import { EST } from './estado.js';

/* ═════════ GUARDADO ═════════
   Lo que hay en el navegador puede venir de otra versión, estar a medias o traer cualquier cosa. Se lee así:
   texto → objeto → cada campo por su regla (si no vale, el valor de fábrica) → migraciones → `sv`.
   Si hubo que descartar algo, el original queda intacto en la copia de respaldo. */
const KEY = 'rally-constanza-2';
const VIEJA = 'rally-constanza-1';
export const RESPALDO = KEY + '-respaldo';
export const VERSION = 10;

const num = (v) => typeof v === 'number' && isFinite(v);
const obj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/* cada regla devuelve el valor bueno, o undefined si no sirve */
const entero = (a, z) => (v) => (Number.isInteger(v) && v >= a && v <= z ? v : undefined);
const entre = (a, z) => (v) => (num(v) && v >= a && v <= z ? v : undefined);
const color = entero(0, 0xffffff);
const logico = (v) => (typeof v === 'boolean' ? v : undefined);
const uno =
  (...l) =>
  (v) =>
    l.includes(v) ? v : undefined;
const texto = (r) => (v) => (typeof v === 'string' && r.test(v) ? v : undefined);
const quizas = (f) => (v) => (v === null ? null : f(v));
const campos = (q) => (v) => {
  if (!obj(v)) return undefined;
  const o = {};
  for (const k in q) {
    const x = q[k](v[k]);
    if (x !== undefined) o[k] = x;
  }
  return o;
};
const terna = (v) => (Array.isArray(v) && v.length === 3 && v.every((c) => color(c) !== undefined) ? v : undefined);
/* un rally a medias (ver juego/rally_guardado.js). Si algo no cuadra se pierde el rally, no lo demás */
const lista = (n, f) => (v) =>
  Array.isArray(v) && (n ? v.length === n : v.length > 1 && v.length < 40) && v.every((x) => f(x) !== undefined)
    ? v
    : undefined;
const DANO = {
  m: entre(0, 1),
  d: entre(-0.2, 0.2),
  c: entre(0, 1),
  z: lista(4, entre(0, 1)),
  r: lista(4, entero(0, 2)),
};
const RALLY = {
  r: entero(0, 9),
  i: entero(1, 40),
  T: lista(8, entre(0, 1e6)),
  f: lista(7, entre(0, 1)),
  c: lista(0, uno(...CLIMAS.map((q) => q[0]))),
  d: quizas((v) => entera(DANO, v)),
  k: logico,
  lv: entero(0, 3),
  a: entero(0, 1),
};
const entera = (q, v) => {
  if (!obj(v)) return undefined;
  const o = campos(q)(v);
  return Object.keys(o).length === Object.keys(q).length ? o : undefined;
};
const rally = (v) => entera(RALLY, v);
const CUADRO = 17; // números por cuadro de la grabación (ver nucleo/foto.js)
const grabacion = (v) =>
  Array.isArray(v) &&
  v.length > 1 &&
  v.length < 6000 &&
  v.every((f) => Array.isArray(f) && f.length === CUADRO && f.every(num))
    ? v
    : null;
/* un récord vale por su tiempo; si la grabación del fantasma está dañada se pierde ella, no el récord */
const record = (v) => {
  if (!obj(v) || !num(v.t) || v.t < 5 || v.t > 7200) return undefined;
  return { t: v.t, rec: grabacion(v.rec), spl: Array.isArray(v.spl) ? v.spl.filter(num).slice(0, 3) : [] };
};
const records = (v) => {
  if (!obj(v)) return undefined;
  const o = {};
  for (const k of Object.keys(v)) {
    const r = record(v[k]);
    if (r) o[k] = r;
  }
  return o;
};

/* campo: [regla, valor de fábrica]; sin valor de fábrica, el campo es opcional */
const CAMPOS = {
  c1: [color, 0xf1ece0],
  c2: [color, 0xe8431c],
  c3: [color, 0xf4efe2],
  rc: [color, 0xd9a13a],
  n: [texto(/^\d{1,3}$/), '25'],
  nom: [texto(/^[^<>]{0,14}$/), ''],
  level: [entero(0, 3), 1],
  clima: [uno(...CLIMAS.map((q) => q[0])), 'tramo'],
  rada: [logico, true],
  racl: [uno('tramo', 'cambia'), 'cambia'],
  rally: [rally],
  stage: [entero(0, 27), 0],
  ruta: [entero(0, 6), 0],
  snd: [logico, true],
  caja: [uno('auto', 'semi', 'manual'), 'auto'],
  coach: [logico, true],
  dano: [uno('real', 'suave'), 'real'],
  mod: [entero(0, MOD.length - 1), 0],
  dis: [entero(0, DIS.length - 1), 0],
  ale: [entero(0, ALE.length - 1), 1],
  rn: [entero(0, RINN.length - 1), 0],
  vd: [entero(0, VID.length - 1), 0],
  emb: [entero(0, EMB.length - 1), 0],
  pat: [entero(0, 3), 1],
  // el interior (datos/interiores.js); lo que falta es lo de serie
  inr: [
    campos({
      re: entero(0, RELOJES.length - 1),
      ca: entero(0, FRENTES.length - 1),
      ar: entero(0, AROS.length - 1),
      as: entero(0, BUTACAS.length - 1),
      ja: entero(0, JAULAS.length - 1),
      pa: entero(0, PALANCAS.length - 1),
      ad: entero(0, ADORNOS.length - 1),
      cm: entero(0, CAMBIOS.length - 1),
      lu: entero(0, LUCES.length - 1),
      ct: color,
      cf: color,
      cj: color,
      cc: color,
      cv: color,
    }),
  ],
  // el piloto (datos/pilotos.js); lo que falta sale de los colores del carro
  pi: [
    campos({
      ca: entero(0, CASCOS.length - 1),
      cd: entero(0, DISENOS.length - 1),
      vi: entero(0, VISORES.length - 1),
      td: entero(0, TRAJES.length - 1),
      cu: entero(0, CUERPOS.length - 1),
      ba: entero(0, CARAS.length - 1),
      co: entero(0, COPILOTOS.length - 1),
      k1: color,
      k2: color,
      t1: color,
      t2: color,
      gu: color,
      pl: color,
    }),
  ],
  far: [entero(0, 1), 0],
  t: [records, {}],
  ant: [records],
  modo: [texto(/^[a-z]{2,8}$/)],
  cam: [entero(0, 3)],
  guia: [entero(0, 2)],
  cal: [quizas(entero(0, 5))],
  aut2: [entero(0, 5)],
  baj: [entero(-1, 2), 0],
  autK: [(v) => (typeof v === 'string' && v.length < 400 ? v : undefined)],
  fps: [logico],
  tac: [uno('botones', 'lados', 'palanca', 'timon', 'volante', 'inclina'), 'botones'],
  tam: [entero(0, 2), 1],
  sens: [entero(0, 2), 1],
  zur: [logico, false],
  letra: [entero(0, 3), 1],
  // avisos del copiloto: curvas, rampas, piso y pasos, voz
  avc: [logico, true],
  avr: [logico, true],
  avp: [logico, true],
  avv: [logico, true],
  gasa: [logico, false],
  plj: [logico, true], // manual en el celular: palanca con gas solo, o todos los pedales
  pant: [logico, true],
  esp: [logico, true],
  noms: [logico, true],
  lar: [logico, true], // minijuego de arranque
  aca: [entero(0, 4), 0],
  es: [
    (v) =>
      obj(v)
        ? Object.fromEntries(
            Object.entries(v).filter(([k, b]) => /^[a-z0-9-]{3,24}$/.test(k) && Number.isInteger(b) && b > 0 && b < 8),
          )
        : undefined,
  ],
  reg: [(v) => (obj(v) ? limpiaNormas(v) : undefined)],
  rep: [
    (v) => {
      if (!obj(v)) return undefined;
      const { repa, repn, repf } = limpiaNormas(v);
      return { repa, repn, repf };
    },
  ], // cómo se repara en carrera, con las mismas reglas de la sala
  hi: [
    campos({
      m: entero(0, 1e12),
      car: entero(0, 1e9),
      gan: entero(0, 1e9),
      abn: entero(0, 1e9),
      rep: entero(0, 1e9),
      seg: entero(0, 1e12),
      sal: entero(0, 1e9),
      carn: entero(0, 1e9),
      dad: entero(0, 1e9),
    }),
  ],
  copas: [entero(0, 1e6)],
  les: [entero(0, 20)],
  lh: [(v) => (Array.isArray(v) && v.length < 40 ? v.map((q) => (q ? 1 : 0)) : undefined)],
  cv: [campos({ dist: entre(0.65, 1.6), alt: entre(0.6, 1.7), vib: entre(0, 1), fov: entre(0.85, 1.2) })],
  vol: [
    campos({
      motor: entre(0, 1),
      efectos: entre(0, 1),
      ambiente: entre(0, 1),
      musica: entre(0, 1),
      voz: entre(0, 1),
      amigos: entre(0, 1),
    }),
  ],
  fab: [entero(0, 99)],
  v: [entero(0, 1e6)],
};

/* limpia un guardado cualquiera. Devuelve [datos sanos, campos que hubo que corregir]. Lo que no conoce lo conserva. */
export const sanear = (x) => {
  const d = {},
    mal = [];
  if (!obj(x)) x = {};
  for (const k of Object.keys(x)) if (!(k in CAMPOS) && k !== '__proto__') d[k] = x[k];
  for (const k in CAMPOS) {
    const [regla, fab] = CAMPOS[k],
      v = x[k] === undefined ? undefined : regla(x[k]);
    if (x[k] !== undefined && (v === undefined || JSON.stringify(v) !== JSON.stringify(x[k]))) mal.push(k);
    if (v !== undefined) d[k] = v;
    else if (fab !== undefined) d[k] = k === 't' ? {} : fab;
  }
  return [d, mal];
};

/* ── migraciones: MIG[n] lleva de la versión n a la n+1 ── */
const SERIE0 = [0xf1ece0, 0xe8431c, 0xf4efe2];
const MIG = {
  /* 1 → 2: llegan los modelos de la guía. La Enduro pasa del puesto 2 al 5, y quien no pintó a su gusto
     recibe los colores de serie de su modelo */
  1: (d) => {
    if (d.fab === 2) return;
    d.fab = 2;
    const deSerie = [SERIE0, ...MOD.map((m) => m.col)].some((q) => q[0] === d.c1 && q[1] === d.c2 && q[2] === d.c3);
    if (!deSerie || d.veh) return;
    const m = MOD[d.mod];
    [d.c1, d.c2, d.c3, d.rc] = m.col;
    d.dis = m.ds;
    d.rn = m.rs;
    d.ale = 1;
  },
  /* 2 → 3: aparece el número de versión; los datos no cambian */
  2: () => {},
  /* 3 → 4: cambian los pisos y los trazados, así que los tiempos de antes no son comparables. No se borran:
     pasan a `ant`, sin la grabación, y los tramos empiezan con el marcador en cero */
  3: (d) => {
    const v = Object.keys(d.t).filter((k) => /^(r3-|mx1-)/.test(k));
    if (v.length) d.ant = d.ant || {};
    for (const k of v) {
      d.ant[k] = { t: d.t[k].t, rec: null, spl: d.t[k].spl };
      delete d.t[k];
    }
  },
  /* 4 → 5: llegan los tramos nuevos y la lista va de corto a largo; el elegido sigue siendo el mismo lugar. El juego
     deja las motos: los tiempos de moto pasan a `ant`, sin la grabación, y si estabas en una, el carro recupera sus colores */
  4: (d) => {
    d.stage = d.veh ? 5 : ([0, 5, 6, 7, 8, 9][d.stage] ?? 0);
    if (d.veh) {
      const q = obj(d.pc) && terna(d.pc[0]);
      [d.c1, d.c2, d.c3] = q || MOD[d.mod].col;
    }
    for (const k of ['veh', 'mm', 'md', 'cas', 'rcm', 'pc']) delete d[k];
    for (const k of Object.keys(d.t))
      if (/-moto/.test(k)) {
        (d.ant = d.ant || {})[k] = { t: d.t[k].t, rec: null, spl: d.t[k].spl };
        delete d.t[k];
      }
  },
  /* 5 → 6: en el celular se empieza con flechas; deslizar sigue estando, pero hay que escogerlo */
  5: (d) => {
    if (d.tac === 'volante') d.tac = 'botones';
  },
  /* 6 → 7: la calidad se elige sola según el equipo. Todos pasan a automática y se mide de nuevo */
  6: (d) => {
    delete d.cal;
    delete d.aut2;
  },
  /* 7 → 8: cinco tramos nuevos metidos por largo en la lista; el elegido sigue siendo el mismo lugar */
  7: (d) => {
    d.stage = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 13, 15, 17][d.stage] ?? 0;
  },
  /* 8 → 9: seis tramos más, también por largo */
  8: (d) => {
    d.stage = [0, 1, 2, 3, 5, 7, 8, 9, 10, 11, 12, 14, 15, 17, 18, 20, 21, 23][d.stage] ?? 0;
  },
  /* 9 → 10: cuatro tramos de nieve, y los diez carros son otros. Quien llevaba los colores de serie del viejo estrena los del nuevo; quien
     pintó a su gusto se queda con lo suyo */
  9: (d) => {
    if (d.stage > 12) d.stage += 4; // los cuatro de nieve van en medio de la lista
    const V = [
      [0x0b3b8c, 0xffd700, 0xf4efe2],
      [0xf5f5f5, 0xd92121, 0x1d3f86],
      [0xf4f1e8, 0xc9361f, 0x3a3f45],
      [0xd61f26, 0xffffff, 0x25272b],
      [0x1548b0, 0x9fd12b, 0xffffff],
      [0x14233f, 0xe8391c, 0xf4efe2],
      [0xc4202c, 0xfff3da, 0x25272b],
      [0x2f8f3a, 0xf4efe2, 0xf2a516],
      [0x14233f, 0xf4efe2, 0xe8431c],
      [0xf2b61c, 0x25272b, 0xfff3da],
    ][d.mod];
    if (!V || V[0] !== d.c1 || V[1] !== d.c2 || V[2] !== d.c3) return;
    const m = MOD[d.mod];
    [d.c1, d.c2, d.c3, d.rc] = m.col;
    d.dis = m.ds;
    d.rn = m.rs;
  },
};
export const migrar = (d) => {
  let v = d.v || (d.fab === 2 ? 2 : 1);
  for (; v < VERSION; v++) MIG[v](d);
  d.v = v; // uno más nuevo que este juego se queda con su número
  return d;
};

/* de texto a datos listos. Nunca falla. */
export const interpretar = (txt, viejo) => {
  let x = null,
    roto = false;
  try {
    x = JSON.parse(txt);
  } catch (e) {
    roto = true;
  }
  if (!roto && x !== null && !obj(x)) roto = true;
  if (x === null && viejo) {
    // los tiempos de la primera versión son de otros tramos: solo pasa la configuración
    try {
      x = { ...JSON.parse(viejo), t: {} };
    } catch (e) {}
  }
  const [d, mal] = sanear(x);
  return { d: migrar(d), mal, roto };
};

const leer = (k) => {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
};
const escribir = (k, v) => {
  try {
    localStorage.setItem(k, v);
    return true;
  } catch (e) {
    return false;
  }
};

const crudo = leer(KEY);
const r = interpretar(crudo, leer(VIEJA));
if (crudo && (r.roto || r.mal.length)) escribir(RESPALDO, crudo);
export const sv = r.d;
/* qué pasó al leer y al guardar, para avisar en el menú */
export const AVISO = {
  leer: r.roto
    ? 'Tu partida guardada estaba dañada y no se pudo leer. Empiezas con la configuración de fábrica.'
    : r.mal.length
      ? 'Una parte de tu partida guardada estaba dañada y se corrigió. El resto sigue igual.'
      : '',
  mal: r.mal,
  guardar: '',
};
export const save = () => {
  let ok = escribir(KEY, JSON.stringify(sv));
  if (!ok) {
    // sin espacio: primero se sacrifica el respaldo y luego los fantasmas, nunca los tiempos
    try {
      localStorage.removeItem(RESPALDO);
    } catch (e) {}
    ok = escribir(KEY, JSON.stringify(sv));
    if (!ok) {
      const t = {};
      for (const k in sv.t) t[k] = { ...sv.t[k], rec: null };
      ok = escribir(KEY, JSON.stringify({ ...sv, t }));
    }
  }
  AVISO.guardar = ok ? '' : 'Este navegador no deja guardar. Tus tiempos se perderán al cerrar la página.';
  return ok;
};
EST.sound = sv.snd;
Object.assign(VOL, sv.vol || {});
