import { say } from '../interfaz/avisos.js';
import { nombre } from './mesa.js';
import { parado } from './normas.js';
import { EST } from '../nucleo/estado.js';
import { $, abs, floor, lerp } from '../nucleo/mate.js';
import { START } from '../pistas/pista.js';

/* ── la distancia con los demás, en segundos ── se apunta a qué hora pasó cada uno por cada 10 m del camino */
const PASO = 10;
const apunta = (l, s) => {
  const n = floor((s - START) / PASO),
    i0 = l.length,
    t0 = i0 ? l[i0 - 1] : 0;
  // si se perdieron cuadros, el tiempo se reparte entre lo que falta
  for (let i = i0; i <= n; i++) l.push(lerp(t0, EST.t, (i - i0 + 1) / (n - i0 + 1)));
};
const cuando = (l, s) => {
  const x = (s - START) / PASO,
    i = floor(x);
  return i < 0 || i >= l.length ? null : i + 1 < l.length ? lerp(l[i], l[i + 1], x - i) : l[i];
};
export const apuntaPaso = () => {
  if (EST.state !== 'run') return;
  apunta(EST.pasM, EST.b.s);
  EST.riv.forEach((q, i) => !q.viejo && apunta((EST.pasO[i] = EST.pasO[i] || []), q.s));
  // cuenta de quien está detenido por una regla
  const n = parado() ? Math.ceil(EST.b.para - EST.t) : 0;
  if (n !== EST.paraN) {
    if (n) say('Sales en ' + n, 0.95);
    else say('¡Dale!', 0.8);
    EST.paraN = n;
  }
};
/* con quién se mide: el que va justo delante; si voy primero, el que me sigue */
const conQuien = () => {
  let a = -1,
    z = -1;
  EST.riv.forEach((q, i) => {
    if (q.viejo || q.muerto || q.s >= EST.FIN) return;
    if (q.s > EST.b.s) {
      if (a < 0 || q.s < EST.riv[a].s) a = i;
    } else if (z < 0 || q.s > EST.riv[z].s) z = i;
  });
  return a >= 0 ? a : z;
};
/* negativo: voy adelante por esos segundos */
export const brecha = (i = conQuien()) => {
  const q = EST.riv[i];
  if (!q) return null;
  const voy = EST.b.s >= q.s,
    t = cuando(voy ? EST.pasM : EST.pasO[i] || [], voy ? q.s : EST.b.s);
  return t == null ? null : voy ? t - EST.t : EST.t - t;
};
let conA = -1;
export const diferencia = () => {
  if (EST.t < 3 || EST.wait > 0) return;
  const i = conQuien(),
    g = brecha(i);
  EST.dvS = g == null ? null : EST.dvS == null || i !== conA ? g : lerp(EST.dvS, g, 0.5);
  conA = i;
  $('delta').textContent =
    g == null ? '' : (EST.dvS <= 0 ? '−' : '+') + abs(EST.dvS).toFixed(1) + ' s con ' + nombre(EST.riv[i].de);
  $('delta').style.color = EST.dvS <= 0 ? '#9df07a' : '#ffb39a';
};
