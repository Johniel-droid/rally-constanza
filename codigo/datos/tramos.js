import { CIRCUITOS, DONDE, REGIONES } from './regiones.js';
import { EST } from '../nucleo/estado.js';
import { floor, rng } from '../nucleo/mate.js';

const hoy = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
const DIA = hoy();
const dr = rng(DIA);
/* cada camino real, con la región a la que pertenece */
const reg = (i) => {
  const r = REGIONES[DONDE[i]];
  return { ...r, reg: DONDE[i] };
};
const LUG = ['Padre Las Casas', 'Casabito', 'Baní', 'Jarabacoa', 'Valle Nuevo', 'Gajo de Monte', 'La Cumbre', 'Ocoa'];
export const STC = (() => {
  const i = floor(dr() * 8),
    rev = dr() < 0.5 || i < 5;
  return [
    { id: 'hoy-r4-' + DIA, name: 'Tramo de hoy', ...reg(i), seed: DIA, hoy: 1, real: rev ? -i - 1 : i, via: LUG[i] },
    { id: 'r4-constanza', name: 'Constanza', ...reg(0), seed: 725, real: 0, via: 'Camino Constanza a Padre Las Casas' },
    { id: 'r4-casabito', name: 'Casabito', ...reg(1), seed: 58, real: 1, via: 'RD-12, subida de Casabito' },
    { id: 'r4-bani', name: 'Dunas de Baní', ...reg(2), seed: 91, real: 2, via: 'Caminos al oeste de Baní' },
    { id: 'r4-jarabacoa', name: 'Jarabacoa', ...reg(3), seed: 4, real: 3, via: 'RD-28, Jarabacoa a Constanza' },
    { id: 'r4-valle', name: 'Valle Nuevo', ...reg(4), seed: 33, real: 4, via: 'RD-41, Constanza a Ocoa' },
  ];
})();
EST.STAGES = STC;
const mx = (k) => ({
  mx: k,
  ...CIRCUITOS[k],
  tema: REGIONES[CIRCUITOS[k].reg].tema,
  arboles: REGIONES[CIRCUITOS[k].reg].arboles,
});
export const STM = [
  { id: 'hoy-mx2-' + DIA, name: 'Circuito de hoy', ...mx(1 + (DIA % 5)), seed: DIA % 9973, hoy: 1, esp: DIA % 2 },
  { id: 'mx2-rodeo', name: 'El Rodeo', ...mx(1), seed: 725 },
  { id: 'mx2-cantera', name: 'La Cantera', ...mx(2), seed: 91 },
  { id: 'mx2-yaque', name: 'Bajo Yaque', ...mx(3), seed: 4 },
  { id: 'mx2-cerro', name: 'Cerro Gordo', ...mx(4), seed: 58, tema: 'tierra' },
  { id: 'mx2-valle', name: 'La Nevera', ...mx(5), seed: 33 },
];
