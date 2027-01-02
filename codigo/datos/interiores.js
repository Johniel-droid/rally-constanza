/* ═════════ INTERIORES ═════════
   Cómo es por dentro cada carro de serie, en el orden de datos/vehiculos.js, y todo lo que se le puede cambiar en el garaje.
   re reloj · ca frente del tablero · ar volante · as butaca · ja jaula · pa palanca · ad adorno · lu luz de ambiente
   colores: ct tela · cf franja de la butaca · cj jaula · cc costuras y marcos · cv detalles del volante
   cm con qué se pasan los cambios
   Un color puede ser 1 o 2: el del carro. */
export const RELOJES = ['Pantalla', 'Agujas', 'Números', 'Barra de luces', 'Radar'];
export const FRENTES = ['Carbono', 'Vinil', 'Pintado', 'Madera', 'Aluminio', 'Gamuza'];
export const AROS = ['Competencia', 'Cuero', 'Madera', 'Mariposa', 'Hondo'];
export const BUTACAS = ['Con orejas', 'De competencia', 'Clásica', 'Acolchada'];
export const JAULAS = ['Completa', 'Con cruces', 'Sencilla'];
export const PALANCAS = ['Secuencial', 'Pomo redondo', 'De madera', 'Larga'];
export const ADORNOS = ['Nada', 'Gallito', 'Dados', 'Pelota', 'Palmita', 'Perrito', 'Pilotico', 'Chivo', 'Diablo cojuelo'];
/* con qué se pasan los cambios. Con embrague (caja manual) siempre es la palanca */
export const CAMBIOS = ['Palanca', 'Paletas'];
const DE_PALETAS = [0, 1, 3, 5, 7, 8]; // los carros que las traen de serie
export const LUCES = ['Apagada', 'Roja', 'Azul', 'Verde', 'Ámbar', 'Violeta'];
export const TONOS = [0, 0xff2a12, 0x2a7bff, 0x22ff7a, 0xffa326, 0xa44bff];
export const PARTES_IN = [
  ['ct', 'Tela'],
  ['cf', 'Franjas'],
  ['cj', 'Jaula'],
  ['cc', 'Costuras'],
  ['cv', 'Volante'],
];
const I = (re, ca, ar, as, ja, pa, ad, lu, ct, cf, cj, cc, cv) => ({ re, ca, ar, as, ja, pa, ad, lu, ct, cf, cj, cc, cv });
export const SERIE = [
  I(0, 0, 0, 0, 1, 0, 1, 4, 0x1d2126, 0xff7d1f, 2, 2, 2), // Duarte R1
  I(4, 0, 3, 0, 1, 3, 4, 2, 0x15181b, 0x12a39a, 1, 0xf2c21c, 2), // Yaque W
  I(3, 5, 0, 1, 0, 0, 1, 0, 0x23272c, 0x7a3aa0, 0xd9dcdd, 2, 2), // Jánico R2
  I(0, 5, 4, 0, 1, 3, 2, 3, 0x1d2b26, 0xe9dcb8, 0x1b1e21, 0xff7d1f, 3), // Guaraguao 23
  I(1, 1, 1, 3, 0, 1, 3, 0, 0x23405f, 0xd9d2bf, 0xd9dcdd, 0xc4202c, 2), // Cigua H
  I(4, 0, 3, 0, 1, 0, 0, 1, 0x25272b, 0xe8431c, 2, 2, 2), // Macao R1
  I(3, 4, 0, 1, 0, 0, 3, 0, 0x2b2e31, 0xf2a516, 0x1b1e21, 1, 1), // Camú C5
  I(1, 0, 4, 1, 1, 3, 1, 2, 0x15181b, 0x2f9fd8, 2, 2, 2), // Tireo S
  I(3, 2, 3, 0, 1, 0, 4, 3, 0x1a1d20, 0x9fc131, 0x1b1e21, 1, 1), // Bonao W
  I(2, 4, 1, 1, 0, 1, 2, 0, 0x8c1f2f, 0xe9e4d6, 0xd9dcdd, 0xe9e4d6, 2), // Moca R5
];
/* el interior que le toca: el de serie de ese carro con lo que la persona cambió encima */
export const interiorDe = (mod, inr, col) => {
  const q = { ...(SERIE[mod] || SERIE[0]), cm: +DE_PALETAS.includes(mod), ...inr },
    r = { ...q };
  for (const [k] of PARTES_IN) if (q[k] > 0 && q[k] < 4) r[k] = col[q[k] - 1];
  return r;
};
/* con palanca de competencia el cambio suena a golpe seco */
export const secuencial = ({ mod, inr }) => [0, 3].includes(interiorDe(mod, inr, []).pa);
