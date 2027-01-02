/* ═════════ INTERIORES ═════════
   Cómo es por dentro cada carro, en el mismo orden de datos/vehiculos.js.
   reloj    pantalla · agujas (dos relojes redondos) · numeros (los de colores de los ochenta)
   cara     de qué es el frente del tablero: carbono · vinil · chapa (pintada del color del carro) · madera
   aro      recto (de competencia) · cuero · madera
   asiento  [tela, franja] · jaula: color de la barra antivuelco, o 'c1'/'c2' para usar el del carro
   chapa    1: la lata de adentro va pintada del color del carro, como en los antiguos */
export const INTERIOR = [
  { reloj: 'pantalla', cara: 'carbono', aro: 'recto', asiento: [0x1d2126, 0xc4261c], jaula: 'c2' },
  { reloj: 'agujas', cara: 'vinil', aro: 'cuero', asiento: [0x27405f, 0xd9d2bf], jaula: 0x1b1e21, chapa: 1 },
  { reloj: 'numeros', cara: 'vinil', aro: 'cuero', asiento: [0x8f2a22, 0x1d2126], jaula: 0xd9dcdd, chapa: 1 },
  { reloj: 'pantalla', cara: 'carbono', aro: 'recto', asiento: [0x1d2126, 0xf2b61c], jaula: 0xe4e6e6 },
  { reloj: 'pantalla', cara: 'vinil', aro: 'recto', asiento: [0x1f3f8a, 0xe8e6df], jaula: 'c1' },
  { reloj: 'pantalla', cara: 'carbono', aro: 'recto', asiento: [0x14171a, 0x2f9c6a], jaula: 0x1b1e21 },
  { reloj: 'agujas', cara: 'chapa', aro: 'madera', asiento: [0x8a5a34, 0xe3d6b8], jaula: 0x1b1e21, chapa: 1 },
  { reloj: 'agujas', cara: 'vinil', aro: 'cuero', asiento: [0x6b6a3f, 0x2a2b22], jaula: 0x1b1e21, chapa: 1 },
  { reloj: 'agujas', cara: 'madera', aro: 'madera', asiento: [0x17191c, 0xe8e6df], jaula: 0x1b1e21, chapa: 1 },
  { reloj: 'numeros', cara: 'vinil', aro: 'recto', asiento: [0xd8641c, 0x1d2126], jaula: 0xd9dcdd },
];
