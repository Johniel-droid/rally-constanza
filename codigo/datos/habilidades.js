/* ═════════ HABILIDADES DEL MODO CARNAVAL ═════════
   Salen de las piñatas del camino. p: qué tan seguido sale yendo primero y yendo último; en medio se mezclan.
   i: el dibujo del botón, en 24 × 24. El orden no se cambia: por la red viaja el número */
export const HAB = [
  {
    k: 'turbo',
    n: 'Turbo',
    d: 'Un empujón de 2 segundos.',
    p: [2, 3.5],
    c: '#ff7d1f',
    i: 'M13 2L5 13h5l-2 9 10-13h-6l3-7z',
  },
  {
    k: 'triple',
    n: 'Triple turbo',
    d: 'Tres empujones cortos, cuando quieras.',
    p: [0, 3],
    c: '#ffb01f',
    i: 'M6 2L2 10h3l-1 7 6-10H7l2-5zM13 5L9 13h3l-1 7 6-10h-3l2-5zM20 8l-4 7h3l-1 7 5-9h-3l2-5z',
  },
  {
    k: 'coco',
    n: 'Coco explosivo',
    d: 'Rueda por el camino y revienta al primero que alcance.',
    p: [2.2, 3],
    c: '#a9744a',
    i: 'M11 7a8 8 0 1 0 .1 0zM8 12a1.300 1.300 0 1 1-.1 0zM13 12a1.300 1.300 0 1 1-.1 0zM10.500 16a1.300 1.300 0 1 1-.1 0zM15 6l3-4 1.500 1-2.500 4.500zM20 1l.8 1.700 1.700.8-1.700.8L20 6l-.8-1.700-1.700-.8 1.700-.8z',
  },
  {
    k: 'aceite',
    n: 'Aceite',
    d: 'Un charco detrás de ti: quien lo pise da vueltas.',
    p: [4, 0.4],
    c: '#8f6bd8',
    i: 'M12 2c3 4 5 6.500 5 9.500a5 5 0 0 1-10 0C7 8.500 9 6 12 2zM3 19c0-1.500 4-2.500 9-2.500s9 1 9 2.500-4 3-9 3-9-1.500-9-3z',
  },
  {
    k: 'escudo',
    n: 'Escudo',
    d: 'Aguanta un golpe durante 7 segundos.',
    p: [3.5, 1],
    c: '#3fb7e8',
    i: 'M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5z',
  },
  {
    k: 'vejiga',
    n: 'Vejigazo',
    d: 'Una explosión a tu alrededor que lanza a los que estén cerca.',
    p: [2, 2],
    c: '#ff4f5e',
    i: 'M12 1l2.500 6L20 4l-2.500 5.500L23 12l-5.500 2.500L20 20l-5.500-3L12 23l-2.500-6L4 20l2.500-5.500L1 12l5.500-2.500L4 4l5.500 3z',
  },
  {
    k: 'apagon',
    n: 'Apagón',
    d: 'Se les va la luz a todos los que van delante.',
    p: [0, 1.7],
    c: '#ffe14f',
    i: 'M9 21h6v-2H9zM12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2zM4 3.500L5.500 2 21 18.500 19.500 20z',
  },
  {
    k: 'iman',
    n: 'Imán',
    d: 'Te arrastra hacia el que va delante.',
    p: [0.2, 3],
    c: '#e5422f',
    i: 'M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0zM4 3h5v3H4zM15 3h5v3h-5z',
  },
];
export const IH = Object.fromEntries(HAB.map((h, i) => [h.k, i]));
/* f: 0 va primero, 1 va último; u: azar de 0 a 1 */
export const sortea = (f, u) => {
  const l = HAB.map((h) => h.p[0] + (h.p[1] - h.p[0]) * f);
  let t = u * l.reduce((a, b) => a + b, 0);
  for (let i = 0; i < l.length; i++) if ((t -= l[i]) <= 0) return i;
  return 0;
};
