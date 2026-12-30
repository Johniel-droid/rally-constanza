import { STC } from './tramos.js';

export const GUIA = [1, 0.55, 0];
export const GN = ['Alta', 'Media', 'Apagada'];
export const PACE = [0.84, 0.93, 1.01];
export const LV = ['Suave', 'Normal', 'Duro'];
export const ORD = ['', 'Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo'];
export const RIV = [
  [0x1d5fb8, 0xf2b61c, '7', 0, 0, 0xf4efe2],
  [0xc4202c, 0xf4efe2, '14', 2, 5, 0x25272b],
  [0x1f8a7d, 0x22262a, '33', 1, 6, 0xf2a516],
  [0xf2b61c, 0x23252b, '58', 4, 4, 0xf4efe2],
  [0xe9e4d6, 0x7a3aa0, '92', 3, 3, 0xe8431c],
  [0x2f8f3a, 0xf4efe2, '21', 1, 2, 0x25272b],
  [0x25272b, 0xe8431c, '46', 2, 7, 0xf4efe2],
];
export const NOMB = ['Yaque', 'Capú', 'Moro', 'Chago', 'Nena', 'Tata', 'Bolo'];
/* rally completo: los cinco tramos fijos, uno tras otro, gana la suma de tiempos */
export const NT = STC.length - 1;
export const LVF = [1.17, 1.07, 0.995];
