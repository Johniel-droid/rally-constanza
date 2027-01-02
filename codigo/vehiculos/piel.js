import * as T from 'three';
import { PI, abs, clamp, exp, hypot, lerp, max, min, sin, sqrt, ss, vn } from '../nucleo/mate.js';
import { PLANO } from './traje.js';

/* ═════════ EL CUERPO DE UNA SOLA PIEL ═════════
   Nada de piezas pegadas: el traje entero es una superficie. Se describe el cuerpo como la distancia a unos volúmenes
   (pecho, cintura, muslos, brazos) que se funden unos con otros, se le suman los pliegues de la tela donde dobla, y de
   ahí se saca la malla. Cada punto queda amarrado a los huesos más cercanos para poder moverlo o sentarlo. */

/* la pose en la que se talla: brazos abiertos para que nada se toque. Mismo orden que camara/piloto.js */
export const TALLA = [
  [0, 0.92, 0],
  [0, 1.34, 0],
  [0, 1.635, 0.02],
  [0.345, 1.165, 0],
  [-0.345, 1.165, 0],
  [0.475, 0.955, 0.03],
  [-0.475, 0.955, 0.03],
  [0.118, 0.49, 0.012],
  [-0.118, 0.49, 0.012],
  [0.13, 0.07, -0.015],
  [-0.13, 0.07, -0.015],
  [0.172, 1.365, 0],
  [-0.172, 1.365, 0],
  [0.092, 0.9, 0],
  [-0.092, 0.9, 0],
];
/* huesos: [desde, hasta]; el torso es el primero */
export const HUESOS = [
  [0, 1],
  [11, 3],
  [12, 4],
  [3, 5],
  [4, 6],
  [13, 7],
  [14, 8],
  [7, 9],
  [8, 10],
];
export const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const elip = (x, y, z, cx, cy, cz, a, b, c) => {
  const u = (x - cx) / a,
    v = (y - cy) / b,
    w = (z - cz) / c,
    k0 = hypot(u, v, w),
    k1 = hypot(u / a, v / b, w / c);
  return k1 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
const S_ = { t: 0 }; // dónde cayó a lo largo del último hueso
const cono = (x, y, z, a, b, ra, rb) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  S_.t = t;
  return hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - lerp(ra, rb, t);
};
/* distancia al cuerpo. `cu`: 0 delgado, 1 normal, 2 ancho */
const cuerpo = (cu) => {
  const k = [0.92, 1, 1.1][cu],
    pz = [0.95, 1, 1.24][cu],
    J = TALLA;
  return (x, y, z) => {
    const ax = abs(x),
      e = x < 0 ? 1 : 0;
    // tronco: caja torácica, abdomen, pelvis y trapecios
    let d = elip(ax, y, z, 0, 1.215, 0.004, 0.172 * k, 0.215, 0.118 * k);
    d = smin(d, elip(ax, y, z, 0.07 * k, 1.27, 0.052, 0.088 * k, 0.085, 0.066 * k), 0.06); // pecho
    d = smin(d, elip(ax, y, z, 0.075, 1.27, -0.05, 0.095 * k, 0.12, 0.06), 0.06); // omóplatos
    d = smin(d, elip(ax, y, z, 0, 1.04, 0.012 * pz, 0.142 * k, 0.16, 0.103 * pz * k), 0.07);
    d = smin(d, elip(ax, y, z, 0, 0.93, 0, 0.158 * k, 0.11, 0.112 * k), 0.07);
    d = smin(d, elip(ax, y, z, 0.066, 0.885, -0.055, 0.08 * k, 0.085, 0.075), 0.05); // glúteos
    d = smin(d, cono(ax, y, z, [0.02, 1.47, -0.006], [0.15, 1.385, -0.006], 0.056, 0.05), 0.06);
    d = smin(d, hypot(ax, z + 0.002, max(0, abs(y - 1.49) - 0.06)) - 0.058, 0.03); // cuello
    // brazo: deltoides, bíceps y antebrazo
    const h = J[11 + e],
      c = J[3 + e],
      m = J[5 + e];
    let b = elip(ax, y, z, 0.184, 1.352, 0, 0.07 * k, 0.074, 0.068 * k);
    b = smin(b, cono(x, y, z, h, c, 0.061 * k, 0.05 * k), 0.05);
    const tb = S_.t;
    const ant = cono(x, y, z, c, m, 0.052 * k, 0.036);
    const ta = S_.t;
    b = smin(b, ant - 0.006 * sin(min(1, ta * 1.6) * PI), 0.035);
    d = smin(d, b, 0.045);
    // pierna: muslo, rodilla, pantorrilla
    const p = J[13 + e],
      r = J[7 + e],
      t = J[9 + e];
    let l = cono(x, y, z, p, r, 0.094 * k, 0.063 * k);
    const tm = S_.t;
    l = smin(l, elip(ax, y, z, 0.12, 0.5, 0.022, 0.056, 0.062, 0.055), 0.05);
    const pan = cono(x, y, z, r, t, 0.06, 0.044),
      tp = S_.t;
    l = smin(l, pan, 0.035);
    l = smin(l, elip(ax, y, z, 0.124, 0.35, -0.024, 0.052 * k, 0.11, 0.053 * k), 0.05);
    // la entrepierna no se funde: cada pierna es suya
    d = smin(d, l, lerp(0.02, 0.06, ss(0.74, 0.88, y)));
    if (d > 0.03) return d;
    /* pliegues: la tela sobra donde el cuerpo dobla. Ondas de través, torcidas por un ruido */
    const ru = vn(ax * 9 + 20, y * 9 + z * 7),
      on = (u, paso, am) => am * sin((u / paso) * 2 * PI + ru * 5);
    let f = 0;
    const brazo = b < l && b < 0.03,
      pierna = l < b && y < 0.86;
    if (brazo) {
      f += on(tb * 0.27, 0.034, 0.0036) * exp(-(((tb - 1) / 0.28) ** 2)); // codo
      f += on(ta * 0.25, 0.03, 0.0034) * exp(-((ta / 0.3) ** 2));
      f += on(ta * 0.25, 0.022, 0.0026) * exp(-(((ta - 1) / 0.25) ** 2)); // puño
      f += on(tb * 0.27, 0.05, 0.0026) * exp(-(((tb - 0.25) / 0.2) ** 2)) * ss(0.02, -0.05, z); // axila, por detrás
    } else if (pierna) {
      f += on(tm * 0.41, 0.045, 0.0044) * exp(-(((tm - 1) / 0.2) ** 2)); // rodilla
      f += on(tm * 0.41, 0.06, 0.004) * exp(-((tm / 0.22) ** 2)); // ingle
      f += on(tp * 0.42, 0.04, 0.005) * ss(0.45, 1, tp); // la tela se amontona sobre la bota
      f += on(tp * 0.42, 0.05, 0.003) * exp(-((tp / 0.2) ** 2));
    } else {
      f += on(y, 0.042, 0.0042) * exp(-(((y - 1.035) / 0.06) ** 2)); // cintura
      f += on(y + ax * 0.7, 0.07, 0.0026) * exp(-(((y - 1.2) / 0.1) ** 2)) * ss(0.08, 0.15, ax);
    }
    // el cinturón aprieta
    f -= 0.008 * exp(-(((y - 0.972) / 0.017) ** 2)) * (brazo ? 0 : 1);
    return d - f;
  };
};
/* malla de la superficie: un vértice por celda que la superficie atraviesa, y un cuadro por cada arista cruzada */
export const tallar = (F, cel, [, y0, z0, ax, ay, az] = [0, 0.03, -0.19, 1.12, 1.54, 0.4], parejo = true) => {
  const nx = (Math.ceil(ax / cel) + 1) | 1, // impar: el cuerpo es parejo, así que se mide medio y se copia
    xi = (-(nx - 1) / 2) * cel,
    medio = parejo ? (nx - 1) / 2 : nx - 1,
    ny = Math.ceil(ay / cel) + 1,
    nz = Math.ceil(az / cel) + 1,
    V = new Float32Array(nx * ny * nz).fill(1),
    at = (i, j, k) => (k * ny + j) * nx + i,
    B = 5;
  // por bloques: si el centro queda lejos de la piel, adentro no hay nada que medir
  const lejos = cel * B * 0.9 + 0.012;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i <= medio; i += B) {
        const c = F(xi + (i + B / 2) * cel, y0 + (j + B / 2) * cel, z0 + (k + B / 2) * cel);
        const vacio = abs(c) > lejos * 1.75;
        for (let w = k; w < min(nz, k + B); w++)
          for (let v = j; v < min(ny, j + B); v++)
            for (let u = i; u < min(medio + 1, i + B); u++) {
              const q = vacio ? c : F(xi + u * cel, y0 + v * cel, z0 + w * cel);
              V[at(u, v, w)] = q;
              if (parejo) V[at(nx - 1 - u, v, w)] = q;
            }
      }
  const id = new Int32Array(nx * ny * nz).fill(-1),
    P = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let n = 0,
          sx = 0,
          sy = 0,
          sz = 0;
        const q = (a, b, c) => V[at(i + a, j + b, k + c)];
        const ar = (a, b, c, d, e, f) => {
          const u = q(a, b, c),
            v = q(d, e, f);
          if (u < 0 === v < 0) return;
          const t = u / (u - v);
          sx += a + (d - a) * t;
          sy += b + (e - b) * t;
          sz += c + (f - c) * t;
          n++;
        };
        for (const a of [0, 1])
          for (const b of [0, 1]) {
            ar(0, a, b, 1, a, b);
            ar(a, 0, b, a, 1, b);
            ar(a, b, 0, a, b, 1);
          }
        if (!n) continue;
        id[at(i, j, k)] = P.length / 3;
        P.push(xi + (i + sx / n) * cel, y0 + (j + sy / n) * cel, z0 + (k + sz / n) * cel);
      }
  const I = [],
    cuadro = (a, b, c, d, inv) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      inv ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d);
    };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = V[at(i, j, k)] < 0;
        if (o !== V[at(i + 1, j, k)] < 0)
          cuadro(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
        if (o !== V[at(i, j + 1, k)] < 0)
          cuadro(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !o);
        if (o !== V[at(i, j, k + 1)] < 0)
          cuadro(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o);
      }
  // normales: hacia donde crece la distancia, que trae los pliegues aunque la malla sea gruesa
  const N = [],
    h = min(0.004, cel * 0.7);
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]];
    let a = F(x + h, y, z) - F(x - h, y, z),
      b = F(x, y + h, z) - F(x, y - h, z),
      c = F(x, y, z + h) - F(x, y, z - h);
    const l = hypot(a, b, c) || 1;
    N.push(a / l, b / l, c / l);
  }
  return { P, N, I };
};
/* corta la piel en piezas: donde `f` es positiva empieza otra, y los triángulos que cruzan se parten para que la costura
   quede recta. `f` recibe el punto y la pieza en la que va */
const cortes = ({ P, N, I }, L) => {
  let t = []; // triángulos: 3 × [x y z nx ny nz] y su pieza
  const V = [];
  for (let i = 0; i < P.length / 3; i++)
    V.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]);
  for (let i = 0; i < I.length; i += 3) t.push([V[I[i]], V[I[i + 1]], V[I[i + 2]], 0]);
  for (const [f, c] of L) {
    const o = [],
      ya = new Map(); // un corte por arista, para que los vecinos compartan el punto
    for (const q of t) {
      const d = [0, 1, 2].map((i) => f(q[i][0], q[i][1], q[i][2], q[3])),
        k = (d[0] > 0) + (d[1] > 0) + (d[2] > 0),
        n = c(q[3]);
      if (k === 0) o.push(q);
      else if (k === 3) o.push([q[0], q[1], q[2], n]);
      else {
        const s = d.findIndex((x) => x > 0 === (k === 1)),
          [a, b, z] = [s, (s + 1) % 3, (s + 2) % 3],
          co = (x, y) => {
            let m = ya.get(q[x]);
            if (m && m.has(q[y])) return m.get(q[y]);
            m = ya.get(q[y]);
            if (m && m.has(q[x])) return m.get(q[x]);
            const v = q[x].map((w, i) => lerp(w, q[y][i], d[x] / (d[x] - d[y])));
            if (!ya.has(q[x])) ya.set(q[x], new Map());
            ya.get(q[x]).set(q[y], v);
            return v;
          },
          ab = co(a, b),
          az = co(a, z),
          [C, D] = k === 1 ? [n, q[3]] : [q[3], n];
        o.push([q[a], ab, az, C], [ab, q[b], q[z], D], [ab, q[z], az, D]);
      }
    }
    t = o;
  }
  return t;
};
/* dónde cae un punto en un brazo o una pierna: la altura desde arriba (0 a 1) y la vuelta alrededor, con 0 por fuera y
   positiva hacia adelante */
const MIEMBRO = [null, [11, 3, 5], [12, 4, 6], [13, 7, 9], [14, 8, 10]];
const enMiembro = (i, x, y, z) => {
  const e = i % 2 ? 1 : -1,
    [a, b, c] = MIEMBRO[i].map((k) => TALLA[k]),
    r1 = cono(x, y, z, a, b, 0, 0),
    t1 = S_.t,
    r2 = cono(x, y, z, b, c, 0, 0),
    t2 = S_.t,
    u = r1 < r2 ? t1 * 0.5 : 0.5 + t2 * 0.5,
    [p, q, t] = r1 < r2 ? [a, b, t1] : [b, c, t2],
    // de un hueso al otro el eje gira poco a poco
    dx = lerp(b[0] - a[0], c[0] - b[0], ss(0.35, 0.65, u)) * e,
    dy = lerp(b[1] - a[1], c[1] - b[1], ss(0.35, 0.65, u)),
    l = hypot(dx, dy),
    ox = (x - lerp(p[0], q[0], t)) * e,
    oy = y - lerp(p[1], q[1], t);
  return { u, f: z - lerp(p[2], q[2], t), o: (ox * -dy + oy * dx) / l };
};
/* mitad de adelante (par) o de atrás (impar) de cada pieza */
const CORTES = [
  [(x, y) => x - 0.15 - 0.25 * max(0, min(0.2, 1.43 - y)) - 99 * max(0, 0.87 - y), () => 2],
  [(x, y, z, p) => (p ? -1 : -x - 0.15 - 0.25 * max(0, min(0.2, 1.43 - y)) - 99 * max(0, 0.87 - y)), () => 4],
  [(x, y, z, p) => (p ? -1 : min(0.82 + 0.55 * abs(x) - y, x + 1e-5)), () => 6],
  [(x, y, z, p) => (p ? -1 : 0.82 + 0.55 * abs(x) - y), () => 8],
  [(x, y, z, p) => (p < 2 ? -z : -enMiembro(p / 2, x, y, z).f), (p) => p + 1],
];
/* su sitio en el lienzo del traje (vehiculos/traje.js) */
const sitio = (p, x, y, z) => {
  const i = p >> 1,
    at = p % 2,
    [X, Y, W, H] = PLANO[i];
  let u, v;
  if (!i) {
    u = at ? 0.75 + Math.atan2(-x, max(1e-4, -z)) / (2 * PI) : 0.25 + Math.atan2(x, max(1e-4, z)) / (2 * PI);
    v = (1.5 - y) / 0.66;
  } else {
    const m = enMiembro(i, x, y, z),
      g = Math.atan2(at ? min(-1e-5, m.f) : max(1e-5, m.f), m.o) / (2 * PI);
    u = i % 2 ? 0.5 - g : 0.5 + g;
    v = m.u;
  }
  return [(X + 1 + clamp(u, 0, 1) * (W - 2)) / 1024, 1 - (Y + 1 + clamp(v, 0, 1) * (H - 2)) / 1024];
};
/* cuánto manda cada hueso en un punto: los dos más cercanos, midiendo en gruesos de hueso */
const GRUESO = [0.15, 0.062, 0.062, 0.046, 0.046, 0.085, 0.085, 0.055, 0.055];
const pesos = (x, y, z) => {
  const D = HUESOS.map(([a, b], i) => {
    const lado = i && (i % 2 ? 1 : -1);
    if (lado && x * lado < -0.012) return 99;
    if (i === 0) {
      // el tronco llega hasta el hombro y la cadera
      const u = max(0, abs(x) - 0.12),
        v = max(0, 0.9 - y, y - 1.6);
      return 0.35 + hypot(u, v) / 0.05;
    }
    return max(0.05, cono(x, y, z, TALLA[a], TALLA[b], 0, 0) / GRUESO[i]);
  });
  const o = D.map((d, i) => [d, i]).sort((a, b) => a[0] - b[0]),
    w = [o[0], o[1]].map(([d, i]) => [1 / d ** 4, i]),
    s = w[0][0] + w[1][0];
  return [w[0][1], w[1][1], w[0][0] / s, w[1][0] / s];
};

const HECHAS = new Map();
/* la piel de un piloto: triángulos sueltos en la pose de tallar, con su sitio en el traje, su sombra y sus huesos.
   `cel`: qué tan fina */
export const pielDe = (q, cel = 0.0155) => {
  const clave = q.cu + '|' + cel;
  if (HECHAS.has(clave)) return HECHAS.get(clave);
  const F = cuerpo(q.cu),
    t = cortes(tallar(F, cel), CORTES),
    n = t.length * 3,
    pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    c = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    si = new Uint16Array(n * 4),
    sw = new Float32Array(n * 4),
    ya = new Map();
  t.forEach((q2, i) => {
    for (let j = 0; j < 3; j++) {
      const k = i * 3 + j,
        v = q2[j];
      pos.set([v[0], v[1], v[2]], k * 3);
      nor.set([v[3], v[4], v[5]], k * 3);
      let w = ya.get(v);
      if (!w) {
        w = pesos(v[0], v[1], v[2]);
        // sombra: cuánto cuerpo hay cerca por delante de la tela, y los pliegues se oscurecen en el fondo
        let s = 0;
        for (const [h, m] of [
          [0.018, 9],
          [0.05, 5],
          [0.11, 2.2],
        ])
          s += max(0, h - F(v[0] + v[3] * h, v[1] + v[4] * h, v[2] + v[5] * h)) * m;
        w.s = clamp(1.04 - s * 1.5, 0.3, 1);
        ya.set(v, w);
      }
      c.fill(w.s, k * 3, k * 3 + 3);
      uv.set(sitio(q2[3], v[0], v[1], v[2]), k * 2);
      si.set([w[0], w[1], 0, 0], k * 4);
      sw.set([w[2], w[3], 0, 0], k * 4);
    }
  });
  const r = { pos, nor, col: c, uv, si, sw, F };
  HECHAS.set(clave, r);
  return r;
};
/* punto de la piel mirando desde adelante (o desde atrás), para pegar encima parches y el número */
export const sobre = (F, x, y, atras) => {
  let z = atras ? -0.3 : 0.3;
  for (let i = 0; i < 24; i++) {
    const d = F(x, y, z);
    z += atras ? d : -d;
    if (abs(d) < 0.0006) break;
  }
  return z;
};
/* ── huesos ── dónde queda cada uno con las articulaciones en `J` */
const _a = new T.Vector3();
const _b = new T.Vector3();
const _q = new T.Quaternion();
const _mx = new T.Matrix4();
const _x = new T.Vector3();
const _y = new T.Vector3();
const _z = new T.Vector3();
/* el giro de un hueso a otro se toma desde la pose de tallar, para que la tela no se tuerza */
export const huesoEn = (i, J, o) => {
  const [a, b] = HUESOS[i],
    l0 = _a.fromArray(TALLA[b]).sub(_b.fromArray(TALLA[a])).length();
  _a.fromArray(TALLA[b]).sub(_b.fromArray(TALLA[a])).normalize();
  const p = J[a];
  _b.copy(J[b]).sub(p);
  const l = _b.length() || 1;
  _b.divideScalar(l);
  if (i === 0) {
    _y.copy(_b);
    _x.copy(J[11]).sub(J[12]).normalize();
    _z.crossVectors(_x, _y).normalize();
    _x.crossVectors(_y, _z);
    _q.setFromRotationMatrix(_mx.makeBasis(_x, _y, _z));
  } else {
    // primero se orienta como el tronco y de ahí gira lo justo
    _a.applyQuaternion(huesoEn.q0);
    _q.setFromUnitVectors(_a, _b).multiply(huesoEn.q0);
  }
  if (i === 0) huesoEn.q0.copy(_q);
  o.q.copy(_q);
  o.p.copy(p);
  o.k = l / l0;
  return o;
};
huesoEn.q0 = new T.Quaternion();
/* la piel ya puesta en una pose fija: para los que van sentados */
export const sentar = (piel, J) => {
  const { pos, nor, si, sw } = piel,
    H = HUESOS.map((_, i) => {
      const o = huesoEn(i, J, { q: new T.Quaternion(), p: new T.Vector3() });
      return { q: o.q, p: o.p, a: TALLA[HUESOS[i][0]] };
    }),
    P = new Float32Array(pos.length),
    N = new Float32Array(pos.length),
    u = new T.Vector3();
  for (let i = 0; i < pos.length / 3; i++) {
    let X = 0,
      Y = 0,
      Z = 0,
      a = 0,
      b = 0,
      c = 0;
    for (let j = 0; j < 2; j++) {
      const w = sw[i * 4 + j],
        h = H[si[i * 4 + j]];
      u.set(pos[i * 3] - h.a[0], pos[i * 3 + 1] - h.a[1], pos[i * 3 + 2] - h.a[2]).applyQuaternion(h.q);
      X += w * (u.x + h.p.x);
      Y += w * (u.y + h.p.y);
      Z += w * (u.z + h.p.z);
      u.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).applyQuaternion(h.q);
      a += w * u.x;
      b += w * u.y;
      c += w * u.z;
    }
    const l = sqrt(a * a + b * b + c * c) || 1;
    P.set([X, Y, Z], i * 3);
    N.set([a / l, b / l, c / l], i * 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(N, 3));
  g.setAttribute('color', new T.BufferAttribute(piel.col, 3));
  g.setAttribute('uv', new T.BufferAttribute(piel.uv, 2));
  return g;
};
