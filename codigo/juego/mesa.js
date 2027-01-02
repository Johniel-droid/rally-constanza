import { EST } from '../nucleo/estado.js';

/* ═════════ LO QUE SE SABE DE LA SALA ═════════ el estado común; lo llena duelo.js y lo leen los demás */
export const DU = {
  sala: null,
  n: 0, // número de carrera
  cor: 0, // última carrera en la que salí yo
  lis: 0, // para qué carrera dije «listo»
  c: 1, // versión de la pista elegida; al cambiar, los «listo» de antes no valen
  px: 0, // versión que ya tengo armada
  fin: null, // cómo terminé: { n, t, s }
  sal: null, // salida acordada: { n, T, q, h } en el reloj común; q: quiénes corren, en orden de salida; h: quién mandaba
  mar: { k: 0, l: {} }, // marcador: carreras contadas y, por persona, [ganadas, puntos]
  marN: 0, // última carrera contada
  fines: {}, // cómo terminó cada quien en la carrera n: { t, s }
  noms: {}, // nombres, también de los que ya se fueron
  sig: null, // tramo que viene después de esta carrera, si las reglas dicen que cambie
  pas: 0, // carrera después de la cual pedí pasar a la pista siguiente
  ya: 0, // carrera que quien manda quiere arrancar con los que estén listos
  nuevas: [], // reglas que cambió quien manda desde la última vez que dije «listo»
  gs: [], // mis últimos golpes, para que se vean del otro lado
  gN: 0,
  hs: [], // las últimas habilidades que usé
  hN: 0,
  fr: [0, 0], // mi última frase: cuál y su número
  otros: [], // lo último que dijo cada uno, en el orden de la sala
  cfg: null, // pista y reglas que mandó quien manda
  llena: false,
  echado: false,
  avisa: () => {}, // estas las pone la interfaz
  larga: () => {},
  alSalir: () => {},
  alMandar: () => {},
  dicen: () => {},
  voz: () => {}, // la pone audio/charla.js
  get otro() {
    return this.otros[0] || null;
  },
};
export const enSala = () => !!DU.sala;
export const amigo = () => EST.mode === 'amigo' && !!DU.sala;
export const yo = () => (DU.sala ? DU.sala.yo : 0);
export const de = (y) => DU.otros.find((q) => q.yo === y) || null;
export const vivo = (q) => !!q && DU.sala.con(q.p);
/* los que están conectados ahora */
export const presentes = () => (DU.sala ? DU.otros.filter(vivo) : []);
export const hayOtro = () => presentes().length > 0;
export const nombre = (y) => DU.noms[y] || 'Tu amigo';
export const jefe = () => (DU.sala && !DU.sala.anfitrion ? de(DU.sala.jefe) : null);
/* quiénes corren la carrera en marcha, sin mí */
export const rivales = () => (DU.sal ? DU.sal.q.filter((y) => y !== yo()) : []);
/* segundos desde la salida, por el reloj común */
export const corrido = () => (DU.sala && DU.sal ? (DU.sala.ahora() - DU.sal.T) / 1000 : 0);

/* sigue corriendo: salió en esta carrera y no lleva mucho callado */
const corre = (q) => !!q && q.cor === DU.n && performance.now() - q.p.visto < 20000;
/* ── ¿quién ganó? ── cada uno: { y, e: meta | pista | fuera | ido, t, s }, de primero a último */
export const clasif = () => {
  if (!DU.sal || DU.sal.n !== DU.n) return [];
  const O = { meta: 0, pista: 1, fuera: 2, ido: 3 };
  return DU.sal.q
    .map((y) => {
      const f = y === yo() ? (DU.fin && DU.fin.n === DU.n ? DU.fin : null) : DU.fines[y],
        q = de(y);
      if (f) return { y, e: f.t != null ? 'meta' : 'fuera', t: f.t, s: f.s };
      return {
        y,
        e: y === yo() ? (DU.cor === DU.n ? 'pista' : 'ido') : corre(q) ? 'pista' : 'ido',
        t: null,
        s: 0,
      };
    })
    .sort((a, b) => O[a.e] - O[b.e] || (a.e === 'meta' ? a.t - b.t : b.s - a.s));
};
/* todos los que corrían ya terminaron o se fueron */
export const finales = () => DU.n > 0 && !!DU.sal && DU.sal.n === DU.n && !clasif().some((q) => q.e === 'pista');
const igual = (a, b) =>
  a.e === b.e && (a.e === 'meta' ? Math.abs(a.t - b.t) < 0.0005 : a.e === 'fuera' && Math.abs(a.s - b.s) < 1);
/* mi puesto; null si todavía puede cambiar */
export const puesto = () => {
  const l = clasif(),
    i = l.findIndex((q) => q.y === yo());
  if (i < 0 || l[i].e === 'pista' || (l[i].e === 'fuera' && l.some((q) => q.e === 'pista'))) return null;
  return 1 + l.findIndex((q) => igual(q, l[i]));
};
/* 1 gané, -1 no, 0 empate arriba, null todavía no se sabe */
export const resultado = () => {
  const l = clasif(),
    p = puesto();
  if (p == null) return l.some((q) => q.e === 'meta') ? -1 : null;
  if (p > 1) return -1;
  return l[1] && l.filter((q) => igual(q, l[0])).length > 1 ? 0 : 1;
};

/* ── marcador ── por ganadas, o por puntos en un número fijo de carreras */
export const PUNTOS = [10, 7, 5, 3];
export const reparte = () => {
  const l = clasif(),
    m = { k: DU.mar.k + 1, l: { ...DU.mar.l } };
  const solo = l.length && l[0].e !== 'ido' && !(l[1] && igual(l[0], l[1]));
  l.forEach((q, i) => {
    const [g, p] = m.l[q.y] || [0, 0],
      j = l.findIndex((x) => igual(x, q)),
      x = q.e === 'meta' ? PUNTOS[j < 0 ? i : j] : q.e === 'fuera' ? 1 : 0;
    m.l[q.y] = [g + (solo && !i ? 1 : 0), p + x];
  });
  return m;
};
export const porPuntos = () => !!EST.norma && EST.norma.serie[0] === 'p';
/* el marcador de primero a último: [quién, ganadas, puntos] */
export const tabla = () => {
  const i = porPuntos() ? 2 : 1;
  return Object.entries(DU.mar.l)
    .map(([y, [g, p]]) => [+y, g, p])
    .sort((a, b) => b[i] - a[i] || b[3 - i] - a[3 - i]);
};
/* quién ganó la serie; 0 si sigue. Por puntos, si quedan empatados se corre una más */
export const campeon = () => {
  const r = EST.norma ? EST.norma.serie : '0',
    t = tabla();
  if (r === '0' || !t.length) return 0;
  if (r[0] !== 'p') return t[0][1] >= +r ? t[0][0] : 0;
  if (DU.mar.k < +r.slice(1)) return 0;
  return t[1] && t[0][2] === t[1][2] && t[0][1] === t[1][1] ? 0 : t[0][0];
};
export const serie = () => {
  const c = campeon();
  return !c ? 0 : c === yo() ? 1 : -1;
};
