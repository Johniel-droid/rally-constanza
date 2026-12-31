export const $ = (i) => document.getElementById(i);
export const { sin, cos, abs, min, max, PI, floor, sqrt, atan, atan2, exp, hypot } = Math;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
export const rng = (s) => {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const hsh = (i, j) => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const vn = (x, z) => {
  const i = floor(x),
    j = floor(z),
    u = x - i,
    v = z - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return lerp(lerp(hsh(i, j), hsh(i + 1, j), a), lerp(hsh(i, j + 1), hsh(i + 1, j + 1), a), b);
};
// ruido 0..1
export const fbm = (x, z) => vn(x, z) * 0.55 + vn(x * 2.1 + 7, z * 2.1 + 3) * 0.3 + vn(x * 4.3 + 1, z * 4.3 + 9) * 0.15;
export const coarse = matchMedia('(pointer:coarse)').matches;
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const rr = (k) => (Math.random() - 0.5) * k;
export const fmt = (s, d = 3) => {
  const c = Math.round(s * 1000);
  return (
    floor(c / 60000) +
    ':' +
    String(floor(c / 1000) % 60).padStart(2, '0') +
    '.' +
    String(c % 1000)
      .padStart(3, '0')
      .slice(0, d)
  );
};
export const ang = (a) => atan2(sin(a), cos(a));
/* cuadrado exacto: `x ** 2` redondea distinto antes y después de que el navegador optimice, y la física debe repetirse igual */
export const sq = (x) => x * x;
/* Baraja una lista corta con un azar dado. Antes era `lista.sort(() => r() - 0.5)`, que no promete siempre el mismo
   orden: dependía de la versión del navegador y cambiaba a media partida, con lo que el circuito salía con otros saltos.
   Esto escribe a mano la inserción binaria que usa Chrome: los circuitos ya conocidos, y sus récords, siguen valiendo. */
export const barajar = (a, r) => {
  for (let k = 1; k < a.length; k++) {
    let izq = 0,
      der = k;
    while (izq < der) {
      const m = (izq + der) >> 1;
      if (r() - 0.5 < 0) der = m;
      else izq = m + 1;
    }
    a.splice(izq, 0, a.splice(k, 1)[0]);
  }
  return a;
};
/* un decimal, con coma */
export const coma = (x) => x.toFixed(1).replace('.', ',');
