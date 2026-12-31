import { sv } from '../nucleo/guardado.js';

/* ── historial ── cuentas de siempre: metros, carreras, victorias, abandonos, reparaciones y segundos en pista */
export const apuntar = (k, n = 1) => {
  sv.hi = { ...sv.hi, [k]: Math.round(((sv.hi && sv.hi[k]) || 0) + n) };
};
