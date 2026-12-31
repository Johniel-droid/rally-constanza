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
import { sale } from './duelo.js';
import { DU, amigo, clasif, enSala, nombre, yo } from './mesa.js';
import { aplicaNormas, cajaDe } from './normas.js';
import { cerrarFoto } from './foto_modo.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, fmt } from '../nucleo/mate.js';
import { ST, START } from '../pistas/pista.js';
import { reparar } from '../vehiculos/taller.js';

let held;
export function pause() {
  if (EST.state !== 'run' && EST.state !== 'count') return;
  if (amigo()) {
    // el otro sigue corriendo: se abre el menú, pero la carrera no se detiene
    if (EST.abierto) return;
    EST.abierto = true;
    return cuadro(
      'Menú',
      'La carrera sigue: con amigos no hay pausa.',
      clasif()
        .filter((q) => q.y !== yo())
        .map((q) => [nombre(q.y), { meta: 'Llegó', pista: 'En pista', fuera: 'Fuera', ido: 'Se fue' }[q.e]]),
      'Seguir',
      null,
    );
  }
  held = EST.state;
  EST.state = 'pause';
  cuadro(
    'Pausa',
    ST.name + ', sobre ' + pisoEn(EST.b.s, EST.b.d).n + '.',
    [
      ['Tiempo', fmt(EST.t)],
      ['Caja', CAJAS[cajaDe()][0]],
    ],
    'Seguir',
    true,
  );
}
export function resume() {
  cerrarFoto('');
  audio();
  if (EST.abierto) EST.abierto = false;
  else EST.state = held;
  show('');
  document.body.classList.add('run');
  document.activeElement.blur();
}
/* recoge la carrera y deja el vehículo quieto en la salida */
export function aparcar() {
  cerrarFoto('');
  EST.fueraT = 0;
  EST.abierto = false;
  cineOff();
  if (pil) {
    pil.on = 0;
    pil.G.visible = false;
  }
  fuera();
  EST.state = 'menu';
  EST.cp = null;
  aplicaNormas(null);
  [EST.me, ...EST.rm].forEach(reparar);
  restaurar();
  EST.rm.forEach((m) => (m.root.visible = false));
  document.querySelectorAll('.st').forEach((q, j) => q.setAttribute('aria-pressed', sv.stage === j));
  EST.riv = [];
  EST.b = fresh(START, 0);
  $('hud').hidden = true;
  $('rep').hidden = true;
  EST.limpio = false;
  EST.mira = 0;
  $('mirar').hidden = true;
  if (EST.alInicio) EST.alInicio();
  ficha();
}
export const cerrarSala = () => {
  if (!enSala()) return;
  sale();
  DU.alSalir();
};
/* botón de volver. Dentro de una sala, elegir pista o carro vuelve a la sala; salir de ella avisa al otro */
export function inicio() {
  const aSala = enSala() && EST.state === 'menu' && EST.panel !== 'sala';
  aparcar();
  if (aSala) {
    show('sala');
    return DU.avisa();
  }
  cerrarSala();
  show('home');
}
