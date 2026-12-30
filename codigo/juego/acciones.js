import { placeCam } from '../camara/camara.js';
import { recolocar } from '../fisica/base.js';
import { cambiar_ } from '../fisica/carro.js';
import { say } from '../interfaz/avisos.js';
import { amigo } from './duelo.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';
import { limpiarRotura } from '../vehiculos/rotura.js';

export const marcha = (dg) => {
  if ((EST.state === 'run' && sv.caja !== 'auto') || (EST.state === 'count' && sv.caja === 'manual'))
    cambiar_(EST.b, dg);
};
export const volver = () => {
  if (EST.state !== 'run' || EST.b.muerto) return;
  recolocar(EST.b);
  EST.b.xT = null;
  EST.avT = 0;
  $('volv').hidden = true;
  limpiarRotura(EST.me);
  EST.golpeT = 99;
  $('golpeV').style.opacity = 0;
  // contra un amigo manda el reloj de verdad: volver ya cuesta lo que se tarda en arrancar de cero
  const duo = amigo();
  if (!duo) {
    EST.t += 5;
    EST.b.pen += 5;
  }
  say(duo ? 'De vuelta a la pista' : 'De vuelta a la pista  +5 s', 1.5);
  EST.avT = 0;
  placeCam(1);
};
