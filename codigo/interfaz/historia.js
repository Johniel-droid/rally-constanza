import { STC } from '../datos/tramos.js';
import { dibujaEstrellas } from '../juego/estrellas.js';
import { sv } from '../nucleo/guardado.js';
import { $, coma, fmt } from '../nucleo/mate.js';
import { show } from './paneles.js';
import { pestanas } from './pestanas.js';

/* ── historial ── lo que llevas corrido y tu mejor tiempo en cada tramo, con el clima que sea */
const mejor = (id) => {
  const l = ['', '-lluvia', '-noche', '-tormenta'].map((c) => sv.t[id + c]).filter(Boolean);
  return l.length ? fmt(Math.min(...l.map((q) => q.t)), 2) : '–';
};
const abre = pestanas('hit', 'historia');
$('his').onclick = () => {
  const h = sv.hi || {},
    n = (k) => h[k] || 0,
    s = n('seg');
  $('hid').replaceChildren(
    ...[
      ['Kilómetros', coma(n('m') / 1000)],
      [
        'Tiempo en pista',
        s < 3600 ? Math.floor(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + Math.floor((s % 3600) / 60) + ' min',
      ],
      ['Llegadas y abandonos', n('car') - n('abn') + ' y ' + n('abn')],
      ['Carreras ganadas', n('gan')],
      ['Rallies ganados', sv.copas || 0],
      ['Reparaciones', n('rep')],
      ['Salidas perfectas', n('sal')],
      ['Golpes en Carnaval', n('dad')],
    ].map(([t, v]) => {
      const d = document.createElement('div'),
        a = document.createElement('dt'),
        b = document.createElement('dd');
      a.textContent = t;
      b.textContent = v;
      d.append(a, b);
      return d;
    }),
  );
  $('hib').replaceChildren(
    ...STC.filter((t) => !t.hoy).map((t) => {
      const tr = document.createElement('tr');
      for (const x of [t.name, mejor(t.id), mejor(t.id + '-ancha'), dibujaEstrellas(t.id)]) {
        const d = document.createElement('td');
        d.textContent = x;
        tr.append(d);
      }
      return tr;
    }),
  );
  abre('total');
  show('historia');
};
