import * as T from 'three';
import { floor } from '../nucleo/mate.js';
import { comun } from '../render/recursos.js';
import { BM } from './pintura.js';

/* ═════════ CARRO DE LEJOS ═════════
   Un rival completo son unos catorce mil triángulos; a treinta metros mide media pulgada. De ahí en adelante se dibuja
   una versión hecha del mismo carro, tal como esté de abollado: los vértices que caen en la misma celda y miran para el
   mismo lado se funden en uno. Lleva su pintura y sus calcomanías; el interior se quita y los vidrios quedan oscuros. */
const CELDA = 0.11;
export const LISO = comun(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
const VIDRIO = [0.018, 0.024, 0.028];

/* de qué lado mira, en seis caras */
const lado = (x, y, z) => {
  const a = Math.abs(x),
    b = Math.abs(y),
    c = Math.abs(z);
  return a > b && a > c ? (x > 0 ? 0 : 1) : b > c ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
};
const fundirVertices = (mallas, conUv, celda) => {
  const P = [],
    N = [],
    C = [],
    U = [],
    K = [],
    I = [],
    celdas = new Map();
  mallas.forEach(({ o, tinte }, k) => {
    const g = o.geometry,
      p = g.attributes.position.array,
      n = g.attributes.normal.array,
      c = g.attributes.color && g.attributes.color.array,
      u = conUv && g.attributes.uv.array,
      ix = g.index.array,
      a = new Int32Array(p.length / 3);
    for (let i = 0, q = 0; q < p.length; i++, q += 3) {
      const clave =
        ((((floor(p[q] / celda) + 64) * 128 + floor(p[q + 1] / celda) + 64) * 128 + floor(p[q + 2] / celda) + 64) * 6 +
          lado(n[q], n[q + 1], n[q + 2])) *
          (conUv ? 64 : 4) +
        // piezas que en el lienzo quedan lejos no se mezclan: la calcomanía se estiraría
        (conUv ? (floor(u[i * 2] * 8) & 7) * 8 + (floor(u[i * 2 + 1] * 8) & 7) : k & 3);
      let v = celdas.get(clave);
      if (v === undefined) {
        celdas.set(clave, (v = K.length));
        K.push(0);
        P.push(0, 0, 0);
        N.push(0, 0, 0);
        C.push(0, 0, 0);
        if (conUv) U.push(0, 0);
      }
      a[i] = v;
      K[v]++;
      for (let e = 0; e < 3; e++) {
        P[v * 3 + e] += p[q + e];
        N[v * 3 + e] += n[q + e];
        C[v * 3 + e] += tinte.length ? tinte[e] : (c ? c[q + e] : 1) * tinte[['r', 'g', 'b'][e]];
      }
      if (conUv) {
        U[v * 2] += u[i * 2];
        U[v * 2 + 1] += u[i * 2 + 1];
      }
    }
    for (let i = 0; i < ix.length; i += 3) {
      const x = a[ix[i]],
        y = a[ix[i + 1]],
        z = a[ix[i + 2]];
      if (x !== y && y !== z && x !== z) I.push(x, y, z);
    }
  });
  K.forEach((n, v) => {
    const L = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1;
    for (let e = 0; e < 3; e++) {
      P[v * 3 + e] /= n;
      C[v * 3 + e] /= n;
      N[v * 3 + e] /= L;
    }
    if (conUv) {
      U[v * 2] /= n;
      U[v * 2 + 1] /= n;
    }
  });
  // muchos triángulos caen encima de otros: se quedan una sola vez
  const vistos = new Set(),
    J = [];
  for (let i = 0; i < I.length; i += 3) {
    const [x, y, z] = [I[i], I[i + 1], I[i + 2]].sort((a, b) => a - b),
      k = (x * 65536 + y) * 65536 + z;
    if (vistos.has(k)) continue;
    vistos.add(k);
    J.push(I[i], I[i + 1], I[i + 2]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  if (conUv) g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setIndex(new T.BufferAttribute(new Uint16Array(J), 1));
  g.computeBoundingSphere();
  return g;
};
/* `mallas`: las del carro ya junto. Devuelve la chapa pintada, el resto en un solo color por vértice y los frenos */
export const rebajar = (m, mallas) => {
  const chapa = [],
    resto = [],
    frenos = [];
  for (const o of mallas) {
    const t = o.material;
    if (m.stop.length && t === m.stop[0].material) frenos.push({ o, tinte: new T.Color(1, 1, 1) });
    else if (m.pin && (t === m.pin.g || t === m.pin.gf)) chapa.push({ o, tinte: t.color });
    else if (t === BM.i || t === BM.dentro || (m.pin && t === m.pin.d)) continue;
    else resto.push({ o, tinte: t.transparent ? VIDRIO : t.map ? new T.Color(0.05, 0.05, 0.05) : t.color });
  }
  const l = [];
  const poner = (q, mat, uv, celda) => {
    if (!q.length) return;
    const o = new T.Mesh(fundirVertices(q, uv, celda), mat);
    o.castShadow = mat !== q[0].o.material || q[0].o.castShadow;
    o.receiveShadow = false;
    o.userData.lejos = true;
    l.push(o);
  };
  if (chapa.length) poner(chapa, m.pin.lejos, true, CELDA);
  poner(resto, LISO, false, CELDA);
  poner(frenos, frenos.length ? frenos[0].o.material : null, false, 0.05);
  return l;
};
