import { HAB } from '../datos/habilidades.js';
import { usarMia } from '../juego/habilidades.js';
import { EST } from '../nucleo/estado.js';
import { $, coarse } from '../nucleo/mate.js';
import { anim } from '../render/escena.js';

/* ── el botón de la habilidad, el apagón y el aviso de rebufo ── */
const b = $('hab'),
  tr = b.querySelector('path');
let ant = '',
  an2 = '';
export const pintaHab = () => {
  const c = EST.b,
    vivo = EST.hab && !EST.panel && (EST.state === 'run' || EST.state === 'count'),
    gira = vivo && c.rul > 0,
    k = gira ? Math.floor(anim.value * 13) % HAB.length : vivo ? c.hab : -1,
    x = !vivo ? '-' : k + (gira ? 'r' : '') + '/' + c.cargas;
  if (x !== ant) {
    ant = x;
    b.hidden = !vivo;
    if (vivo) {
      const h = HAB[k];
      b.className = k < 0 ? 'nada' : gira ? 'gira' : 'hay';
      tr.setAttribute('d', h ? h.i : 'M12 3a9 9 0 1 0 .1 0zM12 6a6 6 0 1 1-.1 0z');
      b.style.setProperty('--c', h ? h.c : '#fff3da');
      b.lastElementChild.textContent = gira ? '' : h ? h.n + (c.cargas > 1 ? ' ×' + c.cargas : '') : '';
      b.setAttribute('aria-label', h && !gira ? 'Usar ' + h.n : 'Sin habilidad: pasa por una piñata');
    }
  }
  const ap = vivo && c.apa > 0,
    re = !EST.panel && EST.state === 'run' && c.reb > 0.35 && !(c.tur > 0),
    y = +ap + '' + +re;
  if (y !== an2) {
    an2 = y;
    $('apg').hidden = !ap;
    $('reb').hidden = !re;
  }
};
b.querySelector('kbd').textContent = coarse ? '' : 'F';
b.onclick = usarMia;
