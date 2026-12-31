import { DONDE, REGIONES } from './regiones.js';
import { EST } from '../nucleo/estado.js';
import { floor, rng } from '../nucleo/mate.js';

const hoy = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
export const DIA = hoy();
/* cada camino real, con la región a la que pertenece */
const reg = (i) => {
  const r = REGIONES[DONDE[i]];
  return { ...r, reg: DONDE[i] };
};
const LUG = [
  'Padre Las Casas',
  'Casabito',
  'Baní',
  'Jarabacoa',
  'Valle Nuevo',
  'Gajo de Monte',
  'La Cumbre',
  'Ocoa',
  'Zona Colonial',
  'Pinar Quemado',
  'Las Mercedes',
  'Morquecho',
  'El Rincón',
  'San Rafael',
  'El Platón',
];
const hoyC = (dia) => {
  const dr = rng(dia),
    i = floor(dr() * LUG.length),
    rev = dr() < 0.5 || i < 5 || i > 7; // los que ya son tramo fijo salen al revés
  return {
    id: 'hoy-r5-' + dia,
    name: 'Tramo de hoy',
    ...reg(i),
    seed: dia,
    hoy: 1,
    real: rev ? -i - 1 : i,
    via: LUG[i],
  };
};
/* del más corto al más largo */
export const STC = (() => {
  const t = (id, name, i, seed, via) => ({ id, name, ...reg(i), seed, real: i, via });
  return [
    hoyC(DIA),
    t('r5-colonial', 'Zona Colonial', 8, 14, 'Calles de la Zona Colonial, Santo Domingo'),
    t('r5-pinar', 'Pinar Quemado', 9, 37, 'Carretera Pinar Quemado, Jarabacoa'),
    t('r5-mercedes', 'Las Mercedes', 10, 66, 'Carretera Las Mercedes, Pedernales'),
    t('r5-morquecho', 'Morquecho', 11, 83, 'Caminos de caña de Morquecho'),
    t('r4-constanza', 'Constanza', 0, 725, 'Camino Constanza a Padre Las Casas'),
    t('r4-casabito', 'Casabito', 1, 58, 'RD-12, subida de Casabito'),
    t('r4-bani', 'Dunas de Baní', 2, 91, 'Caminos al oeste de Baní'),
    t('r4-jarabacoa', 'Jarabacoa', 3, 4, 'RD-28, Jarabacoa a Constanza'),
    t('r4-valle', 'Valle Nuevo', 4, 33, 'RD-41, Constanza a Ocoa'),
    t('r5-rincon', 'El Rincón', 12, 21, 'Camino de Cabo Cabrón a El Rincón, Samaná'),
    t('r5-rafael', 'San Rafael', 13, 47, 'Carretera San Rafael a Paraíso, Barahona'),
    t('r5-platon', 'El Platón', 14, 78, 'Bajada de El Platón a La Ciénaga, Barahona'),
  ];
})();
EST.STAGES = STC;
/* el tramo del día de otra fecha: con un amigo en otro huso horario vale el de quien creó la sala */
export const deHoy = hoyC;
