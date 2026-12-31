import { placeCam } from '../camara/camara.js';
import { recolocar } from '../fisica/base.js';
import { cambiar_ } from '../fisica/carro.js';
import { say } from '../interfaz/avisos.js';
import { amigo } from './duelo.js';
import { cajaDe, parado } from './normas.js';
import { EST } from '../nucleo/estado.js';
import { $ } from '../nucleo/mate.js';
import { limpiarRotura } from '../vehiculos/rotura.js';

export const marcha = (dg) => {
  if ((EST.state === 'run' && cajaDe() !== 'auto') || (EST.state === 'count' && cajaDe() === 'manual'))
    cambiar_(EST.b, dg);
};
export const volver = () => {
  if (EST.state !== 'run' || EST.b.muerto || parado() || (EST.rep && EST.rep.sigue)) return;
  EST.rep = null;
  EST.b.lim = 1;
  recolocar(EST.b);
  EST.b.xT = null;
  EST.avT = 0;
  $('volv').hidden = true;
  limpiarRotura(EST.me);
  EST.golpeT = 99;
  $('golpeV').style.opacity = 0;
  // contra un amigo manda el reloj de verdad: volver cuesta arrancar de cero y, si la sala lo pide, esperar parado
  const duo = amigo(),
    esp = duo && EST.reg ? +EST.reg.vuelta : 0;
  if (duo) EST.b.para = EST.t + esp;
  else {
    EST.t += 5;
    EST.b.pen += 5;
  }
  if (!esp) say(duo ? 'De vuelta a la pista' : 'De vuelta a la pista  +5 s', 1.5);
  EST.avT = 0;
  placeCam(1);
};
