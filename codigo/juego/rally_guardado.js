import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';

/* ── el rally a medias ── se guarda al terminar cada tramo, para seguir otro día. `i` es el tramo que toca */
export const guardarRally = () => {
  const c = EST.cp;
  sv.rally = { r: c.r, i: c.i, T: c.T.map((v) => +v.toFixed(3)), f: c.f, c: c.c, d: c.d, k: c.k, lv: c.lv, a: c.a };
  save();
};
export const olvidarRally = () => {
  delete sv.rally;
  save();
};
