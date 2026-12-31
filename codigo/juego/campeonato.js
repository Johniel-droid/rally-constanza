import { azar } from '../nucleo/azar.js';
import { textoGo } from '../interfaz/arrancar.js';
import { LVF, NOMB, RUTAS } from '../datos/reglas.js';
import { CLIMAS } from '../datos/climas.js';
import { hayDano } from './dano_rally.js';
import { abrirAsistencia } from './asistencia.js';
import { preparar } from './preparar.js';
import { start } from './salida.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';

/* la ruta elegida: nombre y tramos, por su puesto en la lista */
export const ruta = () => RUTAS[sv.ruta | 0] || RUTAS[0];
/* la mitad de los tramos va con el clima de siempre; el primero, siempre */
const sorteo = (i) => (!i || Math.random() < 0.45 ? 'tramo' : CLIMAS[1 + Math.floor(Math.random() * 3)][0]);
export const campeonato = () => {
  const [n, L] = ruta();
  EST.mode = 'tt';
  EST.cp = {
    r: sv.ruta | 0,
    i: 0,
    L,
    n,
    T: [0, ...NOMB.map(() => 0)],
    f: NOMB.map(() => +(azar() * 0.03).toFixed(4)),
    c: L.map((_, i) => (sv.racl === 'cambia' ? sorteo(i) : 'tramo')),
    d: null, // daño que trae el carro
    k: sv.rada, // ¿el daño pasa de un tramo a otro?
    lv: sv.level,
    a: 0,
  };
  irTramo($('champ'));
};
/* el rally guardado, si todavía sirve */
export const pendiente = () => {
  const g = sv.rally,
    R = g && RUTAS[g.r];
  return R && g.i > 0 && g.i < R[1].length && g.c.length === R[1].length ? g : null;
};
export const seguirRally = () => {
  const g = pendiente();
  if (!g) return;
  EST.mode = 'tt';
  EST.cp = { ...g, T: [...g.T], n: RUTAS[g.r][0], L: RUTAS[g.r][1] };
  if (toca()) return abrirAsistencia(irTramo);
  irTramo($('rsig'));
};
const toca = () => EST.cp.k && !EST.cp.a && hayDano(EST.cp.d);
export const siguiente = () => {
  if (toca()) return abrirAsistencia(irTramo);
  irTramo($('again'));
};
export const irTramo = (q) => {
  q.firstElementChild.textContent = 'Preparando tramo…';
  setTimeout(() => {
    preparar(EST.cp.L[EST.cp.i]);
    EST.cp.sim = EST.cp.f.map((f) => EST.oro * (LVF[EST.cp.lv] + f + azar() * 0.045));
    // de vez en cuando a un rival le va mal: un pinchazo o una salida de pista
    EST.cp.mal = -1;
    if (azar() < 0.3) {
      const k = Math.floor(azar() * NOMB.length);
      EST.cp.sim[k] += 15 + azar() * 40;
      EST.cp.mal = k;
    }
    textoGo();
    start('tt');
  }, 40);
};
