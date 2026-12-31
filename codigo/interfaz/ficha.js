import * as T from 'three';
import { PISOS } from '../datos/pisos.js';
import { TEMAS } from '../datos/temas.js';
import { EST } from '../nucleo/estado.js';
import { RETOS, estrellasDe } from '../juego/estrellas.js';
import { sv } from '../nucleo/guardado.js';
import { $, coma, fmt, max, min } from '../nucleo/mate.js';
import { ST, START } from '../pistas/pista.js';
import { trazar } from '../pistas/trazador.js';

/* «Tierra, grava y barro», en el orden en que aparecen */
const pisosDe = (st) => {
  const l = [...new Set(st.pisos.map(([, p]) => PISOS[p].n.split(' ')[0]))],
    t = l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0];
  return t[0].toUpperCase() + t.slice(1);
};
export const ficha = () => {
  const q = sv.t[ST.id];
  $('inn').textContent = ST.name;
  $('inp').textContent =
    (EST.STAGES[sv.stage].km ? coma(EST.STAGES[sv.stage].km) + ' km. ' : '') +
    pisosDe(ST) +
    (TEMAS[ST.tema].night ? '. De noche.' : '.');
  $('via').textContent = ST.via
    ? ST.hoy
      ? 'Trazado real: ' + ST.via + (ST.real < 0 ? ', en sentido contrario.' : '.')
      : 'Trazado real: ' + ST.via + '.'
    : '';
  // de los tres retos del tramo se enseña uno: el siguiente que falta
  const st = EST.STAGES[sv.stage],
    b = st.hoy ? 7 : estrellasDe(st.id),
    k = [0, 1, 2].find((i) => !(b & (1 << i)));
  $('rts').hidden = k == null;
  $('rts').textContent = k == null ? '' : '☆ ' + RETOS[k];
  $('rec').textContent = q
    ? `Tu récord: ${fmt(q.t)}. ${medalla(q.t)}`
    : `Oro: ${fmt(EST.oro, 2)}. Sin tiempo tuyo todavía.`;
};
export const medalla = (x) =>
  x <= EST.oro
    ? 'Medalla de oro.'
    : x <= EST.oro * 1.1
      ? 'Plata. El oro está en ' + fmt(EST.oro, 2) + '.'
      : x <= EST.oro * 1.28
        ? 'Bronce. La plata está en ' + fmt(EST.oro * 1.1, 2) + '.'
        : 'El bronce está en ' + fmt(EST.oro * 1.28, 2) + '.';
/* dibujo de cada tramo y lo que se corre en él Se guarda: no cambia en toda la visita */
const HECHOS = new Map();
export const mapa = (st) => {
  if (!HECHOS.has(st.id)) HECHOS.set(st.id, [dibuja(st), st.km]);
  const [d, km] = HECHOS.get(st.id);
  st.km = km;
  return d;
};
const dibuja = (st) => {
  const q = trazar(st.seed, st.tema, st.real),
    th = TEMAS[st.tema],
    x0 = min(...q.X),
    x1 = max(...q.X),
    z0 = min(...q.Z),
    z1 = max(...q.Z),
    gira = x1 - x0 < z1 - z0,
    A = gira ? z1 - z0 : x1 - x0,
    B = gira ? x1 - x0 : z1 - z0,
    k = min(118 / A, 56 / B),
    px = (i) =>
      gira
        ? [73 + (q.Z[i] - (z0 + z1) / 2) * k, 42 + (q.X[i] - (x0 + x1) / 2) * k]
        : [73 - (q.X[i] - (x0 + x1) / 2) * k, 42 - (q.Z[i] - (z0 + z1) / 2) * k],
    P = [];
  st.km = (q.N - 86 - START) / 1000;
  for (let i = 0; i < q.N; i += 8)
    P.push(
      px(i)
        .map((v) => v.toFixed(1))
        .join(' '),
    );
  const h = (v) => '#' + new T.Color(v).getHexString(),
    a = px(START),
    e = px(q.N - 86);
  return `<svg viewBox="0 0 146 84" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="-90" y="-40" width="326" height="164" fill="${h(th.sky[1])}"/><path d="M-90 30L-40 18L0 38L26 22L52 34L84 16L116 32L146 20L190 36L236 22V130H-90Z" fill="${h(th.hill)}"/><path d="M-90 52Q50 36 236 50V130H-90Z" fill="${h(th.g[2])}"/><path d="M${P.join('L')}" fill="none" stroke="#06120f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/><path d="M${P.join('L')}" fill="none" stroke="#fff3da" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${a[0]}" cy="${a[1]}" r="4.5" fill="#fff3da" stroke="#06120f" stroke-width="1.5"/><circle cx="${e[0]}" cy="${e[1]}" r="4.5" fill="#ff7d1f" stroke="#06120f" stroke-width="1.5"/></svg>`;
};
