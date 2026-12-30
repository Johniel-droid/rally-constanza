import { EST } from '../nucleo/estado.js';
import { floor, rng } from '../nucleo/mate.js';

const hoy = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
const DIA = hoy();
const dr = rng(DIA);
const LUG = ['Padre Las Casas', 'Casabito', 'Baní', 'Jarabacoa', 'Valle Nuevo', 'Gajo de Monte', 'La Cumbre', 'Ocoa'];
export const STC = (() => {
  const i = floor(dr() * 8),
    rev = dr() < 0.5 || i < 5;
  return [
    {
      id: 'hoy-r3-' + DIA,
      name: 'Tramo de hoy',
      tema: ['tierra', 'arena', 'lodo', 'escarcha', 'asfalto'][floor(dr() * 5)],
      seed: DIA,
      hoy: 1,
      real: rev ? -i - 1 : i,
      via: LUG[i],
    },
    {
      id: 'r3-constanza',
      name: 'Constanza',
      tema: 'tierra',
      seed: 725,
      real: 0,
      via: 'Camino Constanza a Padre Las Casas',
    },
    { id: 'r3-casabito', name: 'Casabito', tema: 'asfalto', seed: 58, real: 1, via: 'RD-12, subida de Casabito' },
    { id: 'r3-bani', name: 'Dunas de Baní', tema: 'arena', seed: 91, real: 2, via: 'Caminos al oeste de Baní' },
    { id: 'r3-jarabacoa', name: 'Jarabacoa', tema: 'lodo', seed: 4, real: 3, via: 'RD-28, Jarabacoa a Constanza' },
    { id: 'r3-valle', name: 'Valle Nuevo', tema: 'escarcha', seed: 33, real: 4, via: 'RD-41, Constanza a Ocoa' },
  ];
})();
EST.STAGES = STC;
export const STM = [
  {
    id: 'hoy-mx1-' + DIA,
    name: 'Circuito de hoy',
    tema: ['tierra', 'arena', 'lodo', 'tierra'][DIA % 4],
    seed: DIA % 9973,
    hoy: 1,
    mx: 1 + (DIA % 5),
    esp: DIA % 2,
  },
  { id: 'mx1-constanza', name: 'El Rodeo', tema: 'tierra', seed: 725, mx: 1 },
  { id: 'mx1-cantera', name: 'La Cantera', tema: 'arena', seed: 91, mx: 2 },
  { id: 'mx1-yaque', name: 'Bajo Yaque', tema: 'lodo', seed: 4, mx: 3 },
  { id: 'mx1-cerro', name: 'Cerro Gordo', tema: 'tierra', seed: 58, mx: 4, alt: 2.1 },
  { id: 'mx1-valle', name: 'La Nevera', tema: 'escarcha', seed: 33, mx: 5 },
];
