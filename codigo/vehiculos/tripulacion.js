import * as T from 'three';
import { LENTES } from '../datos/pilotos.js';
import { PI, abs, clamp, cos, floor, lerp, max, min, sin, sqrt, ss } from '../nucleo/mate.js';
import { BAJO } from '../render/equipo.js';
import { col } from '../render/escena.js';
import { bola as bolaE, cyl } from '../render/geometria.js';
import { aperos, concha3 } from './enduro.js';
import { bulto as bultoE } from './malla.js';
import { PLANO } from './traje.js';

/* ═════════ LA TRIPULACIÓN ═════════
   Cuerpos hechos de secciones que se van uniendo (como un torno, pero ovaladas), para que no haya esquinas. Sirven para
   los que van sentados en todos los carros y para el piloto de pie que celebra y se ve en el garaje. */
/* cuánto se redondea: 0 los demás carros, que se ven a través de un vidrio y de lejos; 1 tu cabina; 2 el que está de pie */
let det = 2;
const nv = (n, m = 4) => max(m, Math.round(n * [0.45, 0.62, 1][det])),
  bola = (a, b, c, d, e, f, g, n) => bolaE(a, b, c, d, e, f, g, nv(n, 5)),
  bulto = (a, b, c, d, e, f, g, n) => bultoE(a, b, c, d, e, f, g, nv(n));
const aro = (a, b, c, d) => new T.TorusGeometry(a, b, nv(c, 3), nv(d, 8));
export const redondez = (n) => (det = n);
const suave = (p, ix, extra) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  for (const k in extra || {}) g.setAttribute(k, new T.Float32BufferAttribute(extra[k], 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};
/* secciones [y, radio a lo ancho, radio al fondo, x, z] de abajo a arriba */
export const torno = (S, seg = 14, fino = 3) => {
  seg = nv(seg, 6);
  fino = [1, 2, fino][det];
  const p = [],
    ix = [];
  // entre sección y sección se redondea, así con pocas basta
  const L = [];
  for (let i = 0; i < S.length - 1; i++) {
    const [a, b, c, d] = [S[max(0, i - 1)], S[i], S[i + 1], S[min(S.length - 1, i + 2)]];
    for (let k = 0; k < fino; k++) {
      const t = k / fino;
      L.push(
        b.map((_, n) => {
          const v = [a, b, c, d].map((q) => q[n] || 0);
          return (
            0.5 *
            (2 * v[1] +
              (v[2] - v[0]) * t +
              (2 * v[0] - 5 * v[1] + 4 * v[2] - v[3]) * t * t +
              (3 * v[1] - v[0] - 3 * v[2] + v[3]) * t * t * t)
          );
        }),
      );
    }
  }
  L.push(S[S.length - 1].map((v) => v));
  L.forEach(([y, rx, rz, x = 0, z = 0], j) => {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * 2 * PI;
      p.push(x + sin(a) * max(0.001, rx), y, z + cos(a) * max(0.001, rz));
      if (j) {
        const q = j * seg + i,
          r = j * seg + ((i + 1) % seg);
        ix.push(q - seg, r - seg, q, q, r - seg, r);
      }
    }
  });
  // tapas
  for (const [j, e] of [
    [0, 0],
    [L.length - 1, 1],
  ]) {
    const c = p.length / 3;
    p.push(L[j][3] || 0, L[j][0], L[j][4] || 0);
    for (let i = 0; i < seg; i++) {
      const q = j * seg + i,
        r = j * seg + ((i + 1) % seg);
      e ? ix.push(c, q, r) : ix.push(c, r, q);
    }
  }
  return suave(p, ix);
};
/* miembro de `a` a `b`, más grueso en `m` que en las puntas */
const _q = new T.Quaternion(),
  ARR = new T.Vector3(0, 1, 0);
export const tramo = (a, b, r0, rm, r1, seg = 12, fino = 3) => {
  const A = new T.Vector3(...a),
    d = new T.Vector3(...b).sub(A),
    l = d.length() || 0.01;
  return torno(
    [
      [-r0 * 0.5, r0 * 0.62, r0 * 0.62],
      [0, r0, r0],
      [l * 0.4, rm, rm],
      [l, r1, r1],
      [l + r1 * 0.5, r1 * 0.62, r1 * 0.62],
    ],
    seg,
    fino,
  ).applyMatrix4(new T.Matrix4().compose(A, _q.setFromUnitVectors(ARR, d.divideScalar(l)), new T.Vector3(1, 1, 1)));
};
/* pinta cada vértice según dónde cae: `f(x, y, z)` devuelve el color */
const pintar = (g, f) => {
  const G = g.index ? g.toNonIndexed() : g,
    P = G.attributes.position,
    c = new Float32Array(P.count * 3);
  // de a caras enteras, para que los bordes salgan limpios
  for (let i = 0; i < P.count; i += 3) {
    const m = (k) => (P['get' + k](i) + P['get' + k](i + 1) + P['get' + k](i + 2)) / 3,
      C = f(m('X'), m('Y'), m('Z'));
    for (let j = 0; j < 3; j++) C.toArray(c, (i + j) * 3);
  }
  G.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return G;
};

/* dos telas: `f` es positiva donde va la segunda. Las caras que cruzan la costura se parten por ella, y queda recta */
const telas = (g, f, A, B) => {
  const G = g.index ? g.toNonIndexed() : g,
    P = G.attributes.position.array,
    N = G.attributes.normal.array,
    p = [],
    n = [],
    c = [],
    V = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2]],
    cara = (C, ...v) => {
      for (const q of v) {
        p.push(q[0], q[1], q[2]);
        n.push(q[3], q[4], q[5]);
        c.push(C.r, C.g, C.b);
      }
    };
  for (let i = 0; i < P.length / 3; i += 3) {
    const v = [V(i), V(i + 1), V(i + 2)],
      d = v.map((q) => f(q[0], q[1], q[2])),
      m = d.map((q) => q > 0),
      k = m[0] + m[1] + m[2];
    if (k === 0 || k === 3) {
      cara(k ? B : A, ...v);
      continue;
    }
    // el vértice que quedó solo a un lado
    const s = m.findIndex((q) => q === (k === 1)),
      [a, b, z] = [0, 1, 2].map((q) => (s + q) % 3),
      corta = (x, y) => v[x].map((q, j) => lerp(q, v[y][j], d[x] / (d[x] - d[y]))),
      ab = corta(a, b),
      az = corta(a, z),
      [C, D] = k === 1 ? [B, A] : [A, B];
    cara(C, v[a], ab, az);
    cara(D, ab, v[b], v[z]);
    cara(D, ab, v[z], az);
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  o.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  o.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return o;
};

/* ── el casco ── coordenadas con la cabeza en el centro y la cara hacia +z. `a` es el rumbo desde el frente y `e` la altura */
const BL = 0xf4efe2;
/* qué color lleva el diseño en un punto: 0 el casco, 1 el segundo, 2 blanco, o un color fijo */
const dibujo = (d, a, e) => {
  const x = sin(a) * cos(e),
    y = sin(e),
    z = cos(a) * cos(e),
    A = abs(a);
  switch (d) {
    case 1: // franja de adelante hacia atrás, con filetes
      return abs(x) < 0.2 ? 1 : abs(x) < 0.27 ? 2 : y < -0.55 ? 1 : 0;
    case 2: {
      // rayo que sale del visor hacia la nuca
      const q = y + 0.15 - (A - 1.1) * 0.42 - (A > 1.9 ? 0.34 : 0);
      return A > 0.95 && abs(q) < 0.2 ? 1 : A > 0.95 && abs(q) < 0.28 ? 2 : 0;
    }
    case 3: // cuadros de meta
      return y > 0.5 ? 1 : y > -0.25 && A > 1.25 ? ((floor(a * 4.2 + 40) + floor(y * 6 + 40)) % 2 ? 1 : 2) : 0;
    case 4: // la bandera
      return abs(x) < 0.15 || abs(y - 0.12) < 0.13 ? 2 : x > 0 === y > 0.12 ? 0xb3202c : 0x17346e;
    case 5: // sol en la coronilla
      return y > 0.86 ? 1 : y > 0.2 && floor((a + PI) * 2.55) % 2 ? 1 : 0;
    case 6: {
      // llamas que empiezan en la quijada
      const f = -0.3 + 0.34 * abs(sin(a * 3.2 + 0.4)) + A * 0.13;
      return y < f ? 1 : y < f + 0.1 ? 2 : 0;
    }
    case 7:
      return x > 0.03 ? 1 : x > -0.03 ? 2 : 0;
    case 8: {
      // enduro: panel negro que nace en la quijada, tajos blancos hacia atrás y la nuca del segundo color
      const u = A * 0.62 - y * 1.1,
        v = ((u % 0.62) + 0.62) % 0.62;
      if (y < -0.34 - 0.12 * A && A < 1.5) return A < 0.28 ? 1 : 0x15181b;
      if (A > 2.35) return y > 0.1 ? 1 : 0x15181b;
      if (A > 0.95 && y > -0.5 && y < 0.62) return v < 0.13 ? 1 : v < 0.19 ? 0x15181b : u > 1.35 && v < 0.34 ? 1 : 0;
      return abs(x) < 0.06 && y > 0.5 ? 0x15181b : abs(x) < 0.16 && y > 0.5 ? 1 : 0;
    }
    case 9: {
      // pistas a escuadra
      const P = 9,
        i = floor((A * P) / 1.57),
        j = floor((y + 1) * 11),
        h = Math.abs(Math.sin(i * 12.99 + j * 4.1) * 43758.5) % 1,
        fa = ((A * P) / 1.57) % 1,
        fy = ((y + 1) * 11) % 1;
      if (y > 0.72) return 1;
      return h < 0.33 ? (fy < 0.5 ? 0x15181b : 0) : h < 0.6 ? (fa < 0.34 ? 0x15181b : 0) : h < 0.76 ? 1 : 0;
    }
    default:
      return abs(y + 0.42) < 0.05 ? 1 : 0;
  }
};
const colorCasco = (q) => {
  const C = [col(q.k1), col(q.k2), col(BL)];
  return (a, e) => {
    const r = dibujo(q.cd, a, e);
    return C[r] || (C[r] = col(r));
  };
};
/* punto de la superficie */
const concha = (tipo, a, e, k = 1) => {
  const ab = tipo === 0 || tipo === 3, // con quijada
    men = ab ? ss(-0.05, -0.5, e) * max(0, cos(a)) ** 2.2 : 0;
  let x = sin(a) * cos(e) * 0.127,
    y = sin(e) * 0.138,
    z = cos(a) * cos(e) * (cos(a) < 0 ? 0.147 : 0.139);
  z += men * (tipo === 3 ? 0.05 : 0.026);
  // por abajo termina plano, un poco recogido en el cuello
  const fin = -0.118 - men * 0.012;
  if (y < fin) {
    const r = clamp((fin - y) / 0.03, 0, 1);
    x *= 1 - 0.34 * r;
    z *= 1 - 0.3 * r;
    y = fin;
  }
  return [x * k, y * k + (k - 1) * 0.01, z * k];
};
const esfera = (tipo, quita) => {
  const na = [14, 24, 36][det],
    ne = [9, 15, 24][det];
  const p = [],
    u = [],
    ix = [];
  for (let j = 0; j <= ne; j++)
    for (let i = 0; i <= na; i++) {
      const a = (i / na) * 2 * PI - PI,
        e = (j / ne) * PI - PI / 2;
      p.push(...concha(tipo, a, e));
      u.push(i / na, j / ne);
      if (i && j && !(quita && quita(a - PI / na, e - PI / 2 / ne))) {
        const q = j * (na + 1) + i,
          b = q - na - 1;
        ix.push(b - 1, b, q - 1, q - 1, b, q);
      }
    }
  const g = suave(p, ix, { uv: u });
  // la costura de atrás: las dos orillas comparten la normal
  const N = g.attributes.normal;
  for (let j = 0; j <= ne; j++) {
    const s = j * (na + 1),
      t = s + na,
      v = [0, 1, 2].map((k) => N.array[s * 3 + k] + N.array[t * 3 + k]),
      l = Math.hypot(...v) || 1;
    for (const w of [s, t]) N.setXYZ(w, v[0] / l, v[1] / l, v[2] / l);
  }
  return g;
};
/* parche redondeado sobre la concha: el visor, su empaque */
const parche = (tipo, aw, e0, eh, k, n = 14) => {
  n = nv(n);
  const p = [],
    ix = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * 2 - 1,
        t = (j / n) * 2 - 1,
        // cuadro → forma de visor: esquinas muy redondas
        r = 1 - 0.3 * s * s * t * t;
      p.push(...concha(tipo, s * aw * r, e0 + t * eh * (1 - 0.34 * s ** 4) * r, k));
      if (i && j) {
        const q = j * (n + 1) + i,
          b = q - n - 1;
        ix.push(b - 1, b, q - 1, q - 1, b, q);
      }
    }
  return suave(p, ix);
};
const cara = (q, mas) => {
  const P = [],
    p = (c, g) => P.push({ c, g }),
    pl = q.pl,
    os = new T.Color(pl).multiplyScalar(0.8).getHex(),
    pelo = 0x1a1210;
  p(
    pl,
    torno(
      [
        [-0.125, 0.03, 0.035, 0, 0.03],
        [-0.105, 0.056, 0.062, 0, 0.024],
        [-0.055, 0.082, 0.092, 0, 0.012],
        [0.01, 0.094, 0.104, 0, 0.006],
        [0.07, 0.088, 0.1, 0, 0],
        [0.11, 0.05, 0.06, 0, 0],
      ],
      16,
    ),
  );
  p(pl, bulto(0.012, 0.022, 0.016, 0, -0.012, 0.112, 0.9, 8)); // nariz
  if (det) p(os, bulto(0.0165, 0.008, 0.012, 0, -0.03, 0.112, 0.9, 8));
  for (const e of [-1, 1]) {
    p(0xf6f3ec, bola(0.0155, e * 0.037, 0.014, 0.0925, 1.15, 0.78, 0.7, 10));
    if (det) p(0x3a2416, bola(0.0078, e * 0.036, 0.014, 0.1025, 1, 1, 0.5, 8));
    p(0x08090a, bola(det ? 0.0042 : 0.007, e * 0.036, 0.014, det ? 0.1062 : 0.103, 1, 1, 0.5, 6));
    if (det) p(os, bola(0.0168, e * 0.037, 0.0205, 0.0922, 1.16, 0.5, 0.74, 10)); // párpado
    p(pelo, bulto(0.017, 0.0042, 0.006, e * 0.037, 0.0375, 0.1, 0.8, 8)); // ceja
  }
  if (det) p(0x8a3b34, bulto(0.019, 0.0052, 0.007, 0, -0.055, 0.1, 0.9, 8)); // boca
  if (q.ba) for (const e of [-1, 1]) p(pelo, bulto(0.015, 0.0062, 0.008, e * 0.013, -0.0415, 0.104, 0.8, 8));
  if (q.ba === 2)
    p(
      pelo,
      torno(
        [
          [-0.13, 0.03, 0.04, 0, 0.034],
          [-0.108, 0.06, 0.068, 0, 0.027],
          [-0.078, 0.076, 0.084, 0, 0.017],
          [-0.066, 0.078, 0.082, 0, 0.014],
        ],
        14,
      ),
    );
  return P.concat(mas || []);
};
const LIE = new Map();
/* el dibujo del casco en un lienzo, para los que se ven de cerca */
const lienzoCasco = (q) => {
  const k = [q.cd, q.k1, q.k2].join();
  let t = LIE.get(k);
  if (t) return t;
  const W = BAJO ? 256 : 1024,
    H = W / 2,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    I = g.createImageData(W, H),
    f = colorCasco(q),
    ya = new Map(), // son cinco o seis colores: se convierten una vez
    s = new T.Color();
  const D = new Uint32Array(I.data.buffer);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = f((x / W) * 2 * PI - PI, (1 - y / H) * PI - PI / 2),
        k = c.getHex();
      let v = ya.get(k);
      if (v === undefined) {
        s.copy(c).convertLinearToSRGB();
        v = (255 << 24) | (Math.round(s.b * 255) << 16) | (Math.round(s.g * 255) << 8) | Math.round(s.r * 255);
        ya.set(k, v);
      }
      D[y * W + x] = v;
    }
  g.putImageData(I, 0, 0);
  t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 4;
  t.wrapS = T.RepeatWrapping;
  LIE.set(k, t);
  if (LIE.size > 6) {
    const [a, b] = LIE.entries().next().value;
    b.dispose();
    LIE.delete(a);
  }
  return t;
};
/* piezas del casco puesto: `liso` es la concha (que de cerca lleva su lienzo) y `P` todo lo demás */
export const cascoPuesto = (q, fino) => {
  const P = [],
    p = (c, g) => P.push({ c, g }),
    t = q.ca,
    abre = t === 1 || t === 2, // se le ve la cara
    hueco = abre ? (a, e) => abs(a) < 1.16 && e < 0.34 : null,
    concha0 = esfera(t, hueco),
    neg = 0x15181b;
  if (t === 3 && fino && det) {
    // el de monte va esculpido
    const [A, lente] = aperos(q, det > 1 ? 12 : 8);
    return {
      concha: concha3(det > 1 ? 0.0064 : 0.0125),
      P: A,
      lente,
      lienzo: lienzoCasco(q),
      color: colorCasco(q),
      sombra: 1,
    };
  }
  // borde de goma por abajo
  p(
    neg,
    aro(1, 0.085, 6, 22)
      .rotateX(PI / 2)
      .scale(0.071, 0.16, 0.083)
      .translate(0, -0.116, t === 0 || t === 3 ? 0.008 : 0.002),
  );
  if (abre) {
    P.push(...cara(q));
    // orilla de la abertura
    const L = [];
    for (let i = 0; i <= 20; i++) {
      const u = (i / 20) * 2 - 1,
        v = clamp(abs(u) * 1.7 - 0.7, 0, 1);
      L.push(
        new T.Vector3(...concha(t, Math.sign(u) * min(1, abs(u) * 1.7) * 1.17, lerp(0.35, -0.95, v ** 1.2), 1.004)),
      );
    }
    p(neg, new T.TubeGeometry(new T.CatmullRomCurve3(L), nv(26), 0.0062, nv(6, 3)));
  }
  if (t === 0 || t === 3) {
    const vi = LENTES[q.vi];
    p(neg, parche(t, 1.3, 0.03, 0.37, 1.014, 22));
    if (q.vi === 3) {
      // visor transparente: la cara asoma
      p(q.pl, parche(t, 1.2, 0.03, 0.32, 1.02, 22));
      for (const e of [-1, 1]) {
        p(0xf6f3ec, bola(0.0165, e * 0.038, 0.02, 0.1335, 1.15, 0.78, 0.45, 10));
        p(0x2a1a10, bola(0.0082, e * 0.037, 0.02, 0.1405, 1, 1, 0.3, 8));
        p(new T.Color(q.pl).multiplyScalar(0.8).getHex(), bola(0.018, e * 0.038, 0.0275, 0.1332, 1.16, 0.5, 0.48, 10));
        p(0x1a1210, bulto(0.018, 0.0045, 0.004, e * 0.038, 0.044, 0.1405, 0.8, 8));
      }
    } else if (t === 0) p(vi, parche(t, 1.2, 0.03, 0.32, 1.024, 22));
    for (const e of [-1, 1]) p(0xb5bbc0, cyl([e * 0.122, 0.012, 0.03], [e * 0.1315, 0.012, 0.031], 0.014, 0.013, 12));
    // tomas de aire de la quijada y de la frente
    for (const e of t === 0 ? [-0.4, 0, 0.4] : [-0.25, 0.25])
      p(neg, parche(t, 0.11, -0.52, 0.05, 1.01, 6).applyMatrix4(new T.Matrix4().makeRotationY(e)));
  }
  if (t >= 2) {
    // gafas con su correa
    const z = t === 3 ? 0.137 : 0.112,
      y = 0.016;
    p(
      0x23272b,
      aro(1, 0.035, 6, 28)
        .rotateX(PI / 2)
        .scale(0.1265, 0.42, t === 3 ? 0.1455 : 0.126)
        .translate(0, 0.018, t === 3 ? -0.003 : -0.024),
    );
    p(t === 2 ? 0x6b4326 : neg, bulto(0.083, 0.041, 0.024, 0, y, z - 0.006, 0.55, 14));
    p(LENTES[q.vi === 3 ? 0 : q.vi], bulto(0.07, 0.029, 0.02, 0, y, z + 0.004, 0.55, 14));
  }
  if (t === 1) {
    // micrófono y pasamontañas blanco bajo la barbilla
    p(
      0xe8e3d4,
      torno(
        [
          [-0.145, 0.05, 0.055, 0, 0.012],
          [-0.12, 0.07, 0.078, 0, 0.018],
          [-0.088, 0.083, 0.094, 0, 0.014],
        ],
        14,
      ),
    );
    p(neg, cyl([0.118, -0.03, 0.045], [0.06, -0.062, 0.122], 0.0042, 0.0042, 6));
    p(neg, bola(0.0105, 0.05, -0.062, 0.126, 1.2, 1, 1, 8));
  }
  // visera: corta la de rally, larga la de monte
  if (t === 1 || t === 3) {
    const l = t === 3 ? 0.125 : 0.07,
      p0 = [],
      ix = [],
      N = 12;
    for (let j = 0; j <= 3; j++)
      for (let i = 0; i <= N; i++) {
        const s = (i / N) * 2 - 1,
          [x, y, z] = concha(t, s * 0.95, 0.44, 1.01),
          k = j / 3;
        p0.push(
          x * (1 - 0.1 * k),
          y + 0.012 * k * (1 - s * s) + (t === 3 ? 0.03 : 0.008) * k,
          z + l * k * (1 - 0.35 * s * s),
        );
        if (i && j) {
          const q0 = j * (N + 1) + i,
            b = q0 - N - 1;
          ix.push(b - 1, q0 - 1, b, q0 - 1, q0, b);
        }
      }
    p(q.k2, suave(p0, ix));
  }
  // alerón de la nuca
  if (t === 0) p(q.k2, parche(t, 0.5, 0.62, 0.1, 1.035, 8).applyMatrix4(new T.Matrix4().makeRotationY(PI)));
  return { concha: concha0, P, lienzo: fino ? lienzoCasco(q) : null, color: colorCasco(q) };
};
/* la concha con el color en los vértices, para los que van lejos */
export const conchaPintada = (K) =>
  pintar(K.concha, (x, y, z) =>
    K.color(Math.atan2(x, z), Math.asin(clamp(y / (sqrt(x * x + y * y + z * z) || 1), -1, 1))),
  );

/* ── el traje ── dónde va la segunda tela del torso (positivo); `x` positivo es la izquierda del piloto */
const corteTorso = (td, k) => (x, y, z, alto) => {
  if (td > 4) td = 1;
  const u = y / alto; // 0 la cadera, 1 los hombros
  switch (td) {
    case 0:
      return u - 0.78 - abs(x) * 0.25;
    case 1:
      return min(abs(x) - 0.112 * k, 0.9 - u);
    case 2:
      return min(0.13 - abs(u - 0.5 - x * 2.1), z + 0.02);
    case 3:
      return x;
    default:
      return -1;
  }
};
const ANCHO = [0.9, 1, 1.13];
/* torso desde la cadera (y = 0) hasta el cuello; `alto` a los hombros */
export const torso = (q, alto = 0.46, seg = 18, fino = 3, impreso = false) => {
  const k = ANCHO[q.cu],
    pz = q.cu === 2 ? 1.2 : 1,
    f = corteTorso(q.td, k);
  const g = torno(
    [
      [-0.1, 0.07, 0.07],
      [-0.06, 0.13 * k, 0.1 * k],
      [0.02, 0.152 * k, 0.112 * k],
      [alto * 0.28, 0.14 * k, 0.1 * k * pz, 0, 0.006 * pz],
      [alto * 0.55, 0.16 * k, 0.112 * k, 0, 0.01],
      [alto * 0.8, 0.186 * k, 0.116 * k, 0, 0.008],
      [alto * 0.97, 0.168 * k, 0.096 * k],
      [alto * 1.06, 0.096, 0.076],
      [alto * 1.13, 0.06, 0.062],
      [alto * 1.2, 0.058, 0.06],
    ],
    seg,
    fino,
  );
  if (impreso) return vestida(g, 0, (x, y, z) => ({ v: clamp((0.545 - (y / alto) * 0.42) / 0.66, 0, 1), f: z, o: x }));
  return telas(g, (x, y, z) => f(x, y, z, alto), col(q.t1), col(q.t2));
};
/* cinturón, cierre y parches del pecho, para pegar sobre el torso */
export const adornos = (q, alto = 0.46) => {
  const k = ANCHO[q.cu],
    P = [],
    p = (c, g) => P.push({ c, g });
  p(
    0x15181b,
    aro(1, 0.1, 6, 24)
      .rotateX(PI / 2)
      .scale(0.148 * k, 0.2, 0.108 * k * (q.cu === 2 ? 1.1 : 1))
      .translate(0, 0.045, 0.002),
  );
  p(0xb5bbc0, bulto(0.022, 0.014, 0.006, 0, 0.045, 0.12 * k * (q.cu === 2 ? 1.1 : 1), 0.4, 8));
  p(0xd9d4c6, bulto(0.0045, alto * 0.4, 0.004, 0, alto * 0.55, 0.122 * k, 0.5, 8)); // cierre
  p(0xf4efe2, bulto(0.034, 0.013, 0.005, 0.08, alto * 0.78, 0.116 * k, 0.35, 8));
  p(0xff7d1f, bulto(0.026, 0.011, 0.005, -0.08, alto * 0.78, 0.116 * k, 0.35, 8));
  // cuello y protector que une el casco a los hombros
  p(
    0x15181b,
    aro(0.068, 0.015, 8, 20)
      .rotateX(PI / 2)
      .translate(0, alto * 1.12, 0),
  );
  for (const e of [-1, 1]) p(0x202428, bulto(0.034, 0.016, 0.1, e * 0.086, alto * 1.035, 0.03, 0.6, 10));
  p(0x202428, bulto(0.1, 0.045, 0.026, 0, alto * 1.1, -0.082, 0.6, 12));
  return P;
};
/* manga o pierna entre dos puntos, con la franja del traje a un lado */
export const manga = (q, a, b, r0, rm, r1, lado, seg = 12, hombro = 0) => {
  const mx = (a[0] + b[0]) / 2,
    d = b.map((v, i) => v - a[i]),
    l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2,
    f = [
      // la tela de los hombros baja un poco por la manga
      (x, y, z) => (hombro ? 0.3 - ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2 : -1),
      (x) => (x - mx) * lado - rm * 0.5,
      () => -1,
      () => lado,
      () => -1,
    ][q.td > 4 ? 1 : q.td];
  return telas(tramo(a, b, r0, rm, r1, seg), f, col(q.t1), col(q.t2));
};

/* ── la mano ── cerrada sobre un aro que pasa de arriba abajo por el origen. `e` = 1 la izquierda.
   La palma empuja desde afuera, los dedos dan la vuelta por detrás y el pulgar por delante */
export const mano = (q, e) => {
  const P = [],
    p = (c, g) => P.push({ c, g }),
    gu = q.gu,
    os = new T.Color(gu).lerp(new T.Color(0xffffff), 0.14).getHex();
  p(gu, bulto(0.018, 0.04, 0.03, e * 0.026, -0.002, 0.0, 0.72, 12));
  p(os, bulto(0.006, 0.033, 0.022, e * 0.0425, 0.0, 0.0, 0.7, 10)); // dorso acolchado
  for (let i = 0; i < 4; i++) {
    const y = 0.029 - i * 0.0185,
      r = [0.0092, 0.0098, 0.0094, 0.0082][i];
    p(gu, tramo([e * 0.032, y, 0.016], [e * 0.008, y * 0.96, 0.0275], r * 1.05, r * 1.05, r, 8));
    p(gu, tramo([e * 0.008, y * 0.96, 0.0275], [-e * 0.016, y * 0.94, 0.014], r, r * 0.98, r * 0.86, 8));
    p(os, bola(r * 0.95, e * 0.034, y, 0.0185, 0.7, 0.9, 0.8, 7)); // nudillo
  }
  p(gu, tramo([e * 0.022, 0.026, -0.014], [e * 0.006, 0.04, -0.0225], 0.0115, 0.0115, 0.0104, 8));
  p(gu, tramo([e * 0.006, 0.04, -0.0225], [-e * 0.014, 0.046, -0.0165], 0.0102, 0.0102, 0.0085, 8));
  return P;
};
/* bota, con el talón en el origen y la punta hacia +z */
export const bota = (q) => {
  const P = [{ c: 0x0d0e0f, g: bulto(0.043, 0.012, 0.118, 0, -0.036, 0.052, 0.6, 12) }];
  P.push({ c: q.gu, g: bulto(0.041, 0.034, 0.1, 0, -0.012, 0.045, 0.78, 12) });
  P.push({
    c: q.gu,
    g: torno(
      [
        [-0.03, 0.038, 0.044],
        [0.02, 0.046, 0.05],
        [0.11, 0.06, 0.063],
        [0.15, 0.065, 0.067],
      ],
      14,
    ),
  });
  P.push({ c: q.t2, g: bulto(0.042, 0.006, 0.03, 0, 0.012, 0.07, 0.6, 8) });
  if (det > 1) {
    // caña alta con canillera, tres hebillas y puntera
    P.push({
      c: 0x1a1d20,
      g: torno(
        [
          [0.1, 0.061, 0.065],
          [0.2, 0.066, 0.07],
          [0.29, 0.07, 0.074],
          [0.32, 0.07, 0.075],
        ],
        18,
      ),
    });
    P.push({ c: 0xe9e6df, g: bulto(0.034, 0.105, 0.016, 0, 0.2, 0.062, 0.5, 14) });
    P.push({ c: q.t2, g: bulto(0.022, 0.05, 0.006, 0, 0.235, 0.0765, 0.5, 10) });
    P.push({ c: 0xe9e6df, g: bulto(0.039, 0.016, 0.03, 0, -0.012, 0.122, 0.8, 12) });
    for (const e of [-1, 1])
      for (const y of [0.06, 0.15, 0.25]) {
        P.push({ c: 0x2c3237, g: bulto(0.006, 0.011, 0.045, e * (0.058 + y * 0.045), y, 0.02, 0.5, 8) });
        P.push({ c: 0xc3c9cd, g: bulto(0.005, 0.0085, 0.012, e * (0.0645 + y * 0.045), y, 0.006, 0.4, 8) });
      }
  }
  return P;
};

/* viste una pieza del que va sentado con su parte del lienzo del traje. `en(x, y, z)` da la altura (0 a 1) y cuánto está
   hacia adelante y hacia afuera */
const vestida = (g, i, en) => {
  const G = g.index ? g.toNonIndexed() : g,
    P = G.attributes.position,
    [X, Y, W, H] = PLANO[i],
    uv = new Float32Array(P.count * 2);
  for (let k = 0; k < P.count; k += 3) {
    const v = [0, 1, 2].map((j) => en(P.getX(k + j), P.getY(k + j), P.getZ(k + j))),
      at = v[0].f + v[1].f + v[2].f < 0;
    v.forEach((m, j) => {
      let u;
      if (!i) u = (at ? 0.75 : 0.25) + Math.atan2(at ? -m.o : m.o, max(1e-4, at ? -m.f : m.f)) / (2 * PI);
      else u = 0.5 - ((i % 2 ? 1 : -1) * Math.atan2(at ? min(-1e-5, m.f) : max(1e-5, m.f), m.o)) / (2 * PI);
      uv[(k + j) * 2] = (X + 1 + clamp(u, 0, 1) * (W - 2)) / 1024;
      uv[(k + j) * 2 + 1] = 1 - (Y + 1 + clamp(m.v, 0, 1) * (H - 2)) / 1024;
    });
  }
  G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  G.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
  return G;
};
/* varias piezas vestidas en una sola malla */
const pegar = (L) => {
  const g = new T.BufferGeometry();
  for (const [k, n] of [
    ['position', 3],
    ['normal', 3],
    ['color', 3],
    ['uv', 2],
  ]) {
    const a = new Float32Array(L.reduce((t, o) => t + o.attributes[k].array.length, 0));
    let i = 0;
    for (const o of L) {
      a.set(o.attributes[k].array, i);
      i += o.attributes[k].array.length;
    }
    g.setAttribute(k, new T.BufferAttribute(a, n));
  }
  return g;
};
/* un miembro de `a` a `b`; `baja` si es la segunda mitad (antebrazo o pantorrilla) */
const miembro = (i, a, b, r0, rm, r1, seg, baja) => {
  const A = new T.Vector3(...a),
    d = new T.Vector3(...b).sub(A),
    l = d.length(),
    e = i % 2 ? 1 : -1,
    p = new T.Vector3();
  d.divideScalar(l);
  const F = new T.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(),
    O = new T.Vector3().crossVectors(F, d);
  if (O.x * e < 0) O.negate();
  return vestida(tramo(a, b, r0, rm, r1, seg), i, (x, y, z) => {
    p.set(x, y, z).sub(A);
    return { v: (baja + clamp(p.dot(d) / l, 0, 1)) / 2, f: p.dot(F), o: p.dot(O) };
  });
};

/* ── sentado ── en `x`, con las manos en los puntos dados (respecto a x). Devuelve piezas para `merge` y el casco aparte */
export const sentado = (q, x, manos, fino) => {
  // al copiloto casi no se le mira de cerca: solo el casco va redondo del todo
  const d0 = det;
  if (x < 0) det = 0;
  const z = -0.4,
    P = [],
    al = 0.37,
    M = new T.Matrix4().compose(
      new T.Vector3(x, 0.595, z + 0.045),
      new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.13),
      new T.Vector3(1, 1, 1),
    ),
    pon = (o) => P.push({ ...o, g: o.g.applyMatrix4(M) });
  const V = []; // lo que va con la tela impresa
  if (fino) V.push(torso(q, al, 15, 3, true).applyMatrix4(M));
  else pon({ v: 1, g: torso(q, al, 12) });
  for (const o of adornos(q, al).slice(-4)) pon(o);
  // cinturón de seis puntos, pegado al pecho
  const k = ANCHO[q.cu];
  for (const e of [-1, 1]) {
    pon({ c: 0xb3241c, g: bulto(0.022, al * 0.47, 0.006, e * 0.07, al * 0.56, 0.118 * k, 0.4, 8) });
    pon({ c: 0xb3241c, g: bulto(0.07, 0.02, 0.006, e * 0.07, 0.03, 0.113 * k, 0.5, 8) });
  }
  pon({ c: 0xc9ced2, g: bulto(0.026, 0.026, 0.01, 0, 0.04, 0.122 * k, 0.8, 10) });
  manos.forEach(([mx, my, mz], i) => {
    const e = i ? 1 : -1,
      h = [x + e * 0.172 * k, 0.935, z - 0.005],
      c = [x + e * 0.245, 0.765, z + 0.235],
      m = [x + mx, my, mz],
      u = [lerp(c[0], m[0], 0.9), lerp(c[1], m[1], 0.9), lerp(c[2], m[2], 0.9)];
    if (fino)
      V.push(
        miembro(i ? 1 : 2, h, c, 0.064 * k, 0.06 * k, 0.047, 12, 0),
        miembro(i ? 1 : 2, c, u, 0.047, 0.05, 0.036, 12, 1),
      );
    else
      P.push(
        { v: 1, g: manga(q, h, c, 0.064 * k, 0.06 * k, 0.047, e, 12, 1) },
        { v: 1, g: manga(q, c, u, 0.047, 0.05, 0.036, e) },
      );
    P.push({ c: q.gu, g: tramo(u, m, 0.047, 0.041, 0.034, 10) }, { c: q.gu, g: bola(0.04, ...m, 0.85, 1.05, 1, 10) });
  });
  // piernas: casi no se ven, van con lo justo
  det = 0;
  if (fino)
    for (const e of [-1, 1]) {
      const c = [x + e * 0.085, 0.6, z + 0.1],
        r = [x + e * 0.125, 0.7, z + 0.5],
        t = [x + e * 0.1, 0.53, z + 0.93];
      V.push(
        miembro(e > 0 ? 3 : 4, c, r, 0.085, 0.084, 0.062, 12, 0),
        miembro(e > 0 ? 3 : 4, r, t, 0.062, 0.062, 0.046, 12, 1),
      );
      for (const o of bota(q)) P.push({ ...o, g: o.g.rotateX(-0.75).translate(t[0], t[1] - 0.02, t[2] + 0.02) });
    }
  det = d0;
  const K = cascoPuesto(q, fino),
    C = new T.Vector3(x, 1.112, z + 0.018);
  if (K.lente) K.P.push({ v: 1, g: K.lente });
  for (const o of K.P) P.push({ ...o, g: o.g.translate(C.x, C.y, C.z) });
  if (!fino) P.push({ v: 1, g: conchaPintada(K).translate(C.x, C.y, C.z) });
  return {
    P,
    concha: fino ? K.concha.translate(C.x, C.y, C.z) : null,
    lienzo: K.lienzo,
    sombra: K.sombra,
    tela: V.length ? pegar(V) : null,
  };
};
/* el material de la concha con su dibujo; `con` le agrega lo que haga falta (la luz que rebota adentro) */
export const pinturaCasco = (t, con = (m) => m, sombra = 0) =>
  con(
    new T.MeshStandardMaterial({
      map: t,
      vertexColors: !!sombra,
      roughness: 0.28,
      metalness: 0.05,
      side: T.DoubleSide,
    }),
  );
