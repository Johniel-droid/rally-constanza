import { azar } from '../nucleo/azar.js';
import { textoGo } from '../interfaz/arrancar.js';
import { LVF, NOMB, RUTAS } from '../datos/reglas.js';
import { preparar } from './preparar.js';
import { start } from './salida.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';

/* la ruta elegida: nombre y tramos, por su puesto en la lista */
export const ruta = () => RUTAS[EST.VEH][sv.ruta | 0] || RUTAS[EST.VEH][0];
export const campeonato = () => {
  EST.mode = 'tt';
  EST.cp = {
    i: 0,
    L: ruta()[1],
    n: ruta()[0],
    T: [0, ...NOMB.map(() => 0)],
    f: NOMB.map(() => azar() * 0.03),
  };
  irTramo($('champ'));
};
export const irTramo = (q) => {
  q.firstElementChild.textContent = 'Preparando tramo…';
  setTimeout(() => {
    preparar(EST.cp.L[EST.cp.i]);
    EST.cp.sim = EST.cp.f.map((f) => EST.oro * (LVF[sv.level] + f + azar() * 0.045));
    textoGo();
    start('tt');
  }, 40);
};
