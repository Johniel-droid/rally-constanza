/* ═════════ REGIONES ═════════
   Qué lugar es cada camino real y cómo cambia a lo largo del recorrido. Las posiciones van de 0 (salida) a 1 (meta).
   pisos    [desde, piso]; el cambio se corre solo a la recta más cercana
   claro    [desde, hasta]: sin monte, para que se vean siembras, salinas o la sabana
   niebla   [desde, hasta, cuánto queda de la vista normal]
   puente   dónde buscar sitio para un puente sobre un río */
export const REGIONES = {
  constanza: {
    arboles: ['pine', 'pine', 'broad'],
    tema: 'tierra',
    pisos: [
      [0, 'tierra'],
      [0.27, 'grava'],
      [0.5, 'suelta'],
      [0.72, 'humeda'],
      [0.86, 'tierra'],
    ],
    claro: [
      [0.03, 0.26],
      [0.5, 0.86],
    ],
    niebla: [],
    puente: 0.32,
  },
  casabito: {
    arboles: ['broad', 'helecho', 'pine', 'broad', 'helecho'],
    tema: 'asfalto',
    pisos: [
      [0, 'asfalto'],
      [0.3, 'asfaltoM'],
      [0.6, 'grava'],
      [0.7, 'asfaltoM'],
      [0.84, 'asfalto'],
    ],
    claro: [],
    niebla: [[0.28, 0.72, 0.55]],
  },
  bani: {
    arboles: ['cambron', 'cactus', 'guaza', 'cambron', 'dry', 'cactus', 'palm'],
    tema: 'arena',
    pisos: [
      [0, 'tierra'],
      [0.2, 'arena'],
      [0.47, 'suelta'],
      [0.66, 'grava'],
      [0.76, 'arena'],
    ],
    claro: [[0.44, 0.68]],
    niebla: [],
    salinas: 0.55,
  },
  jarabacoa: {
    arboles: ['broad', 'platano', 'pine', 'broad', 'bambu', 'helecho'],
    tema: 'lodo',
    pisos: [
      [0, 'humeda'],
      [0.2, 'barro'],
      [0.42, 'grava'],
      [0.6, 'humeda'],
      [0.78, 'barro'],
      [0.92, 'humeda'],
    ],
    claro: [
      [0.18, 0.4],
      [0.62, 0.76],
    ],
    niebla: [[0.44, 0.6, 0.8]],
    puente: 0.5,
  },
  vallenuevo: {
    arboles: ['pine'],
    tema: 'escarcha',
    pisos: [
      [0, 'tierra'],
      [0.18, 'escarcha'],
      [0.44, 'grava'],
      [0.6, 'escarcha'],
      [0.86, 'humeda'],
    ],
    claro: [[0.42, 0.74]],
    niebla: [
      [0.1, 0.36, 0.72],
      [0.66, 0.9, 0.66],
    ],
    puente: 0.8,
  },
};
/* a qué región pertenece cada trazado de datos/reales.js */
export const DONDE = ['constanza', 'casabito', 'bani', 'jarabacoa', 'vallenuevo', 'casabito', 'constanza', 'bani'];
/* circuitos de moto: el mismo lugar, con su propio reparto de pisos por vuelta */
export const CIRCUITOS = {
  1: {
    reg: 'constanza',
    pisos: [
      [0, 'tierra'],
      [0.3, 'suelta'],
      [0.62, 'humeda'],
      [0.8, 'tierra'],
    ],
  },
  2: {
    reg: 'bani',
    pisos: [
      [0, 'suelta'],
      [0.2, 'arena'],
      [0.52, 'grava'],
      [0.72, 'arena'],
      [0.9, 'suelta'],
    ],
  },
  3: {
    reg: 'jarabacoa',
    pisos: [
      [0, 'humeda'],
      [0.18, 'barro'],
      [0.46, 'arena'],
      [0.6, 'barro'],
      [0.86, 'humeda'],
    ],
  },
  4: {
    reg: 'casabito',
    pisos: [
      [0, 'tierra'],
      [0.24, 'hierba'],
      [0.44, 'grava'],
      [0.66, 'suelta'],
      [0.86, 'tierra'],
    ],
  },
  5: {
    reg: 'vallenuevo',
    pisos: [
      [0, 'tierra'],
      [0.22, 'escarcha'],
      [0.5, 'humeda'],
      [0.68, 'escarcha'],
      [0.88, 'tierra'],
    ],
  },
};
