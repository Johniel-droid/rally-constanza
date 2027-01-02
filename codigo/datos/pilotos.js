/* ═════════ PILOTOS ═════════
   Lo que se puede escoger del piloto. En el guardado va en `sv.pi`; lo que no se ha tocado sale de los colores del carro */
export const CASCOS = ['Integral', 'De rally', 'Clásico', 'De monte'];
export const DISENOS = [
  'Liso',
  'Franja',
  'Rayo',
  'Cuadros',
  'Bandera',
  'Sol',
  'Llamas',
  'Mitades',
  'Enduro',
  'Circuito',
];
export const VISORES = ['Ahumado', 'Dorado', 'Azul', 'Transparente', 'Espejado'];
export const TRAJES = ['Hombros', 'Franjas', 'Banda cruzada', 'Mitades', 'Liso', 'Circuito', 'Fragmentos', 'Camuflaje'];
export const CUERPOS = ['Delgado', 'Normal', 'Fuerte'];
export const CARAS = ['Sin barba', 'Bigote', 'Barba'];
export const COPILOTOS = ['Igual', 'Colores al revés', 'Casco blanco'];
export const PIELES = [0xf1c9a5, 0xdba67c, 0xb97a50, 0x8e5733, 0x5e3820];
export const LENTES = [0x14181c, 0xd99a2b, 0x2f6fd0, 0xbfd6de, 0x7a3fe0];
/* los de la competencia: [casco, diseño, visor, diseño del traje, piel] */
const RIVALES = [
  [0, 2, 0, 1, 1],
  [1, 1, 0, 0, 2],
  [3, 6, 2, 2, 3],
  [0, 3, 1, 3, 0],
  [1, 7, 0, 1, 4],
  [2, 5, 0, 0, 2],
  [0, 4, 2, 2, 1],
];
/* el piloto completo, con lo que falte sacado del carro */
export const pilotoDe = ({ pi = {}, c1, c2 }) => ({
  ca: pi.ca ?? 3,
  cd: pi.cd ?? 8,
  vi: pi.vi ?? 4,
  td: pi.td ?? 5,
  cu: pi.cu ?? 1,
  ba: pi.ba ?? 0,
  co: pi.co ?? 0,
  k1: pi.k1 ?? c2,
  k2: pi.k2 ?? 0xe9e6df,
  t1: pi.t1 ?? 0xe9e6df,
  t2: pi.t2 ?? c2,
  gu: pi.gu ?? 0x2b2f34,
  pl: pi.pl ?? PIELES[2],
});
export const rivalDe = (i, c1, c2) => {
  const [ca, cd, vi, td, pl] = RIVALES[i % RIVALES.length];
  return pilotoDe({ pi: { ca, cd, vi, td, pl: PIELES[pl], cu: i % 3, ba: (i * 2) % 3 }, c1, c2 });
};
/* el copiloto, a partir del piloto */
export const copilotoDe = (q) => ({
  ...q,
  ba: q.ba ? 0 : 1,
  cu: q.cu === 1 ? 0 : 1,
  ...(q.co === 1 ? { k1: q.k2, k2: q.k1, t1: q.t2, t2: q.t1 } : q.co === 2 ? { k1: 0xe9e4d8, cd: 1 } : {}),
});
