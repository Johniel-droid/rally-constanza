import { enSala } from '../juego/duelo.js';
import { EST } from '../nucleo/estado.js';
import { show } from './paneles.js';
import { keys } from '../nucleo/entradas.js';
import { $ } from '../nucleo/mate.js';

export const fuera = () => {
  document.body.classList.remove('run');
  for (const k in keys) keys[k] = false;
};
export const filas = (rows) =>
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
/* re: true, con «Reiniciar» (pausa); false, con «Ver repetición»; null, sin ninguno (carrera en marcha) */
export const cuadro = (h, p, rows, again, re) => {
  $('et').textContent = h;
  $('ep').textContent = p;
  filas(rows);
  $('again').disabled = false;
  $('again').firstElementChild.textContent = again;
  $('restart').hidden = $('fot').hidden = !re;
  $('replay').hidden = re !== false;
  $('bmp').hidden = re === false; // los botones del celular se cambian en la pausa
  $('asala').hidden = !(enSala() && re === false);
  document.querySelector('#end [data-home]').firstElementChild.textContent = enSala() ? 'Salir de la sala' : 'Menú';
  fuera();
  if (EST.alCuadro) EST.alCuadro();
  show('end');
  $('again').focus({ preventScroll: true });
};
