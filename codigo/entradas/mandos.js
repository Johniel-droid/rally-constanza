import { camara } from '../camara/cambiar.js';
import { tocar } from '../juego/bocina.js';
import { marcha, volver } from '../juego/acciones.js';
import { usarMia } from '../juego/habilidades.js';
import { pedirReparar } from '../juego/reparar.js';
import { pause, resume } from '../juego/pausa.js';
import { salirRep } from '../juego/repeticion.js';
import { EST } from '../nucleo/estado.js';
import { $, abs } from '../nucleo/mate.js';
import { lavar } from '../vehiculos/parabrisas.js';

/* control de consola: palanca izquierda, gatillos, A freno de mano, RB y LB cambian, X embrague o habilidad, Y vuelve, B repara o habilidad, Start pausa,
   cruceta arriba bocina y abajo lava el parabrisas */
let pa = [];
export const mandos = () => {
  let g = null;
  try {
    g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((q) => q && q.connected);
  } catch (e) {}
  if (!g) {
    EST.pad = null;
    return;
  }
  const B2 = (i) => (g.buttons[i] ? g.buttons[i].value || +g.buttons[i].pressed : 0),
    x = g.axes[0] || 0,
    dz = abs(x) < 0.12 ? 0 : ((abs(x) - 0.12) / 0.88) * Math.sign(x);
  EST.pad = {
    g,
    steer: dz || (B2(15) ? 1 : B2(14) ? -1 : 0),
    gas: B2(7) > 0.05 ? B2(7) : 0,
    brake: B2(6) > 0.05 ? B2(6) : 0,
    mano: B2(0) > 0.5,
    emb: B2(2),
  };
  const n = [0, 1, 2, 3, 4, 5, 8, 9, 11, 12, 13].map((i) => [i, B2(i) > 0.5]),
    e = (i) => n.find((q) => q[0] === i)[1] && !pa[i];
  if (e(9)) {
    if (EST.state === 'pause') resume();
    else if (EST.state === 'replay') salirRep();
    else pause();
  }
  if (e(0) && EST.panel) {
    const q = $(EST.panel).querySelector('.b.main,.modo[aria-pressed=true]');
    if (q && !q.disabled) q.click();
  }
  if (!EST.panel) {
    if (e(5)) marcha(1);
    if (e(4)) marcha(-1);
    if (e(3)) volver();
    if (e(1)) EST.hab ? usarMia() : pedirReparar();
    if (e(2) && EST.b.modo !== 'manual') usarMia();
    if (e(8)) camara();
    if (e(11) || e(12)) tocar();
    if (e(13)) lavar(EST.me);
  }
  n.forEach(([i, v]) => (pa[i] = v));
};
