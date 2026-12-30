import { show } from './paneles.js';
import { keys } from '../nucleo/entradas.js';
import { $ } from '../nucleo/mate.js';

export const fuera = () => {
  document.body.classList.remove('run');
  for (const k in keys) keys[k] = false;
};
export const cuadro = (h, p, rows, again, re) => {
  $('et').textContent = h;
  $('ep').textContent = p;
  $('eb').replaceChildren(
    ...rows.map((r) => {
      const tr = document.createElement('tr');
      r.forEach((x) => {
        const d = document.createElement('td');
        d.textContent = x;
        tr.append(d);
      });
      return tr;
    }),
  );
  $('again').firstElementChild.textContent = again;
  $('restart').hidden = !re;
  $('replay').hidden = !!re;
  fuera();
  show('end');
  $('again').focus({ preventScroll: true });
};
