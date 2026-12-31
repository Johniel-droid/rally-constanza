import { CIRCUITOS, DONDE, REGIONES } from './regiones.js';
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
const mx = (k) => ({
  mx: k,
  ...CIRCUITOS[k],
  tema: REGIONES[CIRCUITOS[k].reg].tema,
  arboles: REGIONES[CIRCUITOS[k].reg].arboles,
});
const hoyM = (dia) => ({
  id: 'hoy-mx3-' + dia,
  name: 'Circuito de hoy',
  ...mx(1 + (dia % 9)),
  seed: dia % 9973,
  hoy: 1,
  esp: dia % 2,
});
export const STM = [
  hoyM(DIA),
  { id: 'mx3-estadio', name: 'El Estadio', ...mx(6), seed: 12 },
  { id: 'mx3-playa', name: 'La Playa', ...mx(7), seed: 45 },
  { id: 'mx2-rodeo', name: 'El Rodeo', ...mx(1), seed: 725 },
  { id: 'mx2-cantera', name: 'La Cantera', ...mx(2), seed: 91 },
  { id: 'mx2-yaque', name: 'Bajo Yaque', ...mx(3), seed: 4 },
  { id: 'mx2-cerro', name: 'Cerro Gordo', ...mx(4), seed: 58, tema: 'tierra' },
  { id: 'mx2-valle', name: 'La Nevera', ...mx(5), seed: 33 },
  { id: 'mx3-roja', name: 'Tierra Roja', ...mx(8), seed: 27 },
  { id: 'mx3-ingenio', name: 'El Ingenio', ...mx(9), seed: 88 },
];
/* el tramo del día de otra fecha: con un amigo en otro huso horario vale el de quien creó la sala */
export const deHoy = (moto, dia) => (moto ? hoyM(dia) : hoyC(dia));
