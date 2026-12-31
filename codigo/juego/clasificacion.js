import { NOMB, ORD } from '../datos/reglas.js';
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
export const cierre = (tit, txt) => {
  const ult = EST.cp.i === EST.cp.L.length - 1,
    gano = EST.cp.gral === 1;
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
      : txt + ' En la asistencia te dejan ' + (EST.VEH ? 'la moto como nueva.' : 'el carro como nuevo.'),
    tabla(),
    ult ? 'Volver al menú' : 'Siguiente tramo',
    false,
  );
};
