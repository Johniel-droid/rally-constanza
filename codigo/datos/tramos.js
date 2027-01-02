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
  return { ...r, reg: r.como || DONDE[i] };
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
  'La Vega',
  'Isabel de Torres',
  'Jamao',
  'Miches',
  'Polo',
  'El Morro',
  'El Limón',
  'Restauración',
  'Mina de Larimar',
  'Manabao',
  'Puerto Plata',
];
const hoyC = (dia) => {
  const dr = rng(dia),
    i = floor(dr() * LUG.length),
    rev = dr() < 0.5; // del derecho o al revés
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
  // un número de camino negativo es el mismo recorrido al revés
  const t = (id, name, i, seed, via, r) => ({
    id,
    name,
    ...(r ? { ...REGIONES[r], reg: REGIONES[r].como } : reg(i < 0 ? -i - 1 : i)),
    seed,
    real: i,
    via,
  });
  return [
    hoyC(DIA),
    t('r5-colonial', 'Zona Colonial', 8, 14, 'Calles de la Zona Colonial, Santo Domingo'),
    t('r5-pinar', 'Pinar Quemado', 9, 37, 'Carretera Pinar Quemado, Jarabacoa'),
    t('r5-mercedes', 'Las Mercedes', 10, 66, 'Carretera Las Mercedes, Pedernales'),
    t('r7-plata', 'Puerto Plata', 25, 44, 'Calles del centro histórico de Puerto Plata'),
    t('r5-morquecho', 'Morquecho', 11, 83, 'Caminos de caña de Morquecho'),
    t('r7-morro', 'El Morro', -21, 73, 'Camino de Montecristi a El Morro'),
    t('r6-vega', 'La Vega', 15, 27, 'Calles del centro de La Vega, la ruta del Carnaval'),
    t('r4-constanza', 'Constanza', 0, 725, 'Camino Constanza a Padre Las Casas'),
    t('r4-casabito', 'Casabito', 1, 58, 'RD-12, subida de Casabito'),
    t('r4-bani', 'Dunas de Baní', 2, 91, 'Caminos al oeste de Baní'),
    t('r4-jarabacoa', 'Jarabacoa', 3, 4, 'RD-28, Jarabacoa a Constanza'),
    t('r4-valle', 'Valle Nuevo', 4, 33, 'RD-41, Constanza a Ocoa'),
    t('r8-gajo', 'Gajo Nevado', 5, 41, 'Gajo de Monte, bajo una nevada que aquí nunca cae', 'nevado'),
    t('r8-cumbre', 'La Cumbre', 6, 67, 'La Cumbre, en plena ventisca imaginaria', 'ventisquero'),
    t('r8-ocoa', 'Ocoa Helada', 7, 35, 'Camino de Ocoa, de noche y con hielo de fantasía', 'helada'),
    t('r8-blanco', 'Valle Blanco', -5, 62, 'RD-41 de Ocoa a Constanza, vestida de invierno', 'nevado'),
    t('r7-manabao', 'Manabao', 24, 12, 'Carretera Jarabacoa a Manabao'),
    t('r6-isabel', 'Isabel de Torres', 16, 52, 'Subida a la loma Isabel de Torres, Puerto Plata'),
    t('r6-jamao', 'Jamao', 17, 19, 'Carretera Moca a Jamao al Norte, Espaillat'),
    t('r7-larimar', 'Mina de Larimar', 23, 95, 'Subida a la mina de larimar, Bahoruco'),
    t('r5-rincon', 'El Rincón', 12, 21, 'Camino de Cabo Cabrón a El Rincón, Samaná'),
    t('r6-miches', 'Miches', 18, 61, 'Camino de El Seibo a Miches'),
    t('r7-limon', 'El Limón', 21, 29, 'Carretera El Limón a Las Terrenas, Samaná'),
    t('r5-rafael', 'San Rafael', 13, 47, 'Carretera San Rafael a Paraíso, Barahona'),
    t('r6-polo', 'Polo', 19, 88, 'Carretera Los Cocos a Polo, Barahona'),
    t('r7-restauracion', 'Restauración', 22, 56, 'Carretera Internacional, Restauración, Dajabón'),
    t('r5-platon', 'El Platón', 14, 78, 'Bajada de El Platón a La Ciénaga, Barahona'),
  ];
})();
EST.STAGES = STC;
/* el tramo del día de otra fecha: con un amigo en otro huso horario vale el de quien creó la sala */
export const deHoy = hoyC;
