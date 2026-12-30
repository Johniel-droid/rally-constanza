import { pisoEn } from '../pistas/piso.js';
import { audio } from '../audio/mezcla.js';
import { cineOff } from '../camara/meta.js';
import { pil } from '../camara/piloto.js';
import { fresh } from '../fisica/base.js';
import { CAJAS } from '../interfaz/caja.js';
import { cuadro, fuera } from '../interfaz/cuadro.js';
import { ficha } from '../interfaz/ficha.js';
import { show } from '../interfaz/paneles.js';
import { restaurar } from '../mundo/pacas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, fmt } from '../nucleo/mate.js';
import { ST, START } from '../pistas/pista.js';
import { reparar } from '../vehiculos/taller.js';

let held;
export function pause() {
  if (EST.state !== 'run' && EST.state !== 'count') return;
  held = EST.state;
  EST.state = 'pause';
  cuadro(
    'Pausa',
    ST.name + ', sobre ' + pisoEn(EST.b.s, EST.b.d).n + '.',
    [
      ['Tiempo', fmt(EST.t)],
      ['Caja', CAJAS[sv.caja][0]],
    ],
    'Seguir',
    true,
  );
}
export function resume() {
  audio();
  EST.state = held;
  show('');
  document.body.classList.add('run');
  document.activeElement.blur();
}
export function inicio() {
  EST.fueraT = 0;
  cineOff();
  if (pil) {
    pil.on = 0;
    pil.G.visible = false;
  }
  fuera();
  EST.state = 'menu';
  EST.cp = null;
  [EST.me, ...EST.rm].forEach(reparar);
  restaurar();
  EST.rm.forEach((m) => (m.root.visible = false));
  document.querySelectorAll('.st').forEach((q, j) => q.setAttribute('aria-pressed', sv.stage === j));
  EST.riv = [];
  EST.b = fresh(START, 0);
  $('hud').hidden = true;
  $('rep').hidden = true;
  ficha();
  show('home');
}
