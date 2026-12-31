/* clima de la pista: valor, nombre corto y cómo se dice dentro de una frase */
export const CLIMAS = [
  ['tramo', 'Normal', ''],
  ['lluvia', 'Lluvia', ', con lluvia'],
  ['noche', 'Noche', ', de noche'],
  ['tormenta', 'Noche con lluvia', ', de noche y con lluvia'],
];
const de = (v) => CLIMAS.find((q) => q[0] === v) || CLIMAS[0];
export const nombreClima = (v) => de(v)[1];
export const conClima = (v) => de(v)[2];
