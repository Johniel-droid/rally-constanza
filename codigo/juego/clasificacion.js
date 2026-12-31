import { NOMB, ORD } from '../datos/reglas.js';
import { conClima } from '../datos/climas.js';
import { hayDano, tomarDano } from './dano_rally.js';
import { guardarRally, olvidarRally } from './rally_guardado.js';
import { cuadro } from '../interfaz/cuadro.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { fmt } from '../nucleo/mate.js';

export const sumar = (x) => {
  EST.cp.puesto = 1 + EST.cp.sim.filter((q) => q < x).length;
  EST.cp.T = EST.cp.T.map((v, k) => v + (k ? EST.cp.sim[k - 1] : x));
  EST.cp.gral = 1 + EST.cp.T.slice(1).filter((q) => q < EST.cp.T[0]).length;
};
const tabla = () => {
  const L = EST.cp.T.map((p, i) => [i ? NOMB[i - 1] : 'Tú', p]).sort((x, y) => x[1] - y[1]);
  return L.map((q, i) => [i + 1 + '.º  ' + q[0], i ? '+' + (q[1] - L[0][1]).toFixed(1) : fmt(q[1], 2)]);
};
/* `fuera`: abandonó. El carro lo rehacen entero mientras corre la penalización */
export const cierre = (tit, txt, fuera) => {
  const c = EST.cp,
    ult = c.i === c.L.length - 1,
    gano = c.gral === 1;
  if (c.mal >= 0) txt += ` ${NOMB[c.mal]} tuvo un percance y perdió tiempo.`;
  if (ult) olvidarRally();
  else {
    c.d = c.k && !fuera ? tomarDano() : null;
    c.a = 0;
    c.i++;
    guardarRally();
  }
  c.fin = ult;
  if (ult && gano) sv.copas = (sv.copas || 0) + 1;
  save();
  cuadro(
    ult ? (gano ? '¡Ganaste el rally!' : 'Fin del rally') : tit,
    ult
      ? txt +
          ' ' +
          (gano
            ? 'Llevas ' + sv.copas + (sv.copas === 1 ? ' copa.' : ' copas.')
            : 'Quedaste ' + ORD[EST.cp.gral].toLowerCase() + ' en la general.')
      : `${txt} Sigue ${EST.STAGES[c.L[c.i]].name}${conClima(c.c[c.i])}.` + (fuera ? ' El carro sale como nuevo.' : ''),
    tabla(),
    ult ? 'Volver al menú' : hayDano(c.d) ? 'Ir a la asistencia' : 'Siguiente tramo',
    false,
  );
};
