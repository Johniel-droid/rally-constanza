import { lerp, max, min } from '../nucleo/mate.js';
import { ARR, COL, DER, FRE, IZQ } from './malla.js';

/* LA CARA DE CADA CARRO: faros, parrillas, tomas, faroles y rejillas, en metros sobre cada vista.
   Las medidas van en una línea por trazo para poder compararlas de un vistazo (prettier no toca este archivo). */
const NEG = '#0d0f11', GRIS = '#24282c', LADOS = [IZQ, DER];
export const caja = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const recorta = (g, l) => {
  g.beginPath();
  l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.clip();
};
/* parábola con foco: lo que se ve dentro de cualquier faro redondo */
const parabola = (g, X, y, R) => {
  g.fillStyle = '#0b0d0f';
  g.beginPath(); g.arc(X, y, R * 1.13, 0, 7); g.fill();
  const K = g.createRadialGradient(X, y + R * 0.25, R * 0.06, X, y, R);
  for (const [t, c] of [[0, '#ffffff'], [0.3, '#eef4f7'], [0.55, '#9fb0ba'], [0.8, '#d3dde2'], [1, '#4d5962']]) K.addColorStop(t, c);
  g.fillStyle = K;
  g.beginPath(); g.arc(X, y, R, 0, 7); g.fill();
};
export const redondo = (q, x, y, R) => { for (const e of [1, -1]) q.en(FRE, (g) => parabola(g, x * e, y, R)); };
/* faro: carcasa oscura, reflejo del vidrio y parábolas. `punta` [z, y] es donde termina sobre el costado: el vidrio
   dobla la esquina con la misma altura que traía por el frente */
const dobla = (q, p, [zt, yt]) => {
  const Y = [];
  for (let k = 0; k < 2; k++) {
    const x = q.esq(k ? 0.76 : 0.66)[0], h = [];
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[0] - x) * (b[0] - x) < 0) h.push(lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))); });
    if (h.length > 1) Y.push(k ? max(...h) : min(...h));
  }
  if (Y.length < 2) return null;
  const z = q.esq(0.7)[1];
  return [[z + 0.12, Y[0]], [z, Y[0]], [lerp(z, zt, 0.7), lerp(Y[0], yt, 0.62)], [zt, yt], [lerp(z, zt, 0.55), lerp(Y[1], yt, 0.2)], [z, Y[1]], [z + 0.12, Y[1]]];
};
const optica = (q, p, focos, { r = 0.02, claro = 0.5, punta = null } = {}) => {
  const lado = punta && dobla(q, p, punta);
  const vidrio = (R, l) => q.en(R, (g) => {
    recorta(g, l);
    const Y = l.map((v) => v[1]), y0 = min(...Y), y1 = max(...Y), G = g.createLinearGradient(0, y1, 0, y0);
    G.addColorStop(0, `rgba(240,247,250,${claro})`); G.addColorStop(0.45, `rgba(140,156,166,${claro * 0.75})`); G.addColorStop(1, `rgba(50,60,68,${claro * 0.7})`);
    g.fillStyle = G; g.fillRect(-3, y0, 6, y1 - y0);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.007;
    g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke();
  });
  q.pol(FRE, p, '#15181b', { m: true, r, borde: 0.007 });
  for (const e of [1, -1]) {
    vidrio(FRE, p.map(([x, y]) => [x * e, y]));
    q.en(FRE, (g) => focos.forEach(([x, y, R]) => parabola(g, x * e, y, R)));
  }
  if (lado) { q.pol(LADOS, lado, '#15181b', { r: 0.012, borde: 0.007 }); for (const R of LADOS) vidrio(R, lado); }
};
/* rejilla de malla o de barras */
export const rejilla = (q, R, p, o = {}) => {
  if (Array.isArray(R)) return R.forEach((v) => rejilla(q, v, p, o));
  const { r = 0.015, m = false, paso = 0.03, barras = 0, c = '#0a0b0c', marco = 0, tono = 0 } = o;
  q.pol(R, p, c, { r, m, borde: marco, cb: tono || '#8b9297' });
  for (const e of m ? [1, -1] : [1])
    q.en(R, (g) => {
      const l = p.map(([x, y]) => (R === ARR ? [x, y * e] : [x * e, y])), X = l.map((v) => v[0]), Y = l.map((v) => v[1]);
      const [a, b, d, f] = [min(...X), max(...X), min(...Y), max(...Y)];
      recorta(g, l);
      g.strokeStyle = barras ? '#4c5358' : 'rgba(110,120,128,.5)';
      g.lineWidth = barras ? 0.011 : 0.0045;
      g.beginPath();
      if (barras) for (let i = 1; i < barras; i++) { const y = lerp(d, f, i / barras); g.moveTo(a, y); g.lineTo(b, y); }
      else for (let i = a - (f - d); i < b; i += paso) { g.moveTo(i, d); g.lineTo(i + (f - d), f); g.moveTo(i, f); g.lineTo(i + (f - d), d); }
      g.stroke();
    });
};
/* respiradero del capó: hueco con lamas de través */
const lamas = (q, p, n) => {
  q.pol(ARR, p, NEG, { m: true, r: 0.015, borde: 0.004, cb: 'rgba(0,0,0,.5)' });
  const Z = p.map((v) => v[0]), X = p.map((v) => v[1]), [a, b, c, d] = [min(...Z), max(...Z), min(...X), max(...X)];
  for (let i = 1; i < n; i++) q.lin(ARR, [[lerp(a, b, i / n), c + 0.02], [lerp(a, b, i / n), d - 0.02]], 0.011, '#474e53', true);
};
const farol = (q, p, bandas) => {
  q.pol(COL, p, '#8a120e', { m: true, r: 0.018, borde: 0.012 });
  for (const [a, c] of bandas) q.pol(COL, a, c, { m: true, r: 0.012 });
};
/* altura del patrocinador en el parachoques de adelante */
export const TXF = [0.572, 0.468, 0, 0.553, 0.553, 0.235, 0.4, 0.48, 0.385, 0.3];

export const ROSTRO = [
  // sedán de los dos mil
  (q) => {
    optica(q, [[0.36, 0.65], [0.7, 0.655], [0.95, 0.73], [0.95, 0.805], [0.64, 0.8], [0.41, 0.755]], [[0.49, 0.706, 0.044], [0.632, 0.728, 0.05]], { claro: 0.75, punta: [1.73, 0.8] });
    rejilla(q, FRE, [[-0.13, 0.635], [0.13, 0.635], [0.17, 0.75], [-0.17, 0.75]], { marco: 0.012, paso: 0.026 });
    rejilla(q, FRE, [[0.18, 0.65], [0.335, 0.655], [0.37, 0.735], [0.215, 0.745]], { m: true, marco: 0.009, paso: 0.026 });
    rejilla(q, FRE, [[-0.46, 0.27], [0.46, 0.27], [0.52, 0.5], [-0.52, 0.5]], { r: 0.03, paso: 0.034 });
    q.pol(FRE, [[0.57, 0.28], [0.8, 0.3], [0.8, 0.48], [0.6, 0.505]], NEG, { m: true, r: 0.03 });
    redondo(q, 0.685, 0.392, 0.07);
    q.pol(FRE, caja(-0.85, 0.85, 0.2, 0.245), GRIS);
    farol(q, [[0.46, 0.76], [0.79, 0.74], [0.79, 0.9], [0.5, 0.92]], [[[[0.5, 0.79], [0.59, 0.785], [0.59, 0.83], [0.51, 0.835]], '#f2c9a0']]);
    q.pol(COL, caja(-0.26, 0.26, 0.67, 0.8), NEG, { r: 0.02 });
    q.pol(COL, [[-0.5, 0.3], [0.5, 0.3], [0.42, 0.44], [-0.42, 0.44]], NEG, { r: 0.02 });
    rejilla(q, LADOS, [[0.83, 0.52], [0.76, 0.52], [0.725, 0.68], [0.8, 0.68]], { r: 0.012, barras: 5 });
    lamas(q, [[1.62, 0.44], [1.38, 0.38], [1.38, 0.62], [1.6, 0.62]], 6);
  },
  // compacto de los ochenta
  (q, C2) => {
    q.pol(FRE, caja(-0.79, 0.79, 0.55, 0.785), NEG, { r: 0.012 });
    rejilla(q, FRE, caja(-0.35, 0.35, 0.565, 0.77), { barras: 9, r: 0.006 });
    q.pol(FRE, caja(-0.79, 0.79, 0.785, 0.798), C2);
    q.pol(FRE, caja(-0.79, 0.79, 0.535, 0.548), C2);
    q.pol([FRE], caja(-0.9, 0.9, 0.3, 0.505), '#1a1d20', { r: 0.02 });
    q.pol(FRE, caja(-0.84, 0.84, 0.425, 0.438), C2);
    rejilla(q, FRE, caja(-0.42, 0.42, 0.325, 0.4), { r: 0.012 });
    q.pol(COL, caja(-0.84, 0.84, 0.32, 0.53), '#1a1d20', { r: 0.02 });
    farol(q, caja(0.46, 0.79, 0.62, 0.8), [[caja(0.48, 0.77, 0.72, 0.78), '#d8761f'], [caja(0.48, 0.58, 0.635, 0.7), '#e8e4da']]);
    q.pol(COL, caja(-0.27, 0.27, 0.62, 0.78), NEG, { r: 0.015 });
    q.pol(LADOS, [[-2, 0.31], [-1.62, 0.31], [-1.62, 0.52], [-2, 0.525]], '#1a1d20');
    q.pol(LADOS, [[1.66, 0.31], [2, 0.31], [2, 0.505], [1.66, 0.49]], '#1a1d20');
    q.pol(LADOS, caja(1.72, 1.82, 0.6, 0.66), '#d8761f', { r: 0.008, borde: 0.006 });
    lamas(q, [[1.6, 0.24], [1.34, 0.24], [1.34, 0.56], [1.6, 0.56]], 5);
  },
  // cuadrado de los ochenta
  (q) => {
    q.pol(FRE, caja(-0.81, 0.81, 0.575, 0.795), NEG, { r: 0.012 });
    rejilla(q, FRE, caja(-0.4, 0.4, 0.59, 0.78), { barras: 8, r: 0.006 });
    optica(q, caja(0.425, 0.79, 0.592, 0.782), [[0.52, 0.687, 0.074], [0.695, 0.687, 0.074]], { r: 0.01, claro: 0.42 });
    q.pol(FRE, caja(0.8, 0.9, 0.592, 0.782), '#e07d1c', { m: true });
    q.pol(LADOS, [[2.04, 0.592], [1.87, 0.592], [1.87, 0.782], [2.04, 0.782]], '#e07d1c', { r: 0.008, borde: 0.007 });
    q.pol(FRE, caja(-0.85, 0.85, 0.325, 0.5), '#1c1f22', { r: 0.02 });
    for (const y of [0.35, 0.385, 0.42]) q.lin(FRE, [[-0.8, y], [0.8, y]], 0.014, '#3a4045');
    q.pol(COL, caja(-0.8, 0.8, 0.59, 0.77), NEG, { r: 0.015 });
    farol(q, caja(0.33, 0.785, 0.605, 0.755), [[caja(0.35, 0.765, 0.69, 0.745), '#c4201a'], [caja(0.35, 0.45, 0.615, 0.68), '#e8e4da'], [caja(0.64, 0.765, 0.615, 0.68), '#d8761f']]);
    q.pol(COL, caja(-0.8, 0.8, 0.35, 0.52), '#1c1f22', { r: 0.02 });
    rejilla(q, LADOS, [[0.76, 0.56], [0.62, 0.56], [0.62, 0.7], [0.76, 0.7]], { r: 0.012, barras: 5 });
    lamas(q, [[1.5, 0.16], [1.26, 0.16], [1.26, 0.52], [1.5, 0.52]], 6);
  },
  // sedán agresivo
  (q) => {
    optica(q, [[0.28, 0.6], [0.64, 0.635], [0.95, 0.76], [0.95, 0.81], [0.6, 0.765], [0.33, 0.685]], [[0.45, 0.662, 0.034], [0.59, 0.695, 0.042]], { claro: 0.6, punta: [1.6, 0.81] });
    rejilla(q, FRE, [[-0.23, 0.6], [0.23, 0.6], [0.27, 0.69], [-0.27, 0.69]], { r: 0.012, paso: 0.026, marco: 0.009 });
    rejilla(q, FRE, [[-0.54, 0.235], [0.54, 0.235], [0.44, 0.505], [-0.44, 0.505]], { r: 0.025, paso: 0.034 });
    q.pol(FRE, [[0.6, 0.25], [0.88, 0.27], [0.86, 0.49], [0.53, 0.5]], NEG, { m: true, r: 0.025 });
    for (const y of [0.33, 0.41]) q.lin(FRE, [[0.61 - (y - 0.33) * 0.5, y], [0.85, y + 0.015]], 0.014, '#5d656b', true);
    q.pol(FRE, caja(-0.9, 0.9, 0.18, 0.225), GRIS);
    farol(q, [[0.36, 0.77], [0.8, 0.74], [0.8, 0.9], [0.58, 0.9]], [[[[0.42, 0.782], [0.52, 0.778], [0.58, 0.82], [0.5, 0.82]], '#f0ddcc']]);
    q.pol(COL, caja(-0.25, 0.25, 0.66, 0.78), NEG, { r: 0.02 });
    q.pol(COL, [[-0.6, 0.3], [0.6, 0.3], [0.5, 0.46], [-0.5, 0.46]], NEG, { r: 0.02 });
    for (let i = 0; i < 3; i++) q.pol(LADOS, [[0.84 - i * 0.012, 0.47 + i * 0.07], [0.62, 0.48 + i * 0.07], [0.64, 0.512 + i * 0.07], [0.83, 0.517 + i * 0.07]], NEG, { r: 0.01 });
    lamas(q, [[1.64, 0.14], [1.36, 0.12], [1.4, 0.56], [1.58, 0.52]], 6);
  },
  // cupé de los noventa
  (q) => {
    optica(q, [[0.35, 0.615], [0.78, 0.625], [0.95, 0.66], [0.95, 0.76], [0.37, 0.75]], [[0.475, 0.684, 0.054], [0.632, 0.69, 0.046]], { r: 0.03, claro: 0.9, punta: [1.72, 0.735] });
    rejilla(q, FRE, [[-0.29, 0.62], [0.29, 0.62], [0.31, 0.725], [-0.31, 0.725]], { r: 0.025, marco: 0.01, paso: 0.026 });
    rejilla(q, FRE, [[-0.46, 0.28], [0.46, 0.28], [0.5, 0.485], [-0.5, 0.485]], { r: 0.04, paso: 0.034 });
    q.cir(FRE, 0.65, 0.4, 0.11, NEG, true);
    q.pol(FRE, caja(-0.85, 0.85, 0.2, 0.25), GRIS);
    farol(q, [[0.4, 0.71], [0.78, 0.7], [0.78, 0.85], [0.42, 0.86]], [[[[0.43, 0.725], [0.52, 0.722], [0.52, 0.78], [0.43, 0.785]], '#efe6da'], [[[0.69, 0.715], [0.77, 0.712], [0.77, 0.78], [0.69, 0.78]], '#d8761f']]);
    q.pol(COL, caja(-0.27, 0.27, 0.66, 0.79), NEG, { r: 0.02 });
    q.pol(COL, [[-0.5, 0.3], [0.5, 0.3], [0.44, 0.42], [-0.44, 0.42]], NEG, { r: 0.02 });
    lamas(q, [[1.6, 0.42], [1.36, 0.36], [1.36, 0.6], [1.58, 0.6]], 5);
    rejilla(q, LADOS, [[0.82, 0.54], [0.74, 0.54], [0.705, 0.68], [0.79, 0.68]], { r: 0.012, barras: 4 });
  },
  // moderno
  (q, C2) => {
    optica(q, [[0.47, 0.625], [0.72, 0.665], [1.02, 0.79], [1.02, 0.85], [0.7, 0.785], [0.5, 0.71]], [[0.57, 0.684, 0.03], [0.665, 0.712, 0.032]], { claro: 0.5, punta: [1.5, 0.85] });
    // parrilla grande de una pieza, en seis lados
    rejilla(q, FRE, [[-0.37, 0.69], [0.37, 0.69], [0.54, 0.48], [0.44, 0.265], [-0.44, 0.265], [-0.54, 0.48]], { r: 0.025, paso: 0.036, marco: 0.016, tono: '#5a6268' });
    q.lin(FRE, [[-0.34, 0.7], [0.34, 0.7]], 0.014, C2);
    q.pol(FRE, [[0.64, 0.25], [0.98, 0.25], [0.98, 0.55], [0.7, 0.53]], NEG, { m: true, r: 0.02 });
    for (const y of [0.34, 0.43]) q.lin(FRE, [[0.66 + (y - 0.34) * 0.3, y], [0.96, y + 0.015]], 0.014, C2, true);
    q.pol(FRE, caja(-1, 1, 0.12, 0.22), GRIS);
    farol(q, [[0.42, 0.8], [0.82, 0.76], [0.84, 0.9], [0.5, 0.885]], [[[[0.46, 0.815], [0.6, 0.8], [0.62, 0.835], [0.49, 0.845]], '#ff5a48']]);
    q.pol(COL, [[-0.72, 0.3], [0.72, 0.3], [0.6, 0.5], [-0.6, 0.5]], NEG, { r: 0.02 });
    for (let i = -3; i <= 3; i++) q.lin(COL, [[i * 0.17, 0.3], [i * 0.15, 0.49]], 0.012, '#4a5157');
    rejilla(q, COL, [[0.68, 0.52], [0.86, 0.5], [0.86, 0.7], [0.72, 0.69]], { m: true, r: 0.015 });
    rejilla(q, ARR, [[1.66, 0.1], [1.4, 0.08], [1.44, 0.5], [1.6, 0.42]], { m: true, r: 0.02, paso: 0.032 });
    lamas(q, [[1.3, 0.36], [1.12, 0.38], [1.12, 0.64], [1.26, 0.62]], 4);
    for (let i = 0; i < 4; i++) q.pol(LADOS, [[0.84, 0.36 + i * 0.08], [0.71 - i * 0.015, 0.375 + i * 0.08], [0.72 - i * 0.015, 0.405 + i * 0.08], [0.83, 0.4 + i * 0.08]], NEG, { r: 0.008 });
    q.pol(COL, caja(-0.26, 0.26, 0.655, 0.79), NEG, { r: 0.02 });
  },
  // chiquito de los sesenta
  (q, C2) => {
    q.pol(FRE, [[-0.36, 0.55], [0.36, 0.55], [0.4, 0.66], [0.33, 0.77], [-0.33, 0.77], [-0.4, 0.66]], '#d9dfe2', { r: 0.05 });
    rejilla(q, FRE, [[-0.335, 0.572], [0.335, 0.572], [0.37, 0.66], [0.31, 0.748], [-0.31, 0.748], [-0.37, 0.66]], { r: 0.045, barras: 8 });
    redondo(q, 0.56, 0.69, 0.1);
    q.cir(FRE, 0.56, 0.535, 0.032, '#d8761f', true);
    q.pol(FRE, caja(-0.82, 0.82, 0.33, 0.47), '#c9d0d4', { r: 0.03 });
    q.pol(FRE, caja(-0.8, 0.8, 0.345, 0.455), '#1a1d20', { r: 0.025 });
    q.pol(COL, caja(-0.82, 0.82, 0.36, 0.5), '#c9d0d4', { r: 0.03 });
    q.pol(COL, caja(-0.8, 0.8, 0.375, 0.485), '#1a1d20', { r: 0.025 });
    farol(q, caja(0.56, 0.68, 0.58, 0.8), [[caja(0.575, 0.665, 0.74, 0.785), '#d8761f'], [caja(0.575, 0.665, 0.595, 0.64), '#e8e4da']]);
    q.lin(LADOS, [[1.7, 0.72], [-1.7, 0.72]], 0.014, '#cfd5d8');
    lamas(q, [[1.5, 0.2], [1.28, 0.2], [1.28, 0.5], [1.5, 0.5]], 5);
    for (const e of [1, -1]) q.lin(ARR, [[1.7, 0.34 * e], [1.02, 0.4 * e]], 0.06, C2);
  },
  // camioneta
  (q, C2) => {
    q.pol(FRE, caja(-0.83, 0.83, 0.61, 0.885), NEG, { r: 0.02 });
    rejilla(q, FRE, caja(-0.42, 0.42, 0.63, 0.87), { barras: 4, r: 0.012 });
    q.pol(FRE, caja(-0.42, 0.42, 0.735, 0.765), C2);
    optica(q, caja(0.45, 0.78, 0.64, 0.86), [[0.61, 0.75, 0.088]], { r: 0.02, claro: 0.45 });
    q.pol(FRE, caja(0.79, 0.9, 0.64, 0.86), '#e07d1c', { m: true });
    q.pol(FRE, caja(-0.88, 0.88, 0.36, 0.565), '#1c1f22', { r: 0.02 });
    rejilla(q, FRE, caja(-0.4, 0.4, 0.385, 0.45), { r: 0.012 });
    // caja: fondo oscuro con costillas, y el borde del color del carro
    q.pol(ARR, caja(-2.14, -1.0, -0.72, 0.72), '#15181a', { r: 0.03, borde: 0.01, cb: '#3a4045' });
    for (let i = -5; i <= 5; i++) q.lin(ARR, [[-2.1, i * 0.12], [-1.04, i * 0.12]], 0.022, '#2c3135');
    q.pol(COL, caja(-0.62, 0.62, 0.64, 0.96), NEG, { r: 0.02 });
    q.txt(COL, 0, 0.87, 0.12, 'CONUCO', '#e9e6da', { max: 1.0 });
    farol(q, caja(0.68, 0.83, 0.63, 0.96), [[caja(0.695, 0.815, 0.87, 0.945), '#d8761f'], [caja(0.695, 0.815, 0.645, 0.71), '#e8e4da']]);
    q.pol(COL, caja(-0.84, 0.84, 0.41, 0.565), '#1c1f22', { r: 0.02 });
    q.pol(LADOS, [[-2.3, 0.4], [-1.72, 0.4], [-1.72, 0.5], [-2.3, 0.55]], '#1c1f22');
    q.lin(LADOS, [[-0.94, 0.42], [-0.94, 1.0]], 0.012, 'rgba(0,0,0,.8)');
    lamas(q, [[1.66, 0.18], [1.36, 0.18], [1.36, 0.54], [1.66, 0.54]], 6);
  },
  // deportivo de motor grande
  (q, C2) => {
    q.pol(FRE, caja(-0.82, 0.82, 0.55, 0.8), NEG, { r: 0.03 });
    rejilla(q, FRE, caja(-0.42, 0.42, 0.565, 0.785), { paso: 0.04, r: 0.015 });
    redondo(q, 0.52, 0.675, 0.078);
    redondo(q, 0.7, 0.675, 0.078);
    q.lin(FRE, [[-0.82, 0.545], [0.82, 0.545]], 0.014, '#cfd5d8');
    q.lin(FRE, [[-0.82, 0.805], [0.82, 0.805]], 0.012, '#cfd5d8');
    q.pol(FRE, caja(-0.86, 0.86, 0.32, 0.46), '#1a1d20', { r: 0.03 });
    q.pol(COL, caja(-0.8, 0.8, 0.58, 0.8), NEG, { r: 0.02 });
    for (let i = 0; i < 3; i++) farol(q, caja(0.34 + i * 0.15, 0.465 + i * 0.15, 0.61, 0.77), [[caja(0.36 + i * 0.15, 0.445 + i * 0.15, 0.63, 0.67), i ? '#b3221a' : '#e8e4da']]);
    q.pol(COL, caja(-0.84, 0.84, 0.33, 0.5), '#1a1d20', { r: 0.03 });
    rejilla(q, LADOS, [[-0.94, 0.66], [-1.06, 0.68], [-1.1, 0.84], [-0.99, 0.82]], { r: 0.012, barras: 5 });
    for (let i = 0; i < 3; i++) q.pol(LADOS, [[0.82 - i * 0.045, 0.52], [0.8 - i * 0.045, 0.52], [0.785 - i * 0.045, 0.66], [0.805 - i * 0.045, 0.66]], NEG, { r: 0.004 });
    q.lin(LADOS, [[2.05, 0.6], [0.7, 0.58], [-0.6, 0.62], [-1.9, 0.72]], 0.02, C2);
  },
  // cuña de motor central
  (q, C2) => {
    q.pol(FRE, caja(-0.86, 0.86, 0.43, 0.49), NEG, { r: 0.01 });
    q.pol(FRE, caja(0.5, 0.8, 0.5, 0.6), '#15181b', { m: true, r: 0.015, borde: 0.006 });
    redondo(q, 0.58, 0.55, 0.038);
    redondo(q, 0.71, 0.55, 0.038);
    q.pol(FRE, caja(0.52, 0.8, 0.435, 0.485), '#e07d1c', { m: true, r: 0.008 });
    rejilla(q, FRE, [[-0.5, 0.235], [0.5, 0.235], [0.56, 0.41], [-0.56, 0.41]], { r: 0.02, paso: 0.034 });
    q.pol(FRE, caja(-0.95, 0.95, 0.17, 0.222), GRIS);
    // toma del motor detrás de la puerta
    rejilla(q, LADOS, [[-0.5, 0.56], [-0.79, 0.6], [-0.82, 0.86], [-0.6, 0.86]], { r: 0.02, barras: 7, marco: 0.01 });
    // motor bajo persianas
    lamas(q, [[-1.3, 0.0], [-1.86, 0.0], [-1.86, 0.5], [-1.3, 0.46]], 8);
    lamas(q, [[1.62, 0.16], [1.4, 0.14], [1.4, 0.54], [1.6, 0.52]], 5);
    q.pol(COL, caja(-0.82, 0.82, 0.58, 0.9), NEG, { r: 0.02 });
    for (const y of [0.64, 0.69, 0.74, 0.79, 0.84]) q.lin(COL, [[-0.48, y], [0.48, y]], 0.016, '#3a4045');
    farol(q, caja(0.52, 0.79, 0.68, 0.84), [[caja(0.535, 0.645, 0.695, 0.745), '#e8e4da'], [caja(0.665, 0.775, 0.695, 0.745), '#d8761f']]);
    q.pol(COL, [[-0.66, 0.28], [0.66, 0.28], [0.56, 0.46], [-0.56, 0.46]], NEG, { r: 0.02 });
    q.lin(LADOS, [[2.0, 0.44], [0.7, 0.47], [-0.5, 0.5], [-1.95, 0.55]], 0.03, C2);
  },
];
