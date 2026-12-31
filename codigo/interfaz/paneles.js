import { EST } from '../nucleo/estado.js';
import { $ } from '../nucleo/mate.js';

const PAN = [
  'home',
  'tramo',
  'ajustes',
  'garage',
  'help',
  'end',
  'sonido',
  'camp',
  'escuela',
  'sala',
  'reglas',
  'reto',
  'mandos',
];
export const show = (p) => {
  EST.panel = p;
  for (const i of PAN) $(i).hidden = i !== p;
  $('ui').hidden = !p;
  $('ui').className = p === 'escuela' ? 'lleno' : p === 'tramo' ? 'medio' : '';
  $('ui').scrollTop = 0;
  if (!p) $('ui').blur();
};
