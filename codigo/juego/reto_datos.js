import * as T from 'three';
import { STC, STM } from '../datos/tramos.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, ang, atan2, clamp, cos, floor, max, min, sin } from '../nucleo/mate.js';
import { START, at, ground, H, near, place } from '../pistas/pista.js';

/* ═════════ UNA VUELTA EN UN ENLACE ═════════
   El fantasma viaja dentro del propio enlace, sin servidor. No se guardan coordenadas del mundo sino las de la pista:
   metros recorridos, distancia al centro, hacia dónde apunta y altura. Son 4 bytes cada 0,4 s; una vuelta de tres
   minutos queda en unos 2.000 caracteres. */
const CADA = 4; // cuadros de la grabación (10 por segundo) entre muestra y muestra
export const b64 = (u) => {
  let s = '';
  for (const v of u) s += String.fromCharCode(v);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
export const de64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const pasar = async (u, F, m, tope) => {
  const r = new Blob([u]).stream().pipeThrough(new F(m)).getReader(),
    l = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.length;
    if (n > tope) throw new Error('demasiado grande');
    l.push(value);
  }
  const o = new Uint8Array(n);
  let i = 0;
  for (const v of l) {
    o.set(v, i);
    i += v.length;
  }
  return o;
};
const rumbo = new T.Vector3();
const q0 = new T.Quaternion();
/* de grabación a bytes: primero todos los avances, luego todas las distancias… así se comprime mejor */
export const aBytes = (rec) => {
  const M = [];
  let i = START;
  for (let k = 0; ; k += CADA) {
    const f = rec[min(k, rec.length - 1)],
      n = near(f[0], f[2], i, 60);
    i = n.i;
    rumbo.set(0, 0, 1).applyQuaternion(q0.set(f[3], f[4], f[5], f[6]));
    M.push([n.s, n.d, ang(atan2(rumbo.x, rumbo.z) - at(H, n.s)), f[1] - ground(f[0], f[2], n.i).y]);
    if (k >= rec.length - 1) break;
  }
  const n = M.length,
    u = new Uint8Array(n * 4),
    pon = (x) => clamp(Math.round(x), 0, 255);
  let s = START - 20;
  M.forEach(([a, d, g, h], k) => {
    // el error de redondeo no se acumula: cada paso sale de lo que el otro lado va a reconstruir
    const p = pon((a - s) / 0.1 + 30);
    s += (p - 30) * 0.1;
    u[k] = k ? p : pon(a - START + 20);
    if (!k) s = START - 20 + u[0];
    u[n + k] = pon(d / 0.09 + 128);
    u[2 * n + k] = pon((g / PI) * 127 + 128);
    u[3 * n + k] = pon(h / 0.03 + 10);
  });
  return u;
};
const X = new T.Vector3();
const Yv = new T.Vector3();
const Zv = new T.Vector3();
const mt = new T.Matrix4();
const qg = new T.Quaternion();
const EJ = new T.Vector3(0, 1, 0);
/* de bytes a una grabación igual a las que hace el juego, para dibujarla con el mismo código */
export const aGrabacion = (u) => {
  const n = floor(u.length / 4),
    S = [],
    o = [];
  let s = START - 20 + u[0];
  for (let k = 0; k < n; k++) {
    if (k) s += (u[k] - 30) * 0.1;
    S.push([s, (u[n + k] - 128) * 0.09, ((u[2 * n + k] - 128) / 127) * PI, (u[3 * n + k] - 10) * 0.03]);
  }
  let i = START,
    ax = 0,
    az = 0;
  for (let k = 0; k <= (n - 1) * CADA; k++) {
    const j = min(n - 2, floor(k / CADA)),
      f = k / CADA - j,
      A = S[max(0, j - 1)],
      B = S[j],
      C = S[j + 1],
      D = S[min(n - 1, j + 2)],
      // curva suave que pasa por las muestras
      v = [0, 1, 3].map((e) => {
        const m0 = (C[e] - A[e]) / 2,
          m1 = (D[e] - B[e]) / 2,
          c = C[e] - B[e];
        return B[e] + f * (m0 + f * (3 * c - 2 * m0 - m1 + f * (m0 + m1 - 2 * c)));
      }),
      g = B[2] + ang(C[2] - B[2]) * f,
      p = place(v[0], v[1]),
      h = p.h + g,
      t = ground(p.x, p.z, i);
    i = t.i;
    // se apoya en el suelo: la inclinación sale de la pendiente bajo las ruedas
    const e = 1.2,
      y = (dx, dz) => ground(p.x + dx, p.z + dz, i).y,
      sx = sin(h),
      cz = cos(h);
    Zv.set(sx * 2 * e, y(sx * e, cz * e) - y(-sx * e, -cz * e), cz * 2 * e).normalize();
    X.set(cz * 1.6, y(cz * 0.8, -sx * 0.8) - y(-cz * 0.8, sx * 0.8), -sx * 1.6).normalize();
    Yv.crossVectors(Zv, X).normalize();
    X.crossVectors(Yv, Zv);
    qg.setFromRotationMatrix(mt.makeBasis(X, Yv, Zv));
    if (v[2] > 1.1) qg.slerp(q0.setFromAxisAngle(EJ, h), 0.6); // en el aire no copia la ladera
    const vel = k ? Math.hypot(p.x - ax, p.z - az) * 10 : 0;
    ax = p.x;
    az = p.z;
    const giro = o.length ? o[o.length - 1][7] + vel * 0.1 * 3 : 0;
    o.push([p.x, t.y + v[2], p.z, qg.x, qg.y, qg.z, qg.w, giro, vel, 3, 0.6, 0, 5000, 0, 0, v[2] > 0.95 ? 1 : 0, 0]);
  }
  return o;
};
/* ficha: v versión del formato, k moto, id del tramo, d día (solo el tramo de hoy), t tiempo, n nombre */
export const cifrar = async (ficha, rec) => {
  const u = aBytes(rec),
    z = window.CompressionStream ? 1 : 0,
    c = z ? await pasar(u, CompressionStream, 'deflate-raw', 1e6) : u;
  return b64(new TextEncoder().encode(JSON.stringify({ ...ficha, z }))) + '.' + b64(c);
};
/* lo que llega en un enlace puede ser cualquier cosa: se revisa campo por campo. Devuelve null si no sirve */
const VIEJOS = [
  ['hoy', 'r4-constanza', 'r4-casabito', 'r4-bani', 'r4-jarabacoa', 'r4-valle'],
  ['hoy', 'mx2-rodeo', 'mx2-cantera', 'mx2-yaque', 'mx2-cerro', 'mx2-valle'],
];
export const descifrar = async (txt) => {
  try {
    if (txt.length > 20000) return null;
    const [a, b] = txt.split('.'),
      f = JSON.parse(new TextDecoder().decode(de64(a))),
      num = (x, i, j) => Number.isFinite(x) && x >= i && x <= j;
    if ((f.v !== 1 && f.v !== 2) || !num(f.t, 5, 3600)) return null;
    // los primeros enlaces llevaban el número del tramo en la lista de entonces
    const L = f.k ? STM : STC,
      id = f.v === 1 ? VIEJOS[f.k ? 1 : 0][f.tr] : f.id,
      tr = id === 'hoy' ? 0 : L.findIndex((t) => t.id === id);
    if (tr < 0 || typeof id !== 'string') return null;
    if (!tr && !(Number.isInteger(f.d) && num(f.d, 20240101, 21000101))) return null;
    let u = de64(b);
    if (f.z) u = await pasar(u, DecompressionStream, 'deflate-raw', 60000);
    if (u.length < 40 || u.length % 4) return null;
    const n = String(f.n || '')
      .replace(/[<>\u0000-\u001f]/g, '')
      .trim()
      .slice(0, 14);
    return { k: f.k ? 1 : 0, tr, d: f.d, t: +f.t, n: n || 'Tu amigo', u };
  } catch (e) {
    return null;
  }
};
export const vigente = () => (EST.reto && EST.mode === 'tt' && EST.reto.pista === EST.reto.id() ? EST.reto : null);
/* título y frase del final cuando corres contra el fantasma de alguien */
export const finReto = (t) => {
  const r = vigente();
  if (!r) return null;
  const d = abs(t - r.t).toFixed(2);
  return t < r.t
    ? [`¡Le ganaste a ${r.n}!`, `Por ${d} s. Devuélvele el reto con tu vuelta.`]
    : [`${r.n} sigue adelante`, `Te faltaron ${d} s.`];
};
