import * as T from 'three';
import { abs, max, min, sqrt } from '../nucleo/mate.js';

/* ═════════ MALLA CON REGIONES DE PINTURA ═════════
   Los vértices que coinciden se comparten, así la luz corre continua por toda la carrocería. Cada cara dice desde
   qué lado se pinta: izquierda, derecha, arriba, frente o cola (ver pintado.js). */
export const IZQ = 0,
  DER = 1,
  ARR = 2,
  FRE = 3,
  COL = 4,
  LISO = 5;
/* el atlas, en metros: cinco vistas del carro y una esquina blanca para las piezas de color liso */
export const AT = { L: 2.32, Y0: 0.1, Y1: 1.6, X: 1.06, ancho: 4.64, alto: 1.5 * 3 + 2.12 };
const FIL = [0, 1.5, 3, 5.12];
export const uvDe = (r, x, y, z) => {
  let a, b;
  if (r === IZQ) ((a = AT.L - z), (b = FIL[0] + AT.Y1 - y));
  else if (r === DER) ((a = z + AT.L), (b = FIL[1] + AT.Y1 - y));
  else if (r === ARR) ((a = z + AT.L), (b = FIL[2] + AT.X - x));
  else if (r === FRE) ((a = x + AT.X), (b = FIL[3] + AT.Y1 - y));
  else if (r === COL) ((a = 2.14 + AT.X - x), (b = FIL[3] + AT.Y1 - y));
  else ((a = 4.45), (b = FIL[3] + 0.7));
  return [a / AT.ancho, 1 - b / AT.alto];
};
/* curva suave que pasa por todos los puntos sin pasarse (cúbica monótona) */
export const curva = (P) => {
  P = P.slice().sort((a, b) => a[0] - b[0]);
  const n = P.length,
    d = [],
    m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++)
    m.push(
      i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]),
    );
  return (t) => {
    if (t <= P[0][0]) return P[0][1];
    if (t >= P[n - 1][0]) return P[n - 1][1];
    let i = 0;
    while (t > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0],
      u = (t - P[i][0]) / h,
      u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * P[i][1] +
      (u3 - 2 * u2 + u) * h * m[i] +
      (3 * u2 - 2 * u3) * P[i + 1][1] +
      (u3 - u2) * h * m[i + 1]
    );
  };
};
export const Malla = () => {
  const V = [],
    id = new Map(),
    F = []; // vértices y caras [a, b, c, región]
  const p = (x, y, z) => {
    const k =
      Math.round((x + 2) * 4000) * 2.8e8 + Math.round((y + 1) * 4000) * 16384 * 1.0 + Math.round((z + 3) * 2700);
    let i = id.get(k);
    if (i === undefined) {
      i = V.length / 3;
      V.push(x, y, z);
      id.set(k, i);
    }
    return i;
  };
  const t = (a, b, c, r) => {
    if (a !== b && b !== c && a !== c) F.push(a, b, c, r);
  };
  return {
    p,
    t,
    q: (a, b, c, d, r) => (t(a, b, c, r), t(a, c, d, r)),
    /* geometría lista: normales suaves que respetan las aristas (`filo`: coseno a partir del cual se quiebra) */
    geo(filo = 0.62, tono = null) {
      const n = F.length / 4,
        N = new Float32Array(n * 3),
        A = new Float32Array(n),
        de = Array.from({ length: V.length / 3 }, () => []);
      for (let f = 0; f < n; f++) {
        const [a, b, c] = [F[f * 4] * 3, F[f * 4 + 1] * 3, F[f * 4 + 2] * 3],
          ux = V[b] - V[a],
          uy = V[b + 1] - V[a + 1],
          uz = V[b + 2] - V[a + 2],
          vx = V[c] - V[a],
          vy = V[c + 1] - V[a + 1],
          vz = V[c + 2] - V[a + 2],
          x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx,
          l = sqrt(x * x + y * y + z * z) || 1e-9;
        N[f * 3] = x / l;
        N[f * 3 + 1] = y / l;
        N[f * 3 + 2] = z / l;
        A[f] = min(l, 0.02);
        for (let k = 0; k < 3; k++) de[F[f * 4 + k]].push(f);
      }
      const P = [],
        M = [],
        U = [],
        I = [],
        ya = new Map();
      for (let f = 0; f < n; f++) {
        const r = F[f * 4 + 3];
        for (let k = 0; k < 3; k++) {
          const v = F[f * 4 + k];
          let x = 0,
            y = 0,
            z = 0;
          for (const g of de[v])
            if (N[f * 3] * N[g * 3] + N[f * 3 + 1] * N[g * 3 + 1] + N[f * 3 + 2] * N[g * 3 + 2] > filo) {
              x += N[g * 3] * A[g];
              y += N[g * 3 + 1] * A[g];
              z += N[g * 3 + 2] * A[g];
            }
          const l = sqrt(x * x + y * y + z * z) || 1;
          x /= l;
          y /= l;
          z /= l;
          const c = v + '|' + r + '|' + Math.round(x * 24) + ',' + Math.round(y * 24) + ',' + Math.round(z * 24);
          let i = ya.get(c);
          if (i === undefined) {
            i = P.length / 3;
            ya.set(c, i);
            P.push(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]);
            M.push(x, y, z);
            U.push(...uvDe(r, V[v * 3], V[v * 3 + 1], V[v * 3 + 2]));
          }
          I.push(i);
        }
      }
      const g = new T.BufferGeometry(),
        C = new Float32Array(P.length).fill(1);
      if (tono) for (let i = 0; i < C.length; i += 3) tono.toArray(C, i);
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(M, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      g.setAttribute('color', new T.BufferAttribute(C, 3));
      g.setIndex(I);
      return g;
    },
  };
};
/* a una pieza hecha con merge() le da la esquina blanca del atlas: conserva su propio color */
export const lisa = (g) => {
  const n = g.attributes.position.count,
    [u, v] = uvDe(LISO),
    U = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) ((U[i * 2] = u), (U[i * 2 + 1] = v));
  g.setAttribute('uv', new T.BufferAttribute(U, 2));
  return g;
};
/* dos geometrías con las mismas columnas, en una sola */
export const unida = (a, b) => {
  const g = new T.BufferGeometry(),
    na = a.attributes.position.count,
    ix = (q, d) =>
      Array.from(
        { length: q.index ? q.index.count : q.attributes.position.count },
        (_, i) => (q.index ? q.index.getX(i) : i) + d,
      );
  for (const [k, n] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['color', 3],
  ]) {
    const A = a.attributes[k].array,
      B = b.attributes[k].array,
      C = new Float32Array(A.length + B.length);
    C.set(A);
    C.set(B, A.length);
    g.setAttribute(k, new T.BufferAttribute(C, n));
  }
  g.setIndex([...ix(a, 0), ...ix(b, na)]);
  return g;
};
/* ── piezas de formas suaves ── */
/* bloque redondeado: e chico = casi caja, e = 1 = elipsoide */
export const bulto = (rx, ry, rz, x, y, z, e = 0.45, q = 14) => {
  const g = new T.SphereGeometry(1, q, Math.round(q * 0.7)),
    P = g.attributes.position,
    f = (v) => Math.sign(v) * abs(v) ** e;
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i),
      b = P.getY(i),
      c = P.getZ(i),
      h = sqrt(a * a + c * c) || 1e-6,
      k = max(0, h) ** e;
    P.setXYZ(i, f(a / h) * k * rx + x, f(b) * ry + y, f(c / h) * k * rz + z);
  }
  g.computeVertexNormals();
  return g;
};
/* lámina con el contorno dado en (z, y), parada en x y con ese grosor */
export const placa = (pts, x, gr, bis = 0.006) => {
  const s = new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y))),
    g = new T.ExtrudeGeometry(s, {
      depth: gr - bis * 2,
      bevelSize: bis,
      bevelThickness: bis,
      bevelSegments: 1,
      steps: 1,
    });
  // (z, y, fondo) → (x = fondo, y, z)
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i),
      b = P.getY(i),
      c = P.getZ(i);
    P.setXYZ(i, x - gr / 2 + bis + c, b, a);
  }
  // el cambio de ejes da la vuelta a las caras
  const n = g.index ? g.toNonIndexed() : g,
    A = n.attributes.position.array;
  for (let i = 0; i < A.length; i += 9)
    for (let k = 0; k < 3; k++) [A[i + 3 + k], A[i + 6 + k]] = [A[i + 6 + k], A[i + 3 + k]];
  n.computeVertexNormals();
  return n;
};
/* ala de alerón: perfil de verdad, con curva a lo ancho */
export const ala = (w, cu, gr, x, y, z, inc = 0.12, { comba = 0, flecha = 0, ns = 10 } = {}) => {
  const S = [
      [0.5, 0],
      [0.42, 0.55],
      [0.15, 0.95],
      [-0.2, 0.7],
      [-0.5, 0.12],
      [-0.5, -0.05],
      [-0.2, -0.1],
      [0.2, -0.45],
      [0.42, -0.45],
    ],
    M = Malla(),
    R = [],
    s = Math.sin(inc),
    c = Math.cos(inc);
  for (let i = 0; i <= ns; i++) {
    const u = (i / ns) * 2 - 1;
    R.push(
      S.map(([a, b]) => {
        const zz = a * cu,
          yy = b * gr;
        return M.p(x + (u * w) / 2, y + yy * c - zz * s - comba * u * u, z + zz * c + yy * s - flecha * u * u);
      }),
    );
  }
  const n = S.length;
  for (let i = 0; i < ns; i++)
    for (let j = 0; j < n; j++) M.q(R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j], LISO);
  for (const [r, v] of [
    [R[0], 0],
    [R[ns], 1],
  ])
    for (let j = 1; j < n - 1; j++) v ? M.t(r[0], r[j], r[j + 1], LISO) : M.t(r[0], r[j + 1], r[j], LISO);
  return M.geo(0.5);
};
