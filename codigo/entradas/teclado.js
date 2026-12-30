import { ac, sfx } from '../audio/mezcla.js';
import { camara } from '../camara/cambiar.js';
import { cineFn, cineSalta } from '../camara/meta.js';
import { ESC } from '../interfaz/escuela.js';
import { marcha, volver } from '../juego/acciones.js';
import { inicio, pause, resume } from '../juego/pausa.js';
import { salirRep } from '../juego/repeticion.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';

const MAP = {
  ArrowUp: 'gas',
  KeyW: 'gas',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'mano',
  KeyC: 'emb',
  ShiftLeft: 'emb',
  ShiftRight: 'emb',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyB: 'back',
};
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (ESC.tecla(e, true)) return;
  const run = !EST.panel;
  if (MAP[e.code] && run) {
    keys[MAP[e.code]] = true;
    e.preventDefault();
  }
  if (e.repeat) return;
  if (EST.state === 'done' && !EST.panel && cineFn && /^(Enter|Space|Escape)$/.test(e.code)) {
    e.preventDefault();
    return cineSalta();
  }
  if (e.code === 'Escape' && ESC.q.on) {
    ESC.cerrar();
    return inicio();
  }
  if (EST.state === 'replay') {
    if (e.code === 'Escape') salirRep();
    return;
  }
  if (run) {
    if (e.code === 'KeyR') volver();
    if (e.code === 'KeyE') marcha(1);
    if (e.code === 'KeyQ') marcha(-1);
    if (/^Digit[0-5]$/.test(e.code) && sv.caja === 'manual') marcha(+e.code[5] - EST.b.m.g);
    if (e.code === 'KeyV') camara();
    if (e.code === 'KeyH') sfx('bocina', { v: 0.5, eco: 0.3 });
  }
  if (e.code === 'KeyP' || e.code === 'Escape')
    EST.state === 'pause' || EST.abierto ? resume() : EST.state === 'menu' ? inicio() : pause();
});
addEventListener('keyup', (e) => {
  ESC.tecla(e, false);
  if (MAP[e.code]) keys[MAP[e.code]] = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  ESC.q.ke = {};
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    if (ac) ac.suspend();
  } else if (ac) ac.resume();
});
document.querySelectorAll('#touch button').forEach((q) => {
  const set = (v) => (e) => {
    e.preventDefault();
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
$('volv').onclick = volver;
addEventListener('contextmenu', (e) => e.preventDefault());
