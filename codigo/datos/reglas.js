import { STC, STM } from './tramos.js';

export const GUIA = [1, 0.55, 0];
export const GN = ['Alta', 'Media', 'Apagada'];
export const PACE = [0.84, 0.93, 1.01];
export const LV = ['Suave', 'Normal', 'Duro'];
export const ORD = ['', 'Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo'];
export const RIV = [
  [0x1d5fb8, 0xf2b61c, '7', 0, 0, 0xf4efe2],
  [0xc4202c, 0xf4efe2, '14', 2, 5, 0x25272b],
  [0x1f8a7d, 0x22262a, '33', 1, 6, 0xf2a516],
  [0xf2b61c, 0x23252b, '58', 2, 0, 0xc4202c],
  [0xe9e4d6, 0x7a3aa0, '92', 3, 3, 0xe8431c],
  [0x2f8f3a, 0xf4efe2, '21', 1, 2, 0x25272b],
  [0x25272b, 0xe8431c, '46', 5, 8, 0xf4efe2],
];
export const NOMB = ['Yaque', 'Capú', 'Moro', 'Chago', 'Nena', 'Tata', 'Bolo'];
/* rally completo: varios tramos fijos seguidos; gana la suma de tiempos */
const ids = (L, ...l) => l.map((k) => L.findIndex((t) => t.id.endsWith('-' + k)));
export const RUTAS = [
  [
    ['Cordillera', ids(STC, 'pinar', 'constanza', 'jarabacoa', 'casabito', 'valle')],
    ['Costa', ids(STC, 'colonial', 'morquecho', 'bani', 'rincon', 'rafael')],
    ['Todo el país', STC.map((_, i) => i).slice(1)],
  ],
  [
    ['Clásicos', ids(STM, 'rodeo', 'cantera', 'yaque', 'cerro', 'valle')],
    ['Nuevos', ids(STM, 'estadio', 'playa', 'roja', 'ingenio')],
    ['Temporada', STM.map((_, i) => i).slice(1)],
  ],
];
export const LVF = [1.17, 1.07, 0.995];
