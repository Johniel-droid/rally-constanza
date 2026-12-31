import { tick } from './tick.js';
import { D, EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, abs, coarse, floor, max, min } from '../nucleo/mate.js';
import { CAL, cal, calidad } from '../render/calidad.js';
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
let holgado = 0; // segundos seguidos con todo al máximo y sin perder cuadros
let techo = 0; // la mejor calidad que este equipo ya demostró que no aguanta, más uno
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
  if (f > 0.12 || paso0 > 0.0195) {
    bien = 0;
    holgado = 0;
    if (EST.esc > PISO + 0.02) {
      topeE = max(PISO, EST.esc - 0.04);
      EST.esc = max(PISO, EST.esc - (f > 0.35 || paso0 > 0.0195 ? 0.2 : 0.1));
      size();
    } else if (cal < 4) {
      techo = cal + 1;
      calidad(cal + 1);
      EST.esc = topeE = 0.85;
      size();
      sv.aut2 = cal;
      save();
    }
    nq = -20;
  } else if (f < 0.02) {
    if (EST.esc > 0.99) holgado += nq0 / 60;
    if (++bien % 14 === 0) topeE = min(1, topeE + 0.08);
    if (bien > 7 && EST.esc < topeE - 0.01) {
      bien = 0;
      EST.esc = min(topeE, EST.esc + 0.06);
      size();
      nq = -20;
    }
  } else bien = 0;
};
/* si la carrera anterior fue sobrada, la siguiente empieza un nivel mejor. Nunca a mitad de carrera: subir da un tirón */
export const subirSiSobra = () => {
  if (sv.cal != null || holgado < 40 || cal <= techo || cal < 1) return;
  holgado = 0;
  calidad(cal - 1);
  sv.aut2 = cal;
  save();
};
const cuadros = (n) => {
  if (!sv.fps) return;
  fpsN++;
  if (n - fpsT > 500) {
    $('fps').textContent =
      Math.round((fpsN * 1000) / (n - fpsT)) +
      ' FPS · ' +
      CAL[max(0, cal)].n +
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
    EST.state === 'pause' ? max(1, Math.round(100 / rafM)) : !coarse ? 1 : (rafM < 9.6 ? 2 : 1) * (EST.panel ? 2 : 1);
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
