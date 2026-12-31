import { EST } from '../nucleo/estado.js';
import { $ } from '../nucleo/mate.js';

const PAN = [
  'home',
  'tramo',
  'ajustes',
  'garage',
  'end',
  'escuela',
  'sala',
  'reglas',
  'reto',
  'mandos',
  'asis',
  'historia',
];
export const show = (p) => {
  EST.panel = p;
  if (p === 'ajustes' && EST.alAjustes) EST.alAjustes(); // la calidad pudo cambiar sola en la carrera
  EST.hoja = p === 'ajustes' ? $('ajt').querySelector('[aria-pressed=true]').dataset.k : '';
  for (const i of PAN) $(i).hidden = i !== p;
  $('ui').hidden = !p;
  $('ui').className = { escuela: 'lleno', tramo: 'medio', ajustes: 'hoja', garage: 'taller' }[p] || '';
  $('ui').scrollTop = 0;
  if (!p) $('ui').blur();
};
