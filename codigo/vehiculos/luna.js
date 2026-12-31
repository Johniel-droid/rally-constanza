import * as T from 'three';
import { PI, abs } from '../nucleo/mate.js';
import { comun } from '../render/recursos.js';

/* el vidrio de los retrovisores. La imagen se la pone retrovisor.js */
export const REFLEJO = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false });
comun([REFLEJO]);
/* rectángulo (o rectángulo redondeado) de w × h que mira hacia el piloto. u0..u1 es el trozo de imagen que enseña */
export const luna = (w, h, u0, u1, v0 = 0, v1 = 1, redonda = 0) => {
  const g = redonda ? new T.CircleGeometry(1, 28) : new T.PlaneGeometry(1, 1),
    p = g.attributes.position,
    u = g.attributes.uv;
  if (redonda)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i);
      p.setXY(i, (Math.sign(x) * abs(x) ** redonda) / 2, (Math.sign(y) * abs(y) ** redonda) / 2);
      u.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
    }
  g.scale(w, h, 1).rotateY(PI);
  // visto desde el asiento, la izquierda del espejo enseña lo que está atrás a la izquierda
  for (let i = 0; i < u.count; i++) u.setXY(i, u1 + (u0 - u1) * u.getX(i), v0 + (v1 - v0) * u.getY(i));
  return new T.Mesh(g, REFLEJO);
};
