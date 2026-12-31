import { say } from '../interfaz/avisos.js';
import { nombre } from './duelo.js';
import { parado } from './normas.js';
import { EST } from '../nucleo/estado.js';
import { $, abs, floor, lerp } from '../nucleo/mate.js';
import { START } from '../pistas/pista.js';

/* ── la distancia con el amigo, en segundos ── se apunta a qué hora pasó cada uno por cada 10 m del camino */
const PASO = 10;
const apunta = (l, s) => {
  const n = floor((s - START) / PASO);
  // si se perdieron cuadros, lo que falta se rellena con la hora de ahora
  for (let i = l.length; i <= n; i++) l.push(EST.t);
};
const cuando = (l, s) => {
  const x = (s - START) / PASO,
    i = floor(x);
  return i < 0 || i >= l.length ? null : i + 1 < l.length ? lerp(l[i], l[i + 1], x - i) : l[i];
};
export const apuntaPaso = () => {
  const q = EST.riv[0];
  if (EST.state !== 'run') return;
  apunta(EST.pasM, EST.b.s);
  if (q && !q.viejo) apunta(EST.pasO, q.s);
  // cuenta de quien está detenido por una regla
  const n = parado() ? Math.ceil(EST.b.para - EST.t) : 0;
  if (n !== EST.paraN) {
    if (n) say('Sales en ' + n, 0.95);
    else say('¡Dale!', 0.8);
    EST.paraN = n;
  }
};
/* negativo: voy adelante por esos segundos */
export const brecha = () => {
  const q = EST.riv[0];
  if (!q || q.viejo || q.muerto || q.s >= EST.FIN) return null;
  const voy = EST.b.s >= q.s,
    t = cuando(voy ? EST.pasM : EST.pasO, voy ? q.s : EST.b.s);
  return t == null ? null : voy ? t - EST.t : EST.t - t;
};
export const diferencia = () => {
  if (EST.t < 3 || EST.wait > 0) return;
  const g = brecha();
  EST.dvS = g == null ? null : EST.dvS == null ? g : lerp(EST.dvS, g, 0.5);
  $('delta').textContent = g == null ? '' : (EST.dvS <= 0 ? '−' : '+') + abs(EST.dvS).toFixed(1) + ' s con ' + nombre();
  $('delta').style.color = EST.dvS <= 0 ? '#9df07a' : '#ffb39a';
};
