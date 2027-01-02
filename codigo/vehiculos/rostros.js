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
  q.pol(COL, p, '#a3130e', { m: true, r: 0.018, borde: 0.012 });
  for (const [a, c] of bandas) q.pol(COL, a, c, { m: true, r: 0.012 });
};
/* salida de aire detrás de la rueda de adelante, con lamas: por ahí respira el guardabarros */
const branquia = (q, p, n, c = NEG) => {
  q.pol(LADOS, p, c, { r: 0.014, borde: 0.006, cb: 'rgba(0,0,0,.55)' });
  const Y = p.map((v) => v[1]), Z = p.map((v) => v[0]), [a, b, d, f] = [min(...Z), max(...Z), min(...Y), max(...Y)];
  for (let i = 1; i < n; i++) q.lin(LADOS, [[a + 0.012, lerp(d, f, i / n) - 0.012], [b - 0.012, lerp(d, f, i / n) + 0.012]], 0.01, '#4c5358');
};
/* altura del patrocinador en el parachoques de adelante */
export const TXF = [0.585, 0.6, 0.585, 0.6, 0.59, 0.69, 0.63, 0.6, 0.7, 0.6];

export const ROSTRO = [
  // Duarte R1: boca enorme de esquina a esquina, faros finos bien arriba y salidas de aire largas en el capó
  (q, C2) => {
    optica(q, [[0.44, 0.645], [0.8, 0.66], [0.95, 0.76], [0.95, 0.815], [0.7, 0.785], [0.47, 0.73]], [[0.55, 0.676, 0.032], [0.66, 0.694, 0.032]], { claro: 0.5, punta: [1.66, 0.82] });
    rejilla(q, FRE, [[-0.3, 0.655], [0.3, 0.655], [0.36, 0.72], [-0.36, 0.72]], { r: 0.01, paso: 0.026 });
    rejilla(q, FRE, [[-0.48, 0.24], [0.48, 0.24], [0.56, 0.535], [-0.56, 0.535]], { r: 0.02, paso: 0.036 });
    q.lin(FRE, [[-0.54, 0.4], [0.54, 0.4]], 0.022, C2);
    q.pol(FRE, [[0.62, 0.25], [0.95, 0.26], [0.95, 0.56], [0.68, 0.53]], NEG, { m: true, r: 0.02 });
    q.pol(FRE, caja(-0.95, 0.95, 0.16, 0.222), GRIS);
    farol(q, [[0.5, 0.775], [0.86, 0.755], [0.86, 0.855], [0.46, 0.865]], [[[[0.5, 0.782], [0.58, 0.778], [0.58, 0.855], [0.48, 0.858]], '#e9dfd6']]);
    q.pol(COL, caja(-0.46, 0.46, 0.79, 0.84), NEG, { r: 0.01 });
    q.pol(COL, [[-0.7, 0.36], [0.7, 0.36], [0.62, 0.54], [-0.62, 0.54]], NEG, { r: 0.02 });
    rejilla(q, COL, caja(0.66, 0.86, 0.42, 0.66), { m: true, r: 0.02 });
    branquia(q, [[0.84, 0.36], [0.72, 0.38], [0.7, 0.7], [0.82, 0.74]], 7);
    branquia(q, [[-0.66, 0.5], [-0.78, 0.52], [-0.8, 0.8], [-0.7, 0.82]], 5);
    lamas(q, [[1.72, 0.18], [1.3, 0.1], [1.26, 0.52], [1.6, 0.6]], 8);
  },
  // Yaque W: cara redonda con tres ranuras verticales a cada lado y una boca baja en arco
  (q, C2) => {
    optica(q, [[0.34, 0.64], [0.72, 0.66], [0.95, 0.77], [0.95, 0.85], [0.62, 0.79], [0.37, 0.72]], [[0.5, 0.7, 0.04], [0.62, 0.722, 0.034]], { claro: 0.8, punta: [1.5, 0.86] });
    rejilla(q, FRE, [[-0.34, 0.25], [0.34, 0.25], [0.5, 0.34], [0.46, 0.5], [0.3, 0.56], [-0.3, 0.56], [-0.46, 0.5], [-0.5, 0.34]], { r: 0.05, paso: 0.034, marco: 0.012, tono: C2 });
    for (let i = 0; i < 3; i++) q.pol(FRE, [[0.56 + i * 0.1, 0.27], [0.62 + i * 0.1, 0.27], [0.64 + i * 0.1, 0.56], [0.58 + i * 0.1, 0.56]], NEG, { m: true, r: 0.02 });
    q.pol(FRE, caja(-0.28, 0.28, 0.66, 0.69), NEG, { r: 0.012 });
    q.pol(FRE, caja(-0.95, 0.95, 0.16, 0.22), GRIS);
    farol(q, [[0.52, 0.81], [0.84, 0.77], [0.84, 0.93], [0.62, 0.945]], [[[[0.56, 0.83], [0.66, 0.815], [0.67, 0.86], [0.59, 0.87]], '#e9dfd6']]);
    q.pol(COL, [[-0.66, 0.43], [0.66, 0.43], [0.56, 0.6], [-0.56, 0.6]], NEG, { r: 0.04 });
    for (let i = 0; i < 2; i++) q.pol(COL, [[0.7 + i * 0.07, 0.5], [0.74 + i * 0.07, 0.5], [0.76 + i * 0.07, 0.74], [0.72 + i * 0.07, 0.74]], NEG, { m: true, r: 0.012 });
    branquia(q, [[0.85, 0.34], [0.74, 0.36], [0.64, 0.6], [0.78, 0.66]], 6);
    branquia(q, [[-1.76, 0.5], [-1.9, 0.52], [-1.9, 0.74], [-1.78, 0.74]], 5);
    lamas(q, [[1.62, 0.1], [1.42, 0.1], [1.34, 0.5], [1.5, 0.52]], 6);
    lamas(q, [[1.3, 0.3], [1.16, 0.3], [1.14, 0.58], [1.26, 0.58]], 4);
  },
  // Jánico R2: limpio; faro de dos lámparas y parrilla en trapecio
  (q) => {
    optica(q, [[0.43, 0.635], [0.79, 0.645], [0.95, 0.68], [0.95, 0.785], [0.76, 0.782], [0.45, 0.758]], [[0.545, 0.702, 0.044], [0.67, 0.712, 0.039]], { r: 0.03, claro: 0.7, punta: [1.68, 0.775] });
    rejilla(q, FRE, [[-0.44, 0.27], [0.44, 0.27], [0.34, 0.54], [-0.34, 0.54]], { r: 0.03, paso: 0.032 });
    q.pol(FRE, caja(-0.36, 0.36, 0.665, 0.712), NEG, { r: 0.014 });
    q.pol(FRE, [[0.56, 0.3], [0.8, 0.31], [0.8, 0.47], [0.52, 0.5]], NEG, { m: true, r: 0.03 });
    redondo(q, 0.67, 0.39, 0.06);
    q.pol(FRE, caja(-0.95, 0.95, 0.19, 0.238), GRIS);
    farol(q, [[0.59, 0.72], [0.82, 0.715], [0.82, 0.88], [0.63, 0.89]], [[caja(0.64, 0.76, 0.735, 0.77), '#e9dfd6']]);
    q.pol(COL, [[-0.58, 0.33], [0.58, 0.33], [0.5, 0.48], [-0.5, 0.48]], NEG, { r: 0.03 });
    branquia(q, [[0.84, 0.5], [0.76, 0.51], [0.73, 0.69], [0.81, 0.7]], 5);
    lamas(q, [[1.58, 0.16], [1.34, 0.16], [1.34, 0.5], [1.54, 0.5]], 6);
  },
  // Guaraguao 23: frente ancho y plano, parrilla baja de barras y doble salida junto al faro
  (q, C2) => {
    optica(q, [[0.42, 0.65], [0.84, 0.66], [0.95, 0.72], [0.95, 0.795], [0.8, 0.79], [0.44, 0.775]], [[0.55, 0.69, 0.041], [0.68, 0.7, 0.041]], { claro: 0.45, punta: [1.7, 0.82] });
    rejilla(q, FRE, [[-0.37, 0.6], [0.37, 0.6], [0.38, 0.74], [-0.38, 0.74]], { barras: 5, r: 0.02, marco: 0.01, tono: '#3a4045' });
    rejilla(q, FRE, [[-0.5, 0.25], [0.5, 0.25], [0.56, 0.5], [-0.56, 0.5]], { r: 0.025, paso: 0.036 });
    for (const y of [0.28, 0.4]) q.pol(FRE, [[0.64, y], [0.95, y + 0.01], [0.95, y + 0.1], [0.67, y + 0.09]], NEG, { m: true, r: 0.016 });
    q.pol(FRE, caja(-0.95, 0.95, 0.17, 0.23), GRIS);
    q.lin(FRE, [[-0.62, 0.53], [0.62, 0.53]], 0.016, C2);
    farol(q, [[0.42, 0.785], [0.84, 0.765], [0.84, 0.87], [0.38, 0.885]], [[[[0.42, 0.795], [0.5, 0.79], [0.5, 0.87], [0.4, 0.875]], '#e9dfd6']]);
    q.pol(COL, [[-0.68, 0.38], [0.68, 0.38], [0.6, 0.56], [-0.6, 0.56]], NEG, { r: 0.02 });
    rejilla(q, COL, caja(0.68, 0.86, 0.46, 0.66), { m: true, r: 0.015 });
    branquia(q, [[0.85, 0.34], [0.73, 0.36], [0.7, 0.66], [0.83, 0.72]], 8);
    branquia(q, [[-1.78, 0.44], [-1.98, 0.48], [-1.98, 0.66], [-1.78, 0.68]], 4);
    lamas(q, [[1.78, 0.24], [1.5, 0.26], [1.5, 0.58], [1.74, 0.6]], 6);
  },
  // Cigua H: faro grande en gota, parrilla fina y boca ancha; de la época de los parachoques profundos
  (q) => {
    optica(q, [[0.33, 0.64], [0.66, 0.65], [0.95, 0.74], [0.95, 0.83], [0.68, 0.805], [0.37, 0.745]], [[0.47, 0.7, 0.054], [0.61, 0.722, 0.05]], { r: 0.04, claro: 0.95, punta: [1.58, 0.84] });
    rejilla(q, FRE, [[-0.24, 0.66], [0.24, 0.66], [0.27, 0.735], [-0.27, 0.735]], { r: 0.03, marco: 0.012, barras: 3 });
    rejilla(q, FRE, [[-0.46, 0.28], [0.46, 0.28], [0.5, 0.49], [-0.5, 0.49]], { r: 0.05, paso: 0.034 });
    q.pol(FRE, [[0.56, 0.29], [0.82, 0.31], [0.82, 0.47], [0.58, 0.49]], NEG, { m: true, r: 0.045 });
    redondo(q, 0.68, 0.39, 0.066);
    q.pol(FRE, caja(-0.95, 0.95, 0.19, 0.24), GRIS);
    farol(q, [[0.52, 0.7], [0.78, 0.7], [0.8, 0.885], [0.57, 0.9]], [[caja(0.58, 0.68, 0.715, 0.755), '#e9dfd6'], [caja(0.68, 0.77, 0.715, 0.755), '#d8761f']]);
    q.pol(COL, [[-0.5, 0.32], [0.5, 0.32], [0.44, 0.45], [-0.44, 0.45]], NEG, { r: 0.03 });
    branquia(q, [[0.83, 0.56], [0.74, 0.56], [0.7, 0.71], [0.79, 0.72]], 4);
    lamas(q, [[1.6, 0.34], [1.36, 0.32], [1.34, 0.58], [1.56, 0.58]], 5);
  },
  // Macao R1: faros ovalados altos, nariz lisa y toda la entrada de aire abajo
  (q, C2) => {
    optica(q, [[0.43, 0.7], [0.5, 0.665], [0.66, 0.665], [0.95, 0.72], [0.95, 0.83], [0.66, 0.83], [0.48, 0.81]], [[0.56, 0.745, 0.066]], { r: 0.05, claro: 0.85, punta: [1.56, 0.85] });
    rejilla(q, FRE, [[-0.66, 0.25], [0.66, 0.25], [0.56, 0.5], [0.4, 0.6], [-0.4, 0.6], [-0.56, 0.5]], { r: 0.05, paso: 0.04 });
    for (const x of [0.2, 0.42]) q.lin(FRE, [[x, 0.24], [x * 0.9, 0.58]], 0.018, '#3a4045', true);
    q.pol(FRE, [[0.74, 0.28], [0.95, 0.28], [0.95, 0.6], [0.7, 0.56]], NEG, { m: true, r: 0.02 });
    q.pol(FRE, caja(-0.95, 0.95, 0.17, 0.23), GRIS);
    farol(q, [[0.5, 0.775], [0.83, 0.745], [0.83, 0.88], [0.53, 0.91]], [[[[0.54, 0.785], [0.64, 0.775], [0.645, 0.815], [0.55, 0.825]], '#e9dfd6']]);
    q.pol(COL, [[-0.72, 0.42], [0.72, 0.42], [0.6, 0.58], [-0.6, 0.58]], NEG, { r: 0.05 });
    branquia(q, [[0.84, 0.32], [0.7, 0.34], [0.6, 0.66], [0.76, 0.76]], 7);
    branquia(q, [[-0.58, 0.56], [-0.76, 0.6], [-0.8, 0.86], [-0.68, 0.88]], 6);
    lamas(q, [[1.58, 0.06], [1.34, 0.06], [1.28, 0.3], [1.5, 0.3]], 5);
    lamas(q, [[1.52, 0.36], [1.28, 0.36], [1.2, 0.6], [1.42, 0.6]], 5);
    q.lin(FRE, [[-0.4, 0.625], [0.4, 0.625]], 0.014, C2);
  },
  // Camú C5: antifaz negro de faro a faro y parrilla cuadrada abajo
  (q) => {
    q.pol(FRE, caja(-0.95, 0.95, 0.685, 0.79), NEG, { r: 0.015 });
    optica(q, [[0.5, 0.69], [0.95, 0.695], [0.95, 0.79], [0.48, 0.785]], [[0.6, 0.72, 0.031], [0.71, 0.726, 0.031]], { r: 0.01, claro: 0.4, punta: [1.8, 0.78] });
    rejilla(q, FRE, [[-0.5, 0.26], [0.5, 0.26], [0.46, 0.585], [-0.46, 0.585]], { r: 0.03, paso: 0.034 });
    q.pol(FRE, [[0.58, 0.28], [0.86, 0.29], [0.86, 0.55], [0.56, 0.57]], NEG, { m: true, r: 0.02 });
    for (const y of [0.37, 0.46]) q.lin(FRE, [[0.58, y], [0.86, y]], 0.014, '#5d656b', true);
    q.pol(FRE, caja(-0.95, 0.95, 0.19, 0.24), GRIS);
    q.pol(COL, caja(-0.84, 0.84, 0.77, 0.855), NEG, { r: 0.012 });
    farol(q, [[0.44, 0.775], [0.82, 0.765], [0.82, 0.845], [0.44, 0.85]], [[caja(0.45, 0.53, 0.782, 0.84), '#e9dfd6']]);
    q.pol(COL, [[-0.64, 0.33], [0.64, 0.33], [0.58, 0.49], [-0.58, 0.49]], NEG, { r: 0.02 });
    branquia(q, [[0.83, 0.42], [0.74, 0.42], [0.74, 0.68], [0.83, 0.68]], 6);
    lamas(q, [[1.66, 0.2], [1.42, 0.2], [1.42, 0.54], [1.66, 0.54]], 6);
  },
  // Tireo S: faro en trapecio, parrilla ancha de malla y tomas verticales en la punta
  (q, C2) => {
    optica(q, [[0.44, 0.66], [0.82, 0.675], [0.95, 0.74], [0.95, 0.815], [0.8, 0.81], [0.48, 0.785]], [[0.55, 0.725, 0.05], [0.69, 0.735, 0.044]], { claro: 0.6, punta: [1.74, 0.83] });
    rejilla(q, FRE, [[-0.4, 0.63], [0.4, 0.63], [0.36, 0.78], [-0.36, 0.78]], { paso: 0.03, marco: 0.01, r: 0.015 });
    rejilla(q, FRE, [[-0.56, 0.24], [0.56, 0.24], [0.5, 0.52], [-0.5, 0.52]], { r: 0.03, paso: 0.036 });
    q.pol(FRE, [[0.72, 0.26], [0.95, 0.26], [0.95, 0.58], [0.66, 0.54]], NEG, { m: true, r: 0.02 });
    q.pol(FRE, caja(-0.95, 0.95, 0.18, 0.23), GRIS);
    farol(q, [[0.53, 0.745], [0.83, 0.735], [0.83, 0.885], [0.57, 0.895]], [[caja(0.6, 0.7, 0.75, 0.785), '#e9dfd6'], [caja(0.7, 0.78, 0.75, 0.785), '#d8761f']]);
    q.pol(COL, [[-0.6, 0.34], [0.6, 0.34], [0.54, 0.5], [-0.54, 0.5]], NEG, { r: 0.02 });
    branquia(q, [[0.84, 0.4], [0.74, 0.4], [0.7, 0.66], [0.81, 0.7]], 6);
    lamas(q, [[1.7, 0.36], [1.42, 0.34], [1.42, 0.6], [1.66, 0.62]], 6);
    q.lin(LADOS, [[2.1, 0.62], [0.9, 0.58], [-0.7, 0.58], [-2.1, 0.66]], 0.018, C2);
  },
  // Bonao W: luz en dos pisos, raya fina arriba y foco hondo abajo; cara casi vertical
  (q, C2) => {
    q.pol(FRE, [[0.44, 0.768], [0.95, 0.772], [0.95, 0.822], [0.44, 0.818]], '#15181b', { m: true, r: 0.012, borde: 0.006 });
    q.pol(LADOS, [[2.1, 0.772], [1.62, 0.79], [1.62, 0.818], [2.1, 0.822]], '#15181b', { r: 0.01 });
    q.pol(FRE, caja(0.46, 0.79, 0.52, 0.68), '#15181b', { m: true, r: 0.035, borde: 0.008 });
    redondo(q, 0.56, 0.6, 0.06);
    redondo(q, 0.69, 0.6, 0.046);
    rejilla(q, FRE, [[-0.4, 0.5], [0.4, 0.5], [0.4, 0.66], [-0.4, 0.66]], { r: 0.02, barras: 4 });
    rejilla(q, FRE, [[-0.54, 0.22], [0.54, 0.22], [0.5, 0.45], [-0.5, 0.45]], { r: 0.03, paso: 0.036 });
    q.pol(FRE, [[0.64, 0.24], [0.95, 0.24], [0.95, 0.47], [0.6, 0.46]], NEG, { m: true, r: 0.02 });
    q.lin(FRE, [[0.66, 0.35], [0.95, 0.36]], 0.018, C2, true);
    q.pol(FRE, caja(-0.95, 0.95, 0.16, 0.212), GRIS);
    farol(q, caja(0.58, 0.83, 0.67, 0.82), [[caja(0.6, 0.66, 0.69, 0.8), '#e9dfd6']]);
    q.pol(COL, [[-0.7, 0.42], [0.7, 0.42], [0.62, 0.6], [-0.62, 0.6]], NEG, { r: 0.02 });
    rejilla(q, COL, caja(0.7, 0.88, 0.46, 0.64), { m: true, r: 0.02 });
    branquia(q, [[0.86, 0.32], [0.68, 0.34], [0.66, 0.76], [0.82, 0.78]], 9);
    branquia(q, [[-1.72, 0.44], [-1.88, 0.46], [-1.88, 0.78], [-1.72, 0.78]], 7);
    lamas(q, [[1.52, 0.12], [1.24, 0.12], [1.24, 0.56], [1.48, 0.58]], 7);
  },
  // Moca R5: una sola raya cruza la parrilla de faro a faro; todo recto
  (q, C2) => {
    optica(q, [[0.42, 0.645], [0.95, 0.655], [0.95, 0.775], [0.44, 0.768]], [[0.54, 0.716, 0.044], [0.67, 0.72, 0.044]], { r: 0.012, claro: 0.55, punta: [1.74, 0.77] });
    rejilla(q, FRE, caja(-0.42, 0.42, 0.65, 0.762), { paso: 0.024, r: 0.006 });
    q.lin(FRE, [[-0.95, 0.66], [0.95, 0.66]], 0.014, C2);
    rejilla(q, FRE, caja(-0.5, 0.5, 0.27, 0.53), { r: 0.02, paso: 0.032 });
    q.pol(FRE, [[0.58, 0.28], [0.84, 0.29], [0.84, 0.52], [0.58, 0.52]], NEG, { m: true, r: 0.015 });
    q.lin(FRE, [[0.58, 0.4], [0.84, 0.4]], 0.016, '#5d656b', true);
    q.pol(FRE, caja(-0.95, 0.95, 0.2, 0.245), GRIS);
    farol(q, [[0.49, 0.72], [0.82, 0.715], [0.82, 0.855], [0.49, 0.86]], [[caja(0.51, 0.6, 0.73, 0.77), '#e9dfd6']]);
    q.pol(COL, caja(-0.6, 0.6, 0.32, 0.47), NEG, { r: 0.015 });
    branquia(q, [[0.83, 0.52], [0.74, 0.52], [0.74, 0.7], [0.83, 0.7]], 5);
    lamas(q, [[1.62, 0.22], [1.36, 0.22], [1.36, 0.52], [1.62, 0.52]], 6);
    q.lin(LADOS, [[2.0, 0.7], [-1.9, 0.72]], 0.01, 'rgba(0,0,0,.4)');
  },
];
