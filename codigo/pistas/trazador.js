import { real } from "../datos/reales.js";
import { TEMAS } from "../datos/temas.js";
import {
  PI,
  abs,
  clamp,
  cos,
  floor,
  max,
  rng,
  sin,
  ss,
  barajar,
} from "../nucleo/mate.js";

const MIXM = {
  tierra: ["mesa", "dubis", "rampa", "doble", "vado", "mesa", "rampa"],
  arena: ["dubis", "mesa", "doble", "rampa", "dubis"],
  lodo: ["mesa", "rampa", "vado", "dubis", "doble"],
  escarcha: ["rampa", "mesa", "vado", "doble", "dubis"],
  asfalto: ["mesa", "rampa", "dubis", "mesa"],
};
export const LARGO = {
  cresta: 66,
  salto: 86,
  rampa: 58,
  mesa: 62,
  dubis: 58,
  doble: 112,
  ondas: 58,
  lomas: 80,
  vado: 58,
};
/* saltos de motocross: cara cóncava, labio seco y recepción en bajada */
const cara = (u, a, b, h) =>
  u <= a ? 0 : u >= b ? h : h * Math.pow((u - a) / (b - a), 1.55);
const LABM = { salto: [28], rampa: [22], mesa: [25], doble: [27, 75] };
const obstM = (f, u) =>
  f === "salto"
    ? u <= 28
      ? cara(u, 15, 28, 1.6)
      : 1.6 * (1 - ss(28, 54, u))
    : f === "rampa"
      ? u <= 22
        ? cara(u, 12, 22, 1.05)
        : 1.05 * (1 - ss(22, 42, u))
      : f === "mesa"
        ? u <= 25
          ? cara(u, 12, 25, 1.75)
          : 1.75 * (1 - ss(38, 56, u))
        : f === "dubis"
          ? u > 4 && u < 53
            ? 0.25 * (1 - cos(((u - 4) / 7) * 2 * PI))
            : 0
          : f === "doble"
            ? u <= 27
              ? cara(u, 14, 27, 1.55)
              : u < 75
                ? max(
                    1.55 * (1 - ss(27, 36, u)),
                    1.4 * ss(37, 45, u) * (1 - ss(46, 60, u)),
                    cara(u, 62, 75, 1.5),
                  )
                : 1.5 * (1 - ss(75, 100, u))
            : obst(f, u);
const obst = (f, u) =>
  f === "cresta"
    ? 1.25 * ss(4, 30, u) * (1 - ss(33, 58, u))
    : f === "salto"
      ? 1.5 * ss(6, 28, u) * (1 - ss(29.5, 47, u))
      : f === "mesa"
        ? 1.95 * ss(3, 17, u) * (1 - ss(28, 44, u))
        : f === "dubis"
          ? u > 4 && u < 53
            ? 0.24 * (1 - cos(((u - 4) / 7) * 2 * PI))
            : 0
          : f === "rampa"
            ? 1.15 * ss(2, 20, u) * (1 - ss(21, 35, u))
            : f === "doble"
              ? 1.35 *
                (ss(4, 26, u) * (1 - ss(28, 45, u)) +
                  ss(54, 76, u) * (1 - ss(78, 96, u)))
              : f === "ondas"
                ? u > 8 && u < 50
                  ? 0.11 * (1 - cos(((u - 8) / 7) * 2 * PI))
                  : 0
                : f === "lomas"
                  ? u > 10 && u < 70
                    ? 0.29 * (1 - cos(((u - 10) / 20) * 2 * PI))
                    : 0
                  : 0;
/* La semilla decide las piezas: rectas, crestas, un vado y curvas de todo tipo, siempre avanzando hacia el norte */
function piezas(seed, tema) {
  if (seed === -1) return [{ l: 3000 }]; // recta de pruebas
  const r = rng(seed * 7919 + 13),
    out = [{ l: 104 }],
    puerto = tema === "asfalto",
    rapido = tema === "arena";
  let h = 0,
    bag = [],
    va = puerto,
    len = 104,
    last = 0;
  const goal = 2250 + r() * 250;
  while (len < goal) {
    if (!bag.length)
      bag = barajar(["cresta", "lomas", "ondas", "salto", "cresta"], r);
    let f = r() < (puerto ? 0.28 : 0.5) ? bag.pop() : null;
    if (puerto && f === "ondas") f = null;
    if (!va && len > goal * 0.45) {
      f = "vado";
      va = true;
    }
    if (f) {
      out.push({ l: LARGO[f], f });
      len += LARGO[f];
    }
    const q =
      r() < (rapido ? 0.4 : 0.22) ? 55 + floor(r() * 70) : 8 + floor(r() * 24);
    out.push({ l: q });
    len += q;
    const n = 2 + floor(r() * 3.4);
    for (let i = 0; i < n; i++) {
      let s = r() < 0.5 ? 1 : -1;
      if (abs(h) > 32) s = -Math.sign(h);
      else if (last && r() < 0.75) s = -last;
      const c = r();
      let a, R;
      if (c < (puerto ? 0.3 : rapido ? 0.08 : 0.16)) {
        a = 100 + r() * 60;
        R = 11.5 + r() * 4.5;
      } else if (c < (rapido ? 0.4 : 0.6)) {
        a = 38 + r() * 58;
        R = 21 + r() * 22;
      } else {
        a = 16 + r() * 36;
        R = 48 + r() * 52;
      }
      if (abs(h + s * a) > 78)
        a = max(20, 78 + (Math.sign(h) === -s ? abs(h) : -abs(h)));
      const l = max(18, Math.round(((a * PI) / 180) * R));
      h += s * a;
      last = s;
      out.push({ l, a: s * a });
      len += l;
      if (i < n - 1) {
        const g = 3 + floor(r() * 13);
        out.push({ l: g });
        len += g;
      }
    }
    out.push({ l: 10 });
    len += 10;
  }
  out.push({ l: 26 }, { l: 150 });
  return out;
}
// 0 abierto, 1 monte cerrado
/* PISTA: qué se corre. En carrera el camino se ensancha; la moto trae más saltos */
export const PISTA = { moto: 0, ancha: 0 };
// mitad del ancho del camino, en metros
export function trazar(seed, tema, re) {
  const K0 = [],
    T = {
      bump: [],
      hole: [],
      curves: [],
      pads: [],
      lips: [],
      notes: [],
      lag: -999,
    };
  let RE = null;
  if (re != null) {
    RE = real(re);
    RE.K0.forEach((k) => {
      K0.push(k);
      T.bump.push(0);
      T.hole.push(0);
    });
  } else
    for (const g of piezas(seed, tema)) {
      const k = ((g.a || 0) * PI) / 180 / g.l,
        s = K0.length;
      if (g.a) {
        T.curves.push({ s, l: g.l, a: g.a });
        T.notes.push({ s, l: g.l, a: g.a, r: 1 / abs(k) });
      }
      if (g.f) T.notes.push({ s: s + 10, f: g.f });
      if (g.f === "cresta" || g.f === "salto")
        T.lips.push({ s: s + 33, f: g.f });
      if (g.f === "vado") T.lag = s + 31;
      for (let i = 0; i < g.l; i++) {
        K0.push(k);
        T.bump.push(obst(g.f, i));
        T.hole.push(
          g.f === "vado" ? 1.05 * ss(12, 25, i) * (1 - ss(37, 50, i)) : 0,
        );
      }
    }
  const n = (T.N = K0.length);
  const sv0 = RE ? 4 : 9;
  T.K = K0.map((_, i) => {
    let t = 0;
    for (let j = -sv0; j <= sv0; j++) t += K0[clamp(i + j, 0, n - 1)];
    return t / (2 * sv0 + 1);
  });
  T.E = RE && RE.E;
  if (RE)
    for (let i = 20; i < n - 100;) {
      const g = Math.sign(T.K[i]);
      if (abs(T.K[i]) < 0.0085) {
        i++;
        continue;
      }
      let e = i,
        a = 0,
        pk = 0,
        fl = 0;
      while (e < n - 60 && fl < 6) {
        const k = T.K[e] * g;
        if (k < 0.006) fl++;
        else fl = 0;
        a += k;
        pk = max(pk, k);
        e++;
      }
      const l = e - i - fl,
        gr = (a * 180) / PI;
      if (gr > 13) {
        const c = { s: i, l, a: gr * g };
        T.curves.push(c);
        T.notes.push({
          s: i,
          l,
          a: gr * g,
          r: 1 / (0.6 * pk + (0.4 * a) / max(l, 1)),
        });
      }
      i = e + 1;
    }
  if (RE) {
    /* el trazado es el real; encima va lo que hace rally a un tramo: saltos, crestas, baches, lomas y un vado, siempre donde hay espacio para caer */
    const MT = PISTA.moto,
      M = MT ? MIXM[tema] : TEMAS[tema].mix,
      ok = (a, l) => {
        let t = 0;
        for (let i = a; i < a + l; i++) {
          const k = abs(T.K[i]);
          if (k > 0.026) return false;
          t += k;
        }
        return t / l < 0.012;
      },
      caida = (a, l, m) => {
        for (let i = a; i < a + l; i++) if (abs(T.K[i]) > m) return true;
        return false;
      };
    let q = (re + 40) % M.length,
      u = 150,
      vd = 0,
      sj = 0,
      us = -200;
    while (u < n - 250) {
      let f =
        sj < 7 &&
        u - us > (TEMAS[tema].liso ? 520 : 235) &&
        ok(u, 70) &&
        !caida(u + 50, 46, 0.022)
          ? sj % 3 === 1 &&
            !TEMAS[tema].liso &&
            u + 170 < n - 250 &&
            ok(u, 100) &&
            !caida(u + 92, 46, 0.022)
            ? "doble"
            : "salto"
          : null;
      if (f) {
        sj++;
        us = u;
      }
      for (let z = 0; z < M.length && !f; z++) {
        const c = M[(q + z) % M.length];
        if ((c === "vado" && vd) || (c === "doble" && !ok(u, 100))) continue;
        if (
          ok(u, LARGO[c] - (c === "ondas" || c === "dubis" ? 4 : 6)) &&
          !(c === "lomas" && caida(u + 60, 45, 0.03)) &&
          !((c === "rampa" || c === "mesa") && caida(u + 34, 34, 0.027)) &&
          !(c === "cresta" && caida(u + 36, 50, 0.03))
        ) {
          f = c;
          q += z + 1;
        }
      }
      if (!f) {
        u += 4;
        continue;
      }
      for (let i = 0; i < LARGO[f]; i++) {
        T.bump[u + i] = (MT ? obstM : obst)(f, i);
        if (f === "vado")
          T.hole[u + i] = 1.05 * ss(12, 25, i) * (1 - ss(37, 50, i));
      }
      T.notes.push({ s: u + 10, f });
      if (MT && LABM[f]) for (const l of LABM[f]) T.lips.push({ s: u + l, f });
      else if (f === "cresta" || f === "salto" || f === "rampa" || f === "mesa")
        T.lips.push({ s: u + 33, f });
      if (f === "doble" && !MT) T.lips.push({ s: u + 29, f }, { s: u + 79, f });
      if (f === "vado") {
        T.lag = u + 31;
        vd = 1;
      }
      u += LARGO[f] + (f === "salto" || f === "doble" ? 70 : 62);
    }
    T.notes.sort((a, b) => a.s - b.s);
  }
  T.X = [0];
  T.Z = [0];
  T.H = [0];
  for (let i = 1; i < n; i++) {
    T.H[i] = T.H[i - 1] + T.K[i];
    T.X[i] = T.X[i - 1] + sin(T.H[i]);
    T.Z[i] = T.Z[i - 1] + cos(T.H[i]);
  }
  return T;
}
