import { cuadro, filas } from '../interfaz/cuadro.js';
import { DU, hayOtro, nombre, resultado } from './duelo.js';
import { EST } from '../nucleo/estado.js';
import { $, abs, fmt } from '../nucleo/mate.js';
import { ST, START } from '../pistas/pista.js';

/* ── el cuadro del final contra un amigo; se actualiza solo cuando el otro termina ── */
const km = (s) => ((s - START) / 1000).toFixed(1).replace('.', ',') + ' km';
let detalle = '';
const datos = () => {
  const a = DU.fin,
    b = DU.otro && DU.otro.fin && DU.otro.fin.n === DU.n ? DU.otro.fin : null,
    r = resultado(),
    n = nombre(),
    hay = hayOtro(),
    pide = hay && DU.otro.lis === DU.n + 1,
    [x, z] = DU.sala && DU.sala.anfitrion ? DU.mar : [DU.mar[1], DU.mar[0]];
  return {
    t: r == null ? 'Abandono' : r > 0 ? '¡Ganaste!' : r < 0 ? 'Perdiste' : 'Empate',
    p: !hay
      ? n + ' ya no está en la sala.'
      : pide
        ? n + ' quiere la revancha.'
        : !b
          ? n + ' sigue en pista.'
          : detalle || ST.name + '.',
    f: [
      ['Tú', a && a.t != null ? fmt(a.t) : a ? 'Fuera a los ' + km(a.s) : ''],
      [n, b ? (b.t != null ? fmt(b.t) : 'Fuera a los ' + km(b.s)) : hay ? 'En pista' : 'Se fue'],
      ...(a && b && a.t != null && b.t != null ? [['Diferencia', abs(a.t - b.t).toFixed(2) + ' s']] : []),
      ...(x + z ? [['Marcador', x + ' a ' + z]] : []),
    ],
    q: DU.lis === DU.n + 1 ? 'Esperando a ' + n + '…' : pide ? 'Aceptar la revancha' : 'Revancha',
  };
};
export const pintaFin = () => {
  const d = datos();
  $('et').textContent = d.t;
  $('ep').textContent = d.p;
  filas(d.f);
  $('again').firstElementChild.textContent = d.q;
  $('again').disabled = !hayOtro();
};
export const cierreAmigo = (det = '') => {
  detalle = det;
  const d = datos();
  cuadro(d.t, d.p, d.f, d.q, false);
  if (EST.rec.length < 4) $('replay').hidden = true;
  $('again').disabled = !hayOtro();
};
