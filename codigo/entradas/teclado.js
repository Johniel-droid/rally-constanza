import { mostrar, ocultar } from '../audio/encender.js';
import { camara } from '../camara/cambiar.js';
import { cineFn, cineSalta } from '../camara/meta.js';
import { ESC } from '../interfaz/escuela.js';
import { hablar } from '../audio/charla.js';
import { enSala } from '../juego/mesa.js';
import { tocar } from '../juego/bocina.js';
import { marcha, volver } from '../juego/acciones.js';
import { cajaDe } from '../juego/normas.js';
import { dejarDeMirar } from '../juego/mirar.js';
import { usarMia } from '../juego/habilidades.js';
import { pedirReparar } from '../juego/reparar.js';
import { inicio, pause, resume } from '../juego/pausa.js';
import { salirRep } from '../juego/repeticion.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { $ } from '../nucleo/mate.js';
import { lavar } from '../vehiculos/parabrisas.js';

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
  if (EST.mira) {
    if (e.code === 'Escape') dejarDeMirar();
    return;
  }
  if (EST.state === 'replay') {
    if (e.code === 'Escape') salirRep();
    return;
  }
  if (run) {
    if (e.code === 'KeyR') volver();
    if (e.code === 'KeyT') pedirReparar();
    if (e.code === 'KeyE') marcha(1);
    if (e.code === 'KeyQ') marcha(-1);
    if (/^Digit[0-5]$/.test(e.code) && cajaDe() === 'manual') marcha(+e.code[5] - EST.b.m.g);
    if (e.code === 'KeyV') camara();
    if (e.code === 'KeyH') tocar();
    if (e.code === 'KeyF' || e.code === 'Enter') usarMia();
    if (e.code === 'KeyN') lavar(EST.me);
    if (e.code === 'KeyM' && enSala()) hablar();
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
    ocultar();
  } else mostrar();
});
$('volv').onclick = volver;
addEventListener('contextmenu', (e) => e.preventDefault());
