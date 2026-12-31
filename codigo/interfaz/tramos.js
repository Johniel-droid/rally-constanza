import { mapa } from './ficha.js';
import { dibujaEstrellas } from '../juego/estrellas.js';
import { cambiar } from '../juego/preparar.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, coma } from '../nucleo/mate.js';

/* en el celular las pistas van en una tira: la elegida queda al centro */
export const centrar = () => {
  const t = $('stages'),
    q = t.children[sv.stage];
  if (q) t.scrollLeft = q.offsetLeft - t.offsetLeft - (t.clientWidth - q.offsetWidth) / 2;
};
export const tarjetas = () => {
  $('stages').replaceChildren();
  EST.STAGES.forEach((st, i) => {
    const q = document.createElement('button');
    q.className = 'st';
    q.innerHTML =
      mapa(st) +
      `<i>${coma(st.km)} km</i>` +
      `<div><b class="k">${st.name}</b><em${st.hoy ? '' : ' aria-label="Estrellas"'}>${st.hoy ? 'Cambia cada día' : dibujaEstrellas(st.id)}</em></div>`;
    q.onclick = () => {
      if (sv.stage !== i) cambiar(i);
    };
    q.setAttribute('aria-pressed', i === sv.stage);
    $('stages').append(q);
  });
};
tarjetas();
