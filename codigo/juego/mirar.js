import { fuera } from '../interfaz/cuadro.js';
import { show } from '../interfaz/paneles.js';
import { look } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { $, ang, atan2, cos, exp, max, sin, ss } from '../nucleo/mate.js';
import { ground } from '../pistas/pista.js';
import { cam } from '../render/escena.js';
import { pintaFin } from './duelo_fin.js';
import { nombre } from './mesa.js';

/* ── ver correr a los demás ── cuando ya terminaste y alguien sigue en pista. EST.mira: a quién */
const enPista = () => EST.riv.filter((q) => !q.viejo && !q.muerto && q.s < EST.FIN);
let h = 0,
  nuevo = true;
export const mirado = () => (EST.mira ? EST.riv.find((q) => q.de === EST.mira) : null);
const pon = (q) => {
  EST.mira = q.de;
  nuevo = true;
  $('min').textContent = nombre(q.de);
  $('mis').hidden = enPista().length < 2;
};
export const mirar = () => {
  const l = enPista();
  if (EST.state !== 'done' || !l.length) return;
  $('cine').hidden = true;
  $('cine').classList.remove('on');
  $('mirar').hidden = false;
  show('');
  pon(l[0]);
};
export const dejarDeMirar = () => {
  if (!EST.mira) return;
  EST.mira = 0;
  $('mirar').hidden = true;
  if (EST.state !== 'done') return;
  fuera();
  show('end');
  pintaFin();
};
$('verc').onclick = mirar;
$('mix').onclick = dejarDeMirar;
$('mis').onclick = () => {
  const l = enPista(),
    i = l.findIndex((q) => q.de === EST.mira);
  if (l.length) pon(l[(i + 1) % l.length]);
};
let calma = 0;
export const camMirar = (dt) => {
  const q = mirado();
  // llegó, se quedó fuera o se fue: un momento más y se pasa al siguiente, o de vuelta al cuadro
  calma = !q || q.viejo || q.muerto || q.s >= EST.FIN ? calma + dt : 0;
  if (!q || calma > 2.2) {
    calma = 0;
    const l = enPista();
    return l.length ? pon(l[0]) : dejarDeMirar();
  }
  const v = q.V.length(),
    a = v > 4 ? atan2(q.V.x, q.V.z) : q.h;
  h = nuevo ? a : h + ang(a - h) * (1 - exp(-4 * dt));
  nuevo = false;
  const D2 = 7.4 - 1.4 * ss(8, 34, v),
    x = q.x - sin(h) * D2,
    z = q.z - cos(h) * D2;
  cam.position.set(x, max(q.y + 2.7, ground(x, z, q.i).y + 1.1), z);
  look.set(q.x + sin(h) * 3, q.y + 1, q.z + cos(h) * 3);
  cam.lookAt(look);
  EST.fov = 56 + 14 * ss(8, 34, v);
};
