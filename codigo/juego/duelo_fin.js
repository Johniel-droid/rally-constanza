import { cuadro, filas } from '../interfaz/cuadro.js';
import { STC } from '../datos/tramos.js';
import { ORD } from '../datos/reglas.js';
import { proxima } from './duelo.js';
import {
  DU,
  campeon,
  clasif,
  de,
  finales,
  hayOtro,
  nombre,
  porPuntos,
  presentes,
  puesto,
  resultado,
  tabla,
  yo,
} from './mesa.js';
import { EST } from '../nucleo/estado.js';
import { $, fmt } from '../nucleo/mate.js';
import { ST, START } from '../pistas/pista.js';

/* ── el cuadro del final con amigos; se actualiza solo mientras los demás van terminando ── */
const km = (s) => ((s - START) / 1000).toFixed(1).replace('.', ',') + ' km';
const lista = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);
let detalle = '';
const quien = (y) => (y === yo() ? 'Tú' : nombre(y));
const datos = () => {
  const l = clasif(),
    r = resultado(),
    p = puesto(),
    n = l.length,
    hay = hayOtro(),
    pista = l.filter((q) => q.e === 'pista').map((q) => nombre(q.y)),
    piden = presentes().filter((q) => q.lis === DU.n + 1),
    ch = finales() ? campeon() : 0,
    pr = finales() ? proxima() : null,
    t0 = l[0] && l[0].t,
    solo = n === 2 && nombre(l.find((q) => q.y !== yo())?.y),
    s = EST.norma ? EST.norma.serie : '0',
    T = tabla(),
    yaDije = DU.lis === DU.n + 1;
  return {
    t: ch
      ? ch === yo()
        ? '¡Ganaste la serie!'
        : nombre(ch) + ' ganó la serie'
      : p == null
        ? 'Abandono'
        : r === 0
          ? 'Empate'
          : r > 0
            ? '¡Ganaste!'
            : n === 2
              ? 'Perdiste'
              : ORD[p] + ' de ' + n,
    p: !hay
      ? solo
        ? solo + ' ya no está en la sala.'
        : 'Ya no queda nadie más en la sala.'
      : pista.length
        ? lista(pista) + (pista.length > 1 ? ' siguen' : ' sigue') + ' en pista.'
        : piden.length
          ? lista(piden.map((q) => nombre(q.yo))) + (piden.length > 1 ? ' quieren' : ' quiere') + ' la revancha.'
          : detalle || ST.name + '.',
    f: [
      ...l.map((q, i) => [
        (n > 2 && (q.e === 'meta' || !pista.length) ? i + 1 + '.º  ' : '') + quien(q.y),
        q.e === 'meta'
          ? i && t0 != null
            ? fmt(q.t) + '  +' + (q.t - t0).toFixed(2)
            : fmt(q.t)
          : q.e === 'fuera'
            ? 'Fuera a los ' + km(q.s)
            : q.e === 'pista'
              ? 'En pista'
              : 'Se fue',
      ]),
      ...(DU.mar.k
        ? [
            [
              porPuntos()
                ? 'Puntos (' + DU.mar.k + ' de ' + s.slice(1) + ')'
                : s !== '0'
                  ? 'Ganadas, a ' + s
                  : 'Ganadas',
              T.map(([y, g, x]) => quien(y) + ' ' + (porPuntos() ? x : g)).join(' · '),
            ],
          ]
        : []),
    ],
    q:
      pr != null
        ? 'Siguiente: ' + STC[pr].name
        : yaDije
          ? 'Esperando a ' +
            (presentes().length - piden.length === 1
              ? nombre(presentes().find((q) => q.lis !== DU.n + 1).yo)
              : 'los demás') +
            '…'
          : piden.length
            ? 'Aceptar la revancha'
            : ch
              ? 'Otra serie'
              : 'Revancha',
    ver: pista.length > 0 && l.some((q) => q.e === 'pista' && de(q.y)),
  };
};
const botones = (d) => {
  $('again').disabled = !hayOtro();
  $('verc').hidden = !d.ver;
};
export const pintaFin = () => {
  const d = datos();
  $('et').textContent = d.t;
  $('ep').textContent = d.p;
  filas(d.f);
  $('again').firstElementChild.textContent = d.q;
  botones(d);
};
export const cierreAmigo = (det = '') => {
  detalle = det;
  const d = datos();
  cuadro(d.t, d.p, d.f, d.q, false);
  if (EST.rec.length < 4) $('replay').hidden = true;
  botones(d);
};
