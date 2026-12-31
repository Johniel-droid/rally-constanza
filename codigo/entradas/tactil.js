import { marcha } from '../juego/acciones.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, PI, abs, clamp, coarse, cos, max, sin } from '../nucleo/mate.js';
import { lavar } from '../vehiculos/parabrisas.js';

/* ═════════ PANTALLA TÁCTIL ═════════
   Tres maneras de girar: deslizar el pulgar (analógico, sale donde pongas el dedo), dos flechas o inclinar el celular.
   Los pedales van a la derecha y el gas se puede dejar en automático. */
const T = (EST.tac = { steer: 0, id: null, x0: 0 });
const pulso = () => {
  try {
    navigator.vibrate && navigator.vibrate(9);
  } catch (e) {}
};

/* ── volante deslizable ── */
const zona = $('zona'),
  aro = $('aro');
const recorrido = () => clamp(innerWidth * 0.1, 54, 84);
const mueve = (x) => {
  const r = recorrido();
  // si el dedo se pasa del tope, el centro lo sigue: así al devolverte responde enseguida
  T.x0 = clamp(T.x0, x - r, x + r);
  const u = (x - T.x0) / r;
  T.steer = abs(u) < 0.05 ? 0 : Math.sign(u) * ((abs(u) - 0.05) / 0.95) ** 1.3;
  aro.style.setProperty('--u', u.toFixed(3));
  aro.style.left = T.x0 + 'px';
};
zona.addEventListener('pointerdown', (e) => {
  if (sv.tac !== 'volante' || T.id !== null) return;
  e.preventDefault();
  try {
    zona.setPointerCapture(e.pointerId);
  } catch (_) {}
  T.id = e.pointerId;
  const m = recorrido() + 30;
  T.x0 = max(m, e.clientX);
  aro.style.bottom = clamp(innerHeight - e.clientY - 32, 14, innerHeight * 0.5) + 'px';
  aro.classList.add('on');
  mueve(e.clientX);
});
zona.addEventListener('pointermove', (e) => e.pointerId === T.id && mueve(e.clientX));
const suelta = (e) => {
  if (e && e.pointerId !== T.id) return;
  T.id = null;
  T.steer = 0;
  aro.classList.remove('on');
  aro.style.cssText = '';
};
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zona.addEventListener(n, suelta);
addEventListener('blur', () => suelta());

/* ── inclinar ── sale de la gravedad, así que da igual hacia qué lado esté acostado el celular */
let oye = false;
const inclina = (e) => {
  if (e.beta == null || sv.tac !== 'inclina') return;
  const b = (e.beta * PI) / 180,
    g = (e.gamma * PI) / 180,
    a = (((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * PI) / 180,
    der = -cos(b) * sin(g) * cos(a) - sin(b) * sin(a), // cuánto apunta hacia arriba el borde derecho de la pantalla
    u = clamp(Math.asin(clamp(-der, -1, 1)) / 0.44, -1, 1),
    s = abs(u) < 0.06 ? 0 : Math.sign(u) * ((abs(u) - 0.06) / 0.94) ** 1.2;
  T.steer += (s - T.steer) * 0.5;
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

/* ── botones ── */
document.querySelectorAll('#touch button[data-k],#touch button[data-s]').forEach((q) => {
  const set = (v) => (e) => {
    e.preventDefault();
    if (v) pulso();
    if (q.dataset.s) {
      if (v) marcha(+q.dataset.s);
    } else keys[q.dataset.k] = v;
    q.classList.toggle('on', v);
  };
  q.addEventListener('pointerdown', (e) => {
    try {
      q.setPointerCapture(e.pointerId);
    } catch (_) {}
    set(true)(e);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) q.addEventListener(n, set(false));
});
$('lav').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  lavar(EST.me);
});
/* con «Acelerar solo», el gas va a fondo mientras no frenes */
export const gasSolo = () => {
  if (coarse && sv.gasa && !EST.panel && (EST.state === 'run' || EST.state === 'count')) keys.gas = !keys.brake;
};

/* ── ajustes ── */
const MODOS = {
  volante: 'Desliza el pulgar izquierdo hacia donde quieres ir. Mientras más lejos, más gira.',
  botones: 'Dos flechas a la izquierda.',
  inclina: 'Inclina el celular como si fuera el volante.',
};
const pinta = (aviso) => {
  for (const k in MODOS) $('tc-' + k).setAttribute('aria-pressed', k === sv.tac);
  $('tcd').textContent = aviso || MODOS[sv.tac];
  $('gsa').firstElementChild.textContent = sv.gasa ? 'Sí' : 'No';
  $('pco').firstElementChild.textContent = sv.pant ? 'Sí' : 'No';
  document.body.dataset.tac = sv.tac;
  document.body.dataset.gasa = sv.gasa ? 1 : 0;
};
for (const k in MODOS)
  $('tc-' + k).onclick = async () => {
    const antes = sv.tac;
    sv.tac = k;
    T.steer = 0;
    let av = '';
    if (!(await pedirInclinar())) {
      sv.tac = antes === 'inclina' ? 'volante' : antes;
      av = 'Este celular no dio permiso para leer la inclinación.';
    }
    save();
    pinta(av);
  };
$('gsa').onclick = () => {
  sv.gasa = !sv.gasa;
  keys.gas = false;
  save();
  pinta();
};
$('pco').onclick = () => {
  sv.pant = !sv.pant;
  save();
  pinta();
};
pinta();
