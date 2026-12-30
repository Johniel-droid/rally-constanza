import { rng } from './mate.js';

/* Azar de la carrera, separado del de las partículas: con la misma semilla, la misma carrera */
let gen = rng(1);
export const sembrar = (s) => {
  gen = rng(s);
};
export const azar = () => gen();
