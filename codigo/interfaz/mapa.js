import * as T from 'three';
import { NOMB, RIV } from '../datos/reglas.js';
import { ropas } from '../juego/duelo.js';
import { amigo, de, nombre, rivales, vivo } from '../juego/mesa.js';
import { EST } from '../nucleo/estado.js';
import { $, abs, max, min } from '../nucleo/mate.js';
import { X, Z } from '../pistas/pista.js';

/* minimapa y tiempo que te separa del de adelante y el de atrás */
let mk = null;
let gapT = 0;
export const pintarMini = () => {
  const x0 = min(...X),
    x1 = max(...X),
    z0 = min(...Z),
    z1 = max(...Z),
    k = min(150 / (z1 - z0), 150 / (x1 - x0)),
    W2 = (x1 - x0) * k + 16,
    px = (i) => [(x1 - X[i]) * k + 8, 158 - (Z[i] - z0) * k];
  mk = (q) => [(x1 - q.x) * k + 8, 158 - (q.z - z0) * k];
  const P = [];
  for (let i = 0; i < EST.N; i += 8)
    P.push(
      px(i)
        .map((v) => v.toFixed(1))
        .join(' '),
    );
  const M2 = $('mini');
  M2.setAttribute('preserveAspectRatio', 'xMinYMax meet');
  M2.setAttribute(
    'viewBox',
    `0 ${(158 - (z1 - z0) * k - 8).toFixed(0)} ${W2.toFixed(0)} ${((z1 - z0) * k + 16).toFixed(0)}`,
  );
  const d = 'M' + P.join('L');
  M2.innerHTML =
    `<path d="${d}" fill="none" stroke="#06120f" stroke-opacity=".55" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff3da" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M${px(EST.FIN)[0] - 5} ${px(EST.FIN)[1]}h10" stroke="#ff7d1f" stroke-width="3.4"/>` +
    RIV.map(
      (q) => `<circle r="3.2" fill="#${new T.Color(q[0]).getHexString()}" stroke="#06120f" stroke-width=".9"/>`,
    ).join('') +
    '<circle r="3" fill="#fff" fill-opacity=".45"/><circle r="4.4" fill="#ff7d1f" stroke="#fff" stroke-width="1.6"/>';
};
/* los puntos llevan el color de quien corre: los siete de siempre o el amigo */
export const pintarRivales = () => {
  const c = $('mini').querySelectorAll('circle'),
    l = amigo() ? ropas(rivales()) : [];
  RIV.forEach((q, i) => c[i] && c[i].setAttribute('fill', '#' + new T.Color(l[i] ? l[i].c1 : q[0]).getHexString()));
};
export const mover = (G) => {
  const c = $('mini').querySelectorAll('circle');
  if (!mk || !c.length) return;
  const put = (e, q) => {
    if (!q) {
      e.style.display = 'none';
      return;
    }
    const p = mk(q);
    e.style.display = '';
    e.setAttribute('cx', p[0]);
    e.setAttribute('cy', p[1]);
  };
  RIV.forEach((_, i) => put(c[i], EST.riv[i]));
  put(c[RIV.length], G ? { x: G[0], z: G[2] } : null);
  put(c[RIV.length + 1], EST.b);
  if ((gapT -= 1 / 20) <= 0) {
    gapT = 0.25;
    let a = null,
      z = null;
    EST.riv.forEach((q, i) => {
      const d = q.s - EST.b.s;
      if (d > 0 && (!a || d < a.d)) a = { d, i };
      if (d <= 0 && (!z || d > z.d)) z = { d, i };
    });
    const f = (g, sg) =>
      g ? (amigo() ? nombre(EST.riv[g.i].de) : NOMB[g.i]) + '  ' + sg + (abs(g.d) / max(8, EST.b.v)).toFixed(1) : '';
    const on = (EST.mode === 'race' || amigo()) && EST.state === 'run' && EST.t > 3;
    $('ga').textContent = on ? f(a, '−') : '';
    $('gz').textContent = on ? f(z, '+') : '';
    const mudo = on && amigo() && EST.riv.find((q) => q.edad > 2.5 && !q.muerto && q.s < EST.FIN);
    if (mudo) $('gz').textContent = nombre(mudo.de) + (vivo(de(mudo.de)) ? ': sin señal' : ' se fue');
  }
};
