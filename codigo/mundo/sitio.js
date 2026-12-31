import * as T from 'three';
import { band } from './bandas.js';
import { abs, floor } from '../nucleo/mate.js';
import { ST, Y, at, enPueblo, hole, near, obstacles, place } from '../pistas/pista.js';
import { merge } from '../render/geometria.js';
import { M } from '../render/materiales.js';

/* poner cosas a la orilla del camino: dónde caben, qué choca y cómo se levantan */
export const enClaros = (n) => (ST.claro || [[0.05, 0.95]]).map(([a, b]) => [floor(a * n) + 14, floor(b * n) - 14]);

export const pone = (used, libre, s, d, q) => {
  const w = place(s, d),
    n = near(w.x, w.z);
  if (abs(abs(n.d) - abs(d)) > 3 || at(hole, n.s) > 0 || enPueblo(s, 10) || !libre(w.x, w.z, q)) return null;
  used.push({ x: w.x, z: w.z, r: q });
  return { x: w.x, z: w.z, y: Y(w.x, w.z), ry: w.h, s: n.s };
};
export const choca = (w, s, rr, alto, k = 'casa') => obstacles.push({ x: w.x, z: w.z, s, y: w.y, rr, alto, k });

export const monta = (P, x, z, ry, mx = 300) => {
  const m = new T.Mesh(merge(P), M.world);
  m.position.set(x, Y(x, z), z);
  m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  band(m, 0, 0, mx);
  return m;
};
