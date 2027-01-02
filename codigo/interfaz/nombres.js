import * as T from 'three';
import { habla } from '../audio/charla.js';
import { amigo, nombre } from '../juego/mesa.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, clamp } from '../nucleo/mate.js';
import { cam } from '../render/escena.js';

/* ── el nombre de cada amigo sobre su carro ── más tenue cuanto más lejos; pegado a ti no sale, que ahí estorba */
const v = new T.Vector3();
const LEJOS = 170;
const E = [0, 1, 2].map(() => {
  const s = document.createElement('span');
  s.hidden = true;
  $('noms').append(s);
  return s;
});
let hubo = false;
export const nombres = () => {
  // sin amigos no hay nada que hacer, y preguntar el tamaño de la pantalla cuesta
  if (!amigo() && !hubo) return;
  hubo = amigo();
  const si = sv.noms && amigo() && ['run', 'count', 'done'].includes(EST.state) && !EST.panel && $('cine').hidden,
    w = innerWidth,
    h = innerHeight;
  // el aviso del copiloto va primero: ahí no se escribe encima
  const nota = si && EST.state === 'run' && +$('note').style.opacity > 0.1 && $('note').getBoundingClientRect(),
    puestos = [];
  E.forEach((e, i) => {
    const q = si && EST.riv[i];
    let ve = false;
    if (q && !q.viejo && !(q.ido > 7) && q.de !== EST.mira) {
      const d = cam.position.distanceTo(q.P);
      v.copy(q.P);
      v.y += 1.35;
      v.project(cam);
      ve = d > 5 && d < LEJOS && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1;
      if (ve) {
        const x = ((v.x + 1) * w) / 2;
        let y = ((1 - v.y) * h) / 2;
        // dos nombres casi en el mismo sitio: uno sobre el otro
        for (const p of puestos) if (Math.abs(p[0] - x) < 70 && Math.abs(p[1] - y) < 20) y = p[1] - 21;
        ve = !(nota && x > nota.left - 30 && x < nota.right + 30 && y > nota.top - 2 && y - 22 < nota.bottom);
        puestos.push([x, y]);
        const t = nombre(q.de);
        if (e.textContent !== t) e.textContent = t;
        e.className = habla(q.de) ? 'habla' : '';
        e.style.opacity = clamp(1.45 - d / LEJOS, 0.45, 1).toFixed(2);
        e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.2 - d / 260, 0.8, 1).toFixed(2)})`;
      }
    }
    if (e.hidden === ve) e.hidden = !ve;
  });
};
