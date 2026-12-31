import { tick } from './tick.js';
import { D, EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, abs, coarse, floor, max, min } from '../nucleo/mate.js';
import { CAL, MARGEN, bajar, cal, limitada } from '../render/calidad.js';
import { BAJO } from '../render/equipo.js';
import { dibujar } from '../render/postproceso.js';
import { size } from '../render/tamano.js';

/* RITMO. La pantalla marca el paso: se mide su frecuencia y el tiempo de cada cuadro se redondea a ella, para que el avance sea parejo.
   Si se pierden cuadros, baja la resolución en pasos pequeños; si sobra, la recupera. Cambiar de calidad es el último recurso. */
export let paso0 = 1 / 60;
let anillo = [];
let perd = 0;
let bien = 0;
let nq = 0;
let topeE = 1;
let malos = 0;
let tope30 = false;
let probado = false;
const PISO = coarse ? 0.72 : 0.6;
let fpsN = 0;
let fpsT = 0;
export const ritmo = (dt) => {
  if (dt <= 0 || dt > 0.12) return dt;
  anillo.push(dt);
  if (anillo.length > 90) anillo.shift();
  if (anillo.length > 30 && anillo.length % 15 === 0) {
    const o = anillo.slice().sort((x, y) => x - y),
      m = o[floor(o.length * 0.3)];
    if (m > 0.0035) paso0 = m;
  }
  const k = max(1, Math.round(dt / paso0));
  return abs(dt - k * paso0) < paso0 * 0.3 ? k * paso0 : dt;
};
export const adaptar = (dt) => {
  if (document.hidden || EST.state !== 'run' || sv.cal != null) {
    nq = perd = 0;
    return;
  }
  const meta = max(paso0, 1 / 62);
  nq++;
  if (dt > meta * 1.45) perd++;
  if (nq < 60) return;
  const f = perd / nq,
    nq0 = nq;
  nq = perd = 0;
  // va parejo pero a 30: si a la gráfica le sobra, es la pantalla la que manda
  if (paso0 > 0.0195 && f < 0.12 && !EST.mitad && !tope30 && !probado) {
    probado = true;
    tope30 = limitada(paso0);
  }
  const lento = paso0 > 0.0195 && !tope30 && !EST.mitad;
  if (f > 0.12 || lento) {
    bien = 0;
    MARGEN.holgado = 0;
    if (EST.esc > PISO + 0.02) {
      topeE = max(PISO, EST.esc - 0.04);
      EST.esc = max(PISO, EST.esc - (f > 0.35 || lento ? 0.2 : 0.1));
      size();
    } else if (cal < 4) {
      bajar();
      EST.esc = topeE = 0.85;
      size();
    } else if (f > 0.35 && !EST.mitad && ++malos > 2) {
      // con todo al mínimo sigue perdiendo cuadros: 30 parejos se sienten mejor que 45 a saltos
      EST.mitad = true;
      malos = 0;
      anillo = [];
    }
    nq = -20;
  } else if (f < 0.02) {
    if (EST.esc > 0.99) MARGEN.holgado += nq0 / 60;
    if (++bien % 14 === 0) topeE = min(1, topeE + 0.08);
    if (bien > 7 && EST.esc < topeE - 0.01) {
      bien = 0;
      EST.esc = min(topeE, EST.esc + 0.06);
      size();
      nq = -20;
    }
  } else bien = 0;
};
const cuadros = (n) => {
  if (!sv.fps) return;
  fpsN++;
  if (n - fpsT > 500) {
    $('fps').textContent =
      Math.round((fpsN * 1000) / (n - fpsT)) +
      ' FPS · ' +
      CAL[max(0, cal)].n +
      (EST.mitad ? ' a 30' : '') +
      ' · ' +
      Math.round(EST.esc * 100) +
      ' %';
    fpsN = 0;
    fpsT = n;
  }
};
let fallos = 0;
let rafA = 0;
let rafM = 16;
let turno = 0;
/* batería: una pantalla de 120 Hz no necesita 120 cuadros en un celular, y un menú quieto necesita muchos menos */
const saltar = (n) => {
  const d = n - rafA;
  rafA = n;
  if (d > 2 && d < 40) rafM += (d - rafM) * 0.05;
  turno++;
  const cada =
    EST.state === 'pause' && !EST.foto
      ? max(1, Math.round(100 / rafM))
      : !coarse
        ? BAJO && EST.panel
          ? 2
          : 1
        : (rafM < 9.6 ? 2 : 1) * (EST.panel ? 2 : 1);
  if (EST.mitad && !EST.panel && turno % (2 * cada)) return true;
  return turno % cada !== 0;
};
export const loop = (n) => {
  requestAnimationFrame(loop);
  if (saltar(n)) return;
  const cr = (n - EST.last) / 1000 || 0;
  EST.last = n;
  if (D.hold || EST.sinGL) return;
  try {
    adaptar(cr);
    tick(min(0.05, ritmo(cr)));
    dibujar();
    cuadros(n);
    fallos = 0;
  } catch (e) {
    // un cuadro malo no detiene el juego; si se repite, se avisa en vez de dejar la pantalla congelada
    if (++fallos === 1) console.error(e);
    if (fallos === 40)
      arranque.mostrar('Algo falló', 'El juego no puede seguir. Vuelve a cargar; tus tiempos están guardados.', true);
  }
};
