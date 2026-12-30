import { barras } from './taller.js';
import { EST } from '../nucleo/estado.js';
import { $ } from '../nucleo/mate.js';

/* carro o moto: los mismos dos botones en «Correr» y en el garaje */
export const VT = ['ve-', 'vg-'];
export const pinV = () => {
  for (const p of VT) {
    $(p + 'c').setAttribute('aria-pressed', !EST.VEH);
    $(p + 'm').setAttribute('aria-pressed', !!EST.VEH);
  }
  barras();
};
