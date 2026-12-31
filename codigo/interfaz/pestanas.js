import { $ } from '../nucleo/mate.js';

/* una fila de pestañas y sus hojas: `[data-hoja]` dentro del panel. Devuelve la función que abre una */
export const pestanas = (tira, panel, alAbrir) => {
  const hojas = [...$(panel).querySelectorAll('[data-hoja]')];
  const abre = (k) => {
    for (const h of hojas) h.hidden = h.dataset.hoja !== k;
    for (const b of $(tira).children) b.setAttribute('aria-pressed', b.dataset.k === k);
    $('ui').scrollTop = 0;
    if (alAbrir) alAbrir(k);
  };
  $(tira).replaceChildren(
    ...hojas.map((h) => {
      const b = document.createElement('button');
      b.textContent = h.getAttribute('aria-label');
      b.dataset.k = h.dataset.hoja;
      b.onclick = () => abre(h.dataset.hoja);
      return b;
    }),
  );
  abre(hojas[0].dataset.hoja);
  return abre;
};
