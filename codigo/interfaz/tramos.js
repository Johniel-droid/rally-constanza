import { PISOS } from '../datos/pisos.js';
import { TEMAS } from '../datos/temas.js';
import { mapa } from './ficha.js';
import { dibujaEstrellas } from '../juego/estrellas.js';
import { cambiar } from '../juego/preparar.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, coma } from '../nucleo/mate.js';

/* «Tierra, grava y barro», en el orden en que aparecen */
const pisosDe = (st) => {
  const l = [...new Set(st.pisos.map(([, p]) => PISOS[p].n.split(' ')[0]))],
    t = l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0];
  return t[0].toUpperCase() + t.slice(1);
};
export const tarjetas = () => {
  $('stages').replaceChildren();
  EST.STAGES.forEach((st, i) => {
    const q = document.createElement('button');
    q.className = 'st';
    q.innerHTML =
      mapa(st) +
      `<i>${coma(st.km)} km</i>` +
      `<div><b class="k">${st.name}</b>${st.hoy ? '' : `<em aria-label="Estrellas">${dibujaEstrellas(st.id)}</em>`}<span>${pisosDe(st)}${TEMAS[st.tema].night ? '. De noche' : ''}</span></div>`;
    q.onclick = () => {
      if (sv.stage !== i) cambiar(i);
    };
    q.setAttribute('aria-pressed', i === sv.stage);
    $('stages').append(q);
  });
  $('md-champ').textContent = EST.VEH ? 'Campeonato' : 'Rally completo';
};
tarjetas();
