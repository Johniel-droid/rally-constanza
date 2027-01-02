import { sfx } from '../audio/mezcla.js';
import { hayDedo } from '../entradas/tactil.js';
import { vibrar } from '../entradas/vibrar.js';
import { say } from '../interfaz/avisos.js';
import { apuntar } from './historial.js';
import { keys } from '../nucleo/entradas.js';
import { D, EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, clamp, coarse, sin } from '../nucleo/mate.js';

/* ═════════ EL ARRANQUE ═════════
   Mientras cuenta el semáforo se sostiene la aguja en lo verde con el acelerador. Lo verde se mueve, y se achica con el
   nivel de los rivales. Quien lo haga mejor sale antes que los demás y con más empuje; pasarse quema las gomas.
   EST.lar: { x aguja, v cuánto se mueve, c centro y w ancho de lo verde, d segundos adentro, t segundos contados } */
const ANTES = 0.35; // segundos antes de la salida en que se decide
const MIDE = 1.5; // y cuánto tiempo se mira
const ANCHO = [0.3, 0.24, 0.19, 0.16];
/* qué sale: nombre, a qué hora arranca, cuánto dura el efecto y cuánto empuja */
const SALE = {
  perfecta: ['¡Salida perfecta!', -ANTES, 1.3, 1.32],
  buena: ['Buena salida', -0.17, 0.7, 1.14],
  normal: ['', 0, 0, 1],
  floja: ['Te quedaste corto', 0.05, 0.6, 0.72],
  quemada: ['¡Quemaste gomas!', 0.05, 0.9, 0.5],
};
const solo = () => coarse && (sv.gasa || sv.tac === 'lados');
export const prepararLargada = () => {
  const r = EST.reg,
    si = !D.auto && (r ? r.sal !== 'pareja' : sv.lar) && !(EST.b.para > 0);
  EST.lar = si ? { x: 0, v: 0, c: 0.68, w: ANCHO[sv.level], d: 0, t: 0, a: 0, ph: (EST.b.s * 7 + sv.stage) % 6 } : null;
  EST.largo = '';
  if (si)
    $('lart').textContent = solo()
      ? 'Toca y suelta para dejar la aguja en lo verde'
      : 'Con el gas, deja la aguja en lo verde';
  $('lar').hidden = true;
};
/* el motor suena según la aguja */
export const enLargada = () => (EST.lar && EST.state === 'count' ? { gas: EST.lar.x * 0.95 } : null);
const decide = (q) => {
  const dif = q.x - q.c,
    dentro = Math.abs(dif) < q.w / 2,
    f = q.d / MIDE;
  return dentro && f > 0.6
    ? 'perfecta'
    : dentro || f > 0.55
      ? 'buena'
      : dif > q.w / 2 + 0.14
        ? 'quemada'
        : dif < -q.w / 2 - 0.16
          ? 'floja'
          : 'normal';
};
/* en cada cuadro de la cuenta */
export const largada = (dt) => {
  const q = EST.lar;
  if (!q) return;
  if (D.auto) {
    EST.lar = null;
    $('lar').hidden = true;
    return;
  }
  const falta = EST.cd - 0.2, // para la salida
    gas = solo() ? hayDedo() || keys.brake : keys.gas || (EST.pad && EST.pad.gas > 0.3);
  $('lar').hidden = !!EST.panel || falta > 3.9;
  // la fuerza del motor manda: uno potente sube de golpe y cuesta más sostenerlo
  const F = 0.75 + 0.45 * (EST.b.pow || 1);
  let r = Math.min(dt, 0.1);
  while (r > 0) {
    const h = Math.min(r, 1 / 120);
    r -= h;
    q.a += h;
    q.v += ((gas ? 2.1 * F : -2) - q.v * 2) * h;
    q.x += q.v * h;
    if (q.x < 0 || q.x > 1) {
      q.x = clamp(q.x, 0, 1);
      q.v = 0;
    }
    q.c = 0.66 + 0.09 * sin(q.a * 1.9 + q.ph) + 0.04 * sin(q.a * 3.7 + q.ph * 2);
    if (falta < ANTES + MIDE && Math.abs(q.x - q.c) < q.w / 2) q.d += h;
  }
  const e = $('lar').style;
  e.setProperty('--x', (q.x * 100).toFixed(1) + '%');
  e.setProperty('--c', ((q.c - q.w / 2) * 100).toFixed(1) + '%');
  e.setProperty('--w', (q.w * 100).toFixed(1) + '%');
  e.setProperty('--d', clamp(q.d / (MIDE * 0.6), 0, 1).toFixed(2));
  if (falta > ANTES) return;
  const r2 = decide(q),
    [t, sal, lan, k] = SALE[r2];
  EST.lar = null;
  EST.largo = r2;
  $('lar').hidden = true;
  Object.assign(EST.b, { sal, lan, lanK: k });
  if (t) say(t, 1.3);
  if (r2 === 'perfecta') {
    sfx('perfecto', { v: 0.8, r: 1.15 });
    vibrar(0.7, 160);
    apuntar('sal');
  } else if (r2 === 'quemada') sfx('rugido', { v: 0.5, r: 1.3 });
};
