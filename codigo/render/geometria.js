import * as T from 'three';
import { hsh } from '../nucleo/mate.js';
import { BAJO } from './equipo.js';
import { col } from './escena.js';

export const tex = (w, h, draw, rep) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = BAJO ? 2 : 8;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
/* el material del paisaje. En equipos de bajos recursos la luz se calcula por vértice, que cuesta mucho menos */
export const std = (o) => {
  if (!BAJO)
    return new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, ...o });
  const { roughness, metalness, envMap, envMapIntensity, flatShading, ...q } = o;
  return new T.MeshLambertMaterial({ vertexColors: true, ...q });
};
/* une piezas {g,c,f} en una sola malla con color por vértice; f(y) aclara u oscurece según la altura */
export const merge = (ps) => {
  const p = [],
    n = [],
    k = [];
  for (const q of ps) {
    const g = q.g.index ? q.g.toNonIndexed() : q.g,
      P = g.attributes.position,
      M = g.attributes.normal,
      V = q.v && g.attributes.color, // `v`: ya trae su color en cada vértice
      C = V ? null : q.c.isColor ? q.c : col(q.c);
    for (let i = 0; i < P.count; i++) {
      p.push(P.getX(i), P.getY(i), P.getZ(i));
      n.push(M.getX(i), M.getY(i), M.getZ(i));
      if (V) {
        k.push(V.getX(i), V.getY(i), V.getZ(i));
        continue;
      }
      const f = q.f ? q.f(P.getY(i)) : 1;
      k.push(C.r * f, C.g * f, C.b * f);
    }
  }
  const b = new T.BufferGeometry();
  b.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  b.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  b.setAttribute('color', new T.Float32BufferAttribute(k, 3));
  return b;
};
export const jig = (g, a, s = 0) => {
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      q = (m) => hsh(Math.round(x * 50) + m * 31 + s * 101, Math.round(y * 50) * 7 + Math.round(z * 50) * 13 + m) - 0.5;
    P.setXYZ(i, x + q(1) * a, y + q(2) * a, z + q(3) * a);
  }
  g.computeVertexNormals();
  return g;
};
export const cyl = (a, b, r1, r2 = r1, seg = 7) => {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    g = new T.CylinderGeometry(r2, r1, A.distanceTo(B), seg);
  g.applyMatrix4(
    new T.Matrix4().compose(
      A.clone().add(B).multiplyScalar(0.5),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()),
      new T.Vector3(1, 1, 1),
    ),
  );
  return g;
};
export const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  new T.BoxGeometry(w, h, d).applyMatrix4(
    new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z),
  );
export const blob = (r, sy, x, y, z, s, d = 1) =>
  jig(new T.IcosahedronGeometry(1, d), 0.34, s).applyMatrix4(
    new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(0, s * 1.7, 0)),
      new T.Vector3(r, r * sy, r),
    ),
  );
export const bola = (r, x, y, z, sx = 1, sy = 1, sz = 1, q = 12) =>
  new T.SphereGeometry(r, q, (q * 0.7) | 0).scale(sx, sy, sz).translate(x, y, z);
export const miembro = (P, k, c, a, b, ra, rb) => {
  P.push(
    { k, c, g: cyl(a, b, ra, rb, 8) },
    { k, c, g: bola(ra, ...a, 1, 1, 1, 8) },
    { k, c, g: bola(rb, ...b, 1, 1, 1, 8) },
  );
};
/* pega geometrías ya colocadas en su sitio que comparten material (con uv, sin color) */
export const pegar = (l) => {
  const g = new T.BufferGeometry();
  l = l.map((q) => (q.index ? q.toNonIndexed() : q));
  for (const [k, t] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute([].concat(...l.map((q) => [...q.attributes[k].array])), t));
  return g;
};
