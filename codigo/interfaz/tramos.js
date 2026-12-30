import { TEMAS } from '../datos/temas.js';
import { mapa } from './ficha.js';
import { cambiar } from '../juego/preparar.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';

export const tarjetas = () => {
  $('stages').replaceChildren();
  EST.STAGES.forEach((st, i) => {
    const q = document.createElement('button');
    q.className = 'st';
    q.innerHTML =
      mapa(st) +
      `<div><b class="k">${st.name}</b><span>${TEMAS[st.tema].sup}${TEMAS[st.tema].night ? ', de noche' : ''}</span></div>`;
    q.onclick = () => {
      if (sv.stage !== i) cambiar(i);
    };
    q.setAttribute('aria-pressed', i === sv.stage);
    $('stages').append(q);
  });
  $('md-champ').textContent = EST.VEH ? 'Campeonato' : 'Rally completo';
};
tarjetas();
