import { save, sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';

/* ── tamaño de la letra ── `--f` multiplica todas las letras (lo pone construir.mjs en cada `font-size`).
   Los marcadores de la carrera crecen menos, para no tapar el camino */
const MENU = [0.9, 1, 1.15, 1.32];
const PISTA = [0.92, 1, 1.09, 1.18];
export const ponerLetra = (i) => {
  sv.letra = i;
  document.documentElement.style.setProperty('--f', MENU[i]);
  document.documentElement.style.setProperty('--fh', PISTA[i]);
  document.body.dataset.letra = i;
  [...$('let').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j));
};
[...$('let').children].forEach((b, i) => {
  b.onclick = () => {
    ponerLetra(i);
    save();
  };
});
ponerLetra(sv.letra);
