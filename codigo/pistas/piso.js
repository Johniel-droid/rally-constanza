import { ORILLA, PISOS, PROPIO } from '../datos/pisos.js';
import { abs, clamp, floor, max, min, ss } from '../nucleo/mate.js';

/* EL PISO EN CADA METRO. La física pregunta aquí, rueda por rueda, y el dibujo usa los mismos datos: lo que se ve
   es lo que se siente. Los cambios se suavizan en unos metros, como en un camino de verdad. */
const CAMPO = ['lat', 'lon', 'pk', 'der', 'rod', 'ser', 'bac', 'asf', 'bl', 'hum', 'hue'];
const G = {};
let N = 1;
let Glat, Glon, Gpk, Gder, Grod, Gser, Gbac, Gasf, Gbl;
let lista = [PISOS.tierra];
let cual = new Uint8Array(1);
let ARC = PISOS.suelta;
let AFU = PISOS.hierba;
let uniforme = false;
/* tramos de piso: [{ s, p }], para el copiloto y las pruebas */
export let sectores = [];
const suave = (A, r) => {
  const o = new Float32Array(A.length);
  let t = 0,
    n = 0;
  for (let i = 0; i < min(r, A.length); i++) {
    t += A[i];
    n++;
  }
  for (let i = 0; i < A.length; i++) {
    if (i + r < A.length) {
      t += A[i + r];
      n++;
    }
    if (i - r - 1 >= 0) {
      t -= A[i - r - 1];
      n--;
    }
    o[i] = t / n;
  }
  return o;
};
/* plan: [desde (0 a 1), nombre]; K: curvatura, para mover el cambio a una recta; vuelta: {ini, largo} en circuitos */
export const armarPiso = (n, plan, tema, K, libre, vuelta) => {
  N = n;
  uniforme = !!libre;
  plan = plan && plan.length ? plan : [[0, PROPIO[tema]]];
  lista = plan.map((q) => PISOS[q[1]]);
  [ARC, AFU] = ORILLA[tema].map((q) => PISOS[q]);
  if (uniforme) ARC = AFU = lista[0];
  const L = vuelta ? vuelta.largo : n,
    o = vuelta ? vuelta.ini : 0,
    corte = plan.map(([f], k) => {
      if (!k) return 0;
      const c = floor(f * L);
      let m = 1e9,
        p = c;
      for (let i = max(20, c - 70); i < min(L - 20, c + 70); i += 3) {
        let t = abs(i - c) * 0.00012;
        for (let j = -14; j <= 14; j += 2) t += abs(K[clamp(o + i + j, 0, n - 1)]) / 15;
        if (t < m) {
          m = t;
          p = i;
        }
      }
      return p;
    });
  cual = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const s = vuelta ? (i < o ? 0 : (i - o) % L) : i;
    let k = 0;
    while (k < corte.length - 1 && s >= corte[k + 1]) k++;
    cual[i] = k;
  }
  sectores = [];
  for (let i = 0; i < n; i++) if (!i || cual[i] !== cual[i - 1]) sectores.push({ s: i, p: lista[cual[i]] });
  for (const k of CAMPO) {
    const A = new Float32Array(n);
    for (let i = 0; i < n; i++) A[i] = lista[cual[i]][k];
    G[k] = suave(A, 5);
  }
  ({ lat: Glat, lon: Glon, pk: Gpk, der: Gder, rod: Grod, ser: Gser, bac: Gbac, asf: Gasf, bl: Gbl } = G);
};
const ix = (s) => clamp(floor(s) || 0, 0, N - 1);
/* un dato del piso en el centro del camino */
export const dato = (k, s) => G[k][ix(s)];
/* el piso que se pisa: para el polvo, el sonido y la suciedad */
export const pisoEn = (s, d = 0) => {
  const a = abs(d);
  return a < 4.6 ? lista[cual[ix(s)]] : a < 6.1 ? ARC : AFU;
};
/* agarre bajo una rueda, mezclando camino, arcén y campo */
export const agarre = (s, d, o) => {
  const i = ix(s),
    a = d < 0 ? -d : d;
  // casi siempre las ruedas van por el camino: ahí no hay nada que mezclar
  if (uniforme || a <= 4.3) {
    o.lat = Glat[i];
    o.lon = Glon[i];
    o.pk = Gpk[i];
    o.der = Gder[i];
    o.rod = Grod[i];
    o.ser = Gser[i];
    o.bac = Gbac[i];
    o.asf = Gasf[i];
    o.bl = Gbl[i];
    return o;
  }
  const e = ss(4.3, 5, a),
    f = ss(5.7, 6.7, a);
  for (let q = 0; q < 9; q++) {
    const k = CAMPO[q],
      v = G[k][i],
      w = v + (ARC[k] - v) * e;
    o[k] = w + (AFU[k] - w) * f;
  }
  return o;
};
/* para el dibujo: promedio de un arreglo por piso, suavizado */
export const mezcla = (f, r = 4) => {
  const A = new Float32Array(N);
  for (let i = 0; i < N; i++) A[i] = f(lista[cual[i]]);
  return suave(A, r);
};
export const arcen = () => ARC;
/* de cuánto agarre dispone este vehículo: cada modelo rinde distinto en asfalto, en tierra y en lo blando */
export const rinde = (c, p) => {
  const t = c.muK || 1;
  return t + ((c.muA || t) - t) * p.asf + ((c.muB || t) - t) * p.bl;
};
