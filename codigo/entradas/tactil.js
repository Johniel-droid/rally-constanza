import { marcha } from '../juego/acciones.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, PI, abs, clamp, coarse, cos, max, min, sin } from '../nucleo/mate.js';
import { usarMia } from '../juego/habilidades.js';
import { agarra, arrastra, conPalanca, sueltaPal } from './palanca.js';
import { lavar } from '../vehiculos/parabrisas.js';

/* ═════════ PANTALLA TÁCTIL ═════════
   Un solo manejador para todos los dedos. En cada aviso del navegador se compara con la lista de dedos que de verdad
   están sobre la pantalla (`e.touches`): si se perdió el aviso de que uno se levantó, se suelta ahí mismo. Por eso
   ningún botón guarda su propio estado: lo que está pisado se calcula siempre a partir de los dedos. */
const T = (EST.tac = { steer: 0 });
const dedos = new Map(); // id → { r: qué hace, b: botón, x, y, x0, ... }
const zona = $('zona'),
  aro = $('aro'),
  pal = $('pal'),
  tim = $('tim'),
  caja = $('touch');
const FLE = [...document.querySelectorAll('#touch .fle button')];
const PED = [...document.querySelectorAll('#touch .der button[data-k]')];
const SENS = [1.3, 1, 0.75]; // cuánto hay que mover el dedo
export const viva = () => !EST.panel && (EST.state === 'run' || EST.state === 'count');
const pulso = () => {
  try {
    navigator.vibrate && navigator.vibrate(9);
  } catch (e) {}
};
const curva = (u, z, g) => (abs(u) < z ? 0 : Math.sign(u) * ((min(1, abs(u)) - z) / (1 - z)) ** g);

/* ── lo que está pisado ── */
const pis = {};
const pisa = (k) => {
  for (const n of ['left', 'right', 'gas', 'brake', 'mano', 'emb']) {
    const v = !!k[n];
    if (v === !!pis[n]) continue;
    pis[n] = keys[n] = v;
    for (const b of n === 'left' || n === 'right' ? FLE : PED) if (b.dataset.k === n) b.classList.toggle('on', v);
    if (v) pulso();
  }
};
const calcula = () => {
  const k = {},
    tac = sv.tac;
  let g = null; // manda el último dedo que llegó a girar
  T.steer = tac === 'inclina' ? T.steer : 0;
  for (const d of dedos.values()) {
    if (d.r === 'pedal') k[d.b.dataset.k] = 1;
    if (d.r !== 'gira') continue;
    g = d;
    if (tac === 'lados') k[d.x < innerWidth / 2 ? 'left' : 'right'] = 1;
  }
  if (k.left && k.right) {
    k.left = k.right = 0;
    k.brake = 1; // los dos lados a la vez: frena
  }
  if (g && tac === 'botones') k[g.x < g.m ? 'left' : 'right'] = 1;
  if (g && tac === 'volante') {
    const r = clamp(innerWidth * 0.1, 54, 84) * SENS[sv.sens];
    // si el dedo se pasa del tope, el centro lo sigue: así al devolverte responde enseguida
    g.x0 = clamp(g.x0, g.x - r, g.x + r);
    const u = (g.x - g.x0) / r;
    T.steer = curva(u, 0.05, 1.3);
    aro.style.setProperty('--u', u.toFixed(3));
  }
  if (g && tac === 'palanca') {
    const u = clamp((g.x - g.m) / (g.w * 0.42 * SENS[sv.sens]), -1, 1);
    T.steer = curva(u, 0.1, 1.2);
    pal.style.setProperty('--u', u.toFixed(3));
  }
  if (g && tac === 'timon') {
    T.steer = curva(g.g / (1.75 * SENS[sv.sens]), 0.03, 1.1);
    tim.style.setProperty('--g', g.g.toFixed(3) + 'rad');
  }
  aro.classList.toggle('on', !!g && tac === 'volante');
  pal.classList.toggle('on', !!g && tac === 'palanca');
  tim.classList.toggle('on', !!g && tac === 'timon');
  if (!g) {
    aro.style.cssText = '';
    pal.style.removeProperty('--u');
    tim.style.removeProperty('--g');
  }
  $('lad').className = k.left ? 'l' : k.right ? 'r' : k.brake && tac === 'lados' ? 'l r' : '';
  pisa(k);
};
/* ¿hay algún dedo puesto? Con el gas solo, en la salida cualquier toque hace de acelerador */
export const hayDedo = () => [...dedos.values()].some((d) => d.r !== 'clic');
export const soltarTodo = () => {
  sueltaPal();
  dedos.clear();
  calcula();
};

/* ── un dedo ── */
const nace = (id, el, x, y) => {
  const b = el.closest ? el.closest('button') : null,
    d = { r: 'nada', b, x, y, x0: x };
  if (el.closest && el.closest('#hpl')) {
    agarra(x, y);
    d.r = 'palanca';
    d.b = null;
  } else if (b && b.dataset.s) {
    marcha(+b.dataset.s);
    pulso();
    b.classList.add('on');
    d.r = 'marcha';
  } else if (b && PED.includes(b)) d.r = 'pedal';
  else if (el === zona || FLE.includes(b)) {
    d.r = 'gira';
    if (sv.tac === 'botones') {
      const [p, q] = FLE.map((f) => f.getBoundingClientRect());
      d.m = (p.right + q.left) / 2;
    } else if (sv.tac === 'volante') {
      const w = aro.offsetWidth / 2;
      aro.style.left = clamp(x, w + 6, innerWidth - w - 6) + 'px';
      aro.style.right = 'auto';
      aro.style.bottom = clamp(innerHeight - y - 32, 14, innerHeight * 0.5) + 'px';
    } else if (sv.tac === 'palanca' || sv.tac === 'timon') {
      const c = (sv.tac === 'palanca' ? pal : tim).getBoundingClientRect();
      d.m = c.left + c.width / 2;
      d.n = c.top + c.height / 2;
      d.w = c.width;
      d.a = Math.atan2(y - d.n, x - d.m);
      d.g = 0;
    }
  } else if (b && b.id === 'lav') lavar(EST.me);
  else if (b && b.id === 'hab') usarMia();
  else if (b && b.id !== 'boc') d.r = 'clic';
  dedos.delete(id);
  dedos.set(id, d);
};
const anda = (d, x, y) => {
  d.x = x;
  d.y = y;
  if (d.r === 'palanca') arrastra(x, y);
  if (d.r === 'pedal')
    // el pulgar puede pasar de un pedal a otro sin levantarse
    for (const b of PED) {
      if (b === d.b) continue;
      const c = b.getBoundingClientRect();
      if (c.width && x > c.left && x < c.right && y > c.top && y < c.bottom) d.b = b;
    }
  if (d.g !== undefined) {
    const a = Math.atan2(y - d.n, x - d.m);
    let v = a - d.a;
    if (v > PI) v -= 2 * PI;
    if (v < -PI) v += 2 * PI;
    d.a = a;
    // pegado al eje el ángulo salta: no cuenta
    if (Math.hypot(x - d.m, y - d.n) > d.w * 0.13) d.g = clamp(d.g + v, -1.9, 1.9);
  }
};
const muere = (id, toque) => {
  const d = dedos.get(id);
  if (!d) return;
  dedos.delete(id);
  if (d.r === 'palanca') sueltaPal();
  if (d.r === 'marcha') d.b.classList.remove('on');
  // con otro dedo en la pantalla el navegador no avisa los toques cortos: pausa y cámara se atienden aquí
  if (d.r === 'clic' && toque) {
    const c = d.b.getBoundingClientRect();
    if (d.x > c.left - 12 && d.x < c.right + 12 && d.y > c.top - 12 && d.y < c.bottom + 12) d.b.click();
  }
};

/* ── del navegador a los dedos ── */
const toca = (e) => {
  const v = viva();
  // en carrera nada de lo que haga el navegador con un toque sirve; en los menús, solo se le quita el zoom de dos dedos
  if (e.cancelable && (v || e.touches.length > 1)) e.preventDefault();
  if (!v) return dedos.size ? soltarTodo() : undefined;
  const hay = new Set();
  for (const t of e.touches) {
    hay.add(t.identifier);
    const d = dedos.get(t.identifier);
    if (d) anda(d, t.clientX, t.clientY);
    // uno que ya estaba puesto (por ejemplo, desde antes de cerrar el menú) también cuenta, menos para tocar botones
    else if (
      e.type === 'touchstart' ||
      t.target === zona ||
      PED.includes(t.target.closest && t.target.closest('button'))
    )
      nace(t.identifier, t.target, t.clientX, t.clientY);
  }
  for (const t of e.changedTouches) if (!hay.has(t.identifier)) muere(t.identifier, e.type === 'touchend');
  for (const id of dedos.keys()) if (typeof id === 'number' && !hay.has(id)) muere(id, false);
  calcula();
};
for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
  document.addEventListener(n, toca, { passive: false, capture: true });
/* ratón o lápiz sobre los mismos botones, en equipos que tienen las dos cosas */
caja.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' || !viva()) return;
  e.preventDefault();
  nace('p' + e.pointerId, e.target, e.clientX, e.clientY);
  calcula();
});
addEventListener('pointermove', (e) => {
  const d = dedos.get('p' + e.pointerId);
  if (!d) return;
  anda(d, e.clientX, e.clientY);
  calcula();
});
for (const n of ['pointerup', 'pointercancel'])
  addEventListener(n, (e) => {
    if (!dedos.has('p' + e.pointerId)) return;
    muere('p' + e.pointerId, false);
    calcula();
  });
/* si la página pierde el control de la pantalla, se suelta todo */
for (const n of ['blur', 'pagehide', 'orientationchange']) addEventListener(n, soltarTodo);
document.addEventListener('visibilitychange', soltarTodo);

/* ── inclinar ── sale de la gravedad, así que da igual hacia qué lado esté acostado el celular */
let oye = false;
const inclina = (e) => {
  if (e.beta == null || sv.tac !== 'inclina') return;
  const b = (e.beta * PI) / 180,
    g = (e.gamma * PI) / 180,
    a = (((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * PI) / 180,
    der = -cos(b) * sin(g) * cos(a) - sin(b) * sin(a), // cuánto apunta hacia arriba el borde derecho de la pantalla
    u = clamp(Math.asin(clamp(-der, -1, 1)) / (0.44 * SENS[sv.sens]), -1, 1);
  T.steer += (curva(u, 0.06, 1.2) - T.steer) * 0.5;
};
/* en iPhone hay que pedir permiso, y solo se puede pedir al tocar algo */
export const pedirInclinar = async () => {
  if (sv.tac !== 'inclina' || oye) return true;
  try {
    const D = window.DeviceOrientationEvent;
    if (!D) throw 0;
    if (D.requestPermission && (await D.requestPermission()) !== 'granted') throw 0;
    addEventListener('deviceorientation', inclina);
    return (oye = true);
  } catch (e) {
    return false;
  }
};

/* ── tamaño ── los botones crecen desde su esquina, hasta donde quepan los dos grupos sin pisarse */
let medir = true;
export const remedir = () => (medir = true);
addEventListener('resize', remedir);
const TAM = [0.84, 1, 1.22];
const ajusta = () => {
  const a = document.querySelector('#touch .izq'),
    b = document.querySelector('#touch .der');
  if (!b.offsetWidth) return;
  medir = false;
  const w = a.offsetWidth + b.offsetWidth,
    h = max(a.offsetHeight, b.offsetHeight),
    k = min(TAM[sv.tam], (innerWidth - 44) / w, (innerHeight * (innerWidth > innerHeight ? 0.52 : 0.4)) / h);
  caja.style.setProperty('--tb', k.toFixed(3));
  caja.style.setProperty('--ha', (a.offsetHeight * k || 82).toFixed(0) + 'px');
  caja.style.setProperty('--an', (a.offsetWidth * k).toFixed(0) + 'px');
};
/* ¿el carro acelera solo? También en manual con la palanca: el pulgar derecho está ocupado con los cambios */
export const gasAuto = () => coarse && (sv.gasa || sv.tac === 'lados' || conPalanca());
/* en cada cuadro */
export const gasSolo = () => {
  if (!coarse) return;
  if (dedos.size && !viva()) soltarTodo();
  if (medir && viva()) ajusta();
  // el gas va a fondo mientras no frenes
  if (gasAuto() && viva()) keys.gas = !keys.brake;
};
