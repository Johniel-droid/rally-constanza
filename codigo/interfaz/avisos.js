import { EST } from '../nucleo/estado.js';
import { $ } from '../nucleo/mate.js';

export const say = (x, d = 1.1, n) => {
  $('msg').textContent = x;
  $('msg').className = n ? 'k n' : 'k';
  $('msg').style.opacity = '';
  EST.msgT = d;
};
