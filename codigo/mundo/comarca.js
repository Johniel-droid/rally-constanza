import * as T from 'three';
import { band, inst } from './bandas.js';
import { malla } from './letreros.js';
import { bushG, rockG, treeGeo, tuftG } from './plantas.js';
import { EST } from '../nucleo/estado.js';
import { clamp, PI, abs, cos, floor, hsh, lerp, max, min, sin, ss, vn } from '../nucleo/mate.js';
import { START, ST, Y, at, base, bosque, enPueblo, hole, llanos, near, place, rios, surf } from '../pistas/pista.js';
import { choca, enClaros, pone } from './sitio.js';
import { TIERRAS } from './tierras.js';
import { col, mix } from '../render/escena.js';
import { box, cyl, jig, merge, std } from '../render/geometria.js';
import { M } from '../render/materiales.js';

/* ═════════ LA COMARCA ═════════
   Lo que hace que cada tramo sea ese lugar y no otro. Constanza: hortalizas en surcos, invernaderos y túneles.
   Casabito: bosque nublado, ermita y derrumbes. Jarabacoa: cafetales bajo sombra de plátano, secaderos y río.
   Baní: salinas y dunas. Valle Nuevo: sabana de pajón, la pirámide y la caseta del parque.
   Todo va en tandas o en mallas de 120 m, para no gastar llamadas de dibujo. */
const SURCO = [
  [0x6fa51f, 0x93c22e], // lechuga
  [0x2f7a3a, 0x4c9640], // ajo y cebolla
  [0x2f5f1c, 0x477a24], // papa
  [0x7a3550, 0x93466a], // lechuga morada
  [0x2f6e28, 0xa8322a], // fresa
  [0xd99a1c, 0xe8b92c], // flores
];
/* bancales sembrados que siguen el terreno */
const surcos = (used, libre, tipos) => {
  const tierra = col(0x5b3a25),
    tierra2 = col(0x74492d);
  let k = 0;
  for (const [a, b] of enClaros(EST.N))
    for (let s0 = a; s0 < b; s0 += 112) {
      const p = [],
        c = [],
        ix = [];
      for (const e of [-1, 1])
        for (let s = s0; s < min(b, s0 + 112) - 20; s += 28) {
          if (hsh(s, e + 5) < 0.22 || enPueblo(s + 12, 14) || rios.some((q) => abs(q.s - s - 12) < 42)) continue;
          const d0 = 9.6,
            fil = 8,
            w0 = place(s + 12, e * 17);
          if (abs(abs(near(w0.x, w0.z).d) - 17) > 3 || !libre(w0.x, w0.z, 7)) continue;
          let mal = false;
          const b0 = p.length / 3,
            t = tipos[k++ % tipos.length].map(col),
            Q = fil * 3 + 1,
            Pn = [];
          for (let i = 0; i <= 12 && !mal; i++)
            for (let j = 0; j < Q; j++) {
              const w = place(s + i * 2, e * (d0 + j * 0.64)),
                g = near(w.x, w.z);
              if (abs(g.i - s - i * 2) > 16 || at(hole, g.s) > 0) {
                mal = true;
                break;
              }
              Pn.push(w.x, Y(w.x, w.z) + (j % 3 ? 0.34 + 0.12 * hsh(i * 3 + k, j) : 0.02), w.z);
            }
          if (mal) continue;
          p.push(...Pn);
          for (let i = 0; i <= 12; i++)
            for (let j = 0; j < Q; j++) {
              const q =
                j % 2 ? t[0].clone().lerp(t[1], hsh(i + k * 7, j)) : tierra.clone().lerp(tierra2, hsh(i, j + k));
              c.push(q.r, q.g, q.b);
              if (i && j) {
                const m = b0 + i * Q + j;
                e > 0
                  ? ix.push(m, m - 1, m - Q, m - 1, m - Q - 1, m - Q)
                  : ix.push(m, m - Q, m - 1, m - 1, m - Q, m - Q - 1);
              }
            }
          for (const u of [5, 19]) {
            const w = place(s + u, e * 17);
            used.push({ x: w.x, z: w.z, r: 8.5 });
          }
        }
      if (ix.length) band(malla(p, c, null, ix, M.plain), 0, 0, 260);
    }
};
/* nave de invernadero: plástico sobre arcos */
const NAVE = () => {
  const V = [{ g: new T.CylinderGeometry(3, 3, 19, 12, 1, true, -PI / 2, PI).rotateX(-PI / 2), c: 0xeef3ee }];
  for (let j = 0; j < 7; j++)
    V.push({ g: new T.TorusGeometry(3.03, 0.055, 4, 12, PI).translate(0, 0, -9 + j * 3), c: 0xa3adad });
  for (const e of [-1, 1])
    V.push(
      { g: new T.CircleGeometry(3, 12, 0, PI).rotateY(e > 0 ? 0 : PI).translate(0, 0, e * 9.5), c: 0xcfdcd6 },
      { g: box(1.5, 2, 0.08, 0, 1, e * 9.54), c: 0x6e7a78 },
    );
  return merge(V);
};
const constanza = (r, used, libre) => {
  // invernaderos: naves de plástico blanco sobre arcos, de tres en tres
  const N = [],
    cajas = [],
    tun = [];
  const [, [a, b]] = [0, enClaros(EST.N).pop()];
  for (let s = a, k = 0; s < b; s += 47, k++) {
    const e = k % 2 ? 1 : -1,
      w = pone(used, libre, s, e * 24, 12.5);
    if (!w) continue;
    for (const q of [-1, 0, 1]) {
      const x = w.x - cos(w.ry) * q * 6.1 * e,
        z = w.z + sin(w.ry) * q * 6.1 * e;
      N.push({ x, y: Y(x, z) - 0.15, z, ry: w.ry, c: k % 3 ? 0xffffff : 0xe3ebe6 });
      for (const u of [-6.5, 0, 6.5]) choca({ x: x + sin(w.ry) * u, z: z + cos(w.ry) * u, y: w.y }, w.s + u, 3, 3.4);
    }
    const c = place(s + 13, e * 11.5);
    for (let i = 0; i < 7; i++)
      cajas.push({
        x: c.x + (r() - 0.5) * 2.2,
        y: Y(c.x, c.z) + 0.18 + 0.36 * (i % 3),
        z: c.z + (r() - 0.5) * 2.2,
        ry: r() * 6,
        c: [0xd8772a, 0x3f8a4a, 0xc93a2e][i % 3],
      });
  }
  inst(NAVE(), M.plain, N, true, true, 300);
  inst(merge([{ g: box(0.62, 0.34, 0.42), c: 0xffffff }]), M.world, cajas, true, true, 110);
  // túneles bajos sobre los surcos
  for (let s = a + 22, k = 0; s < b; s += 47, k++) {
    const e = k % 2 ? 1 : -1;
    for (let i = 0; i < 5; i++) {
      const w = pone(used, libre, s, e * (10.6 + i * 1.7), 0.6);
      if (w) tun.push({ x: w.x, y: w.y, z: w.z, ry: w.ry });
    }
  }
  inst(
    merge([{ g: new T.CylinderGeometry(0.55, 0.55, 13, 8, 1, true, -PI / 2, PI).rotateX(-PI / 2), c: 0xf1f4f0 }]),
    M.plain,
    tun,
    false,
    true,
    180,
  );
  surcos(used, libre, SURCO);
};
const casabito = (r, used, libre) => {
  // la ermita donde los viajeros paran a pedir protección en la carretera
  for (let s = floor(EST.N * 0.47); s < EST.N * 0.6; s += 9) {
    const w = pone(used, libre, s, 15.5, 6);
    if (!w) continue;
    const P = [
      { g: box(4.4, 3.4, 5.4, 0, 1.4, 0), c: 0xf6f3ea },
      {
        g: new T.CylinderGeometry(0.01, 3.1, 1.7, 4, 1)
          .rotateY(PI / 4)
          .scale(1.12, 1, 1.35)
          .translate(0, 3.9, 0),
        c: 0x3f7fb0,
      },
      { g: box(1.2, 4.9, 1.2, 0, 2.2, 3), c: 0xf6f3ea },
      { g: new T.ConeGeometry(0.95, 1.3, 4).rotateY(PI / 4).translate(0, 5.3, 3), c: 0x3f7fb0 },
      { g: box(0.1, 1, 0.1, 0, 6.3, 3), c: 0xf6f3ea },
      { g: box(0.55, 0.1, 0.1, 0, 6.45, 3), c: 0xf6f3ea },
      { g: box(0.8, 1.7, 0.1, 0, 0.7, 3.62), c: 0x4a2f1f },
      { g: box(5.4, 0.3, 8, 0, -0.1, 0.6), c: 0x9a958a },
    ];
    const m = new T.Mesh(merge(P), M.world);
    m.position.set(w.x, w.y, w.z);
    m.rotation.y = w.ry + PI / 2 + PI;
    m.castShadow = m.receiveShadow = true;
    band(m, 0, 0, 260);
    choca(w, w.s, 3.2, 4);
    break;
  }
  // derrumbe reparado: piedra suelta al pie del corte y gaviones
  const R = [],
    G = [];
  for (let s = floor(EST.N * 0.6); s < EST.N * 0.72; s += 1.6) {
    if (enPueblo(s, 4)) continue;
    const e = vn(s * 0.02, 9) > 0.5 ? 1 : -1,
      d = e * (6.3 + r() * 3.2),
      w = place(s, d);
    if (abs(near(w.x, w.z).i - s) > 8) continue;
    const k = 0.18 + r() ** 2 * 0.75;
    R.push({ x: w.x, y: Y(w.x, w.z) + k * 0.25, z: w.z, k, ry: r() * 6, rx: r(), c: mix(0x8f8578, 0xb5a892, r()) });
    if (k > 0.55) choca({ x: w.x, z: w.z, y: Y(w.x, w.z) }, s, k * 0.8, k, 'piedra');
    if (floor(s) % 4 === 0) {
      const g = place(s, -e * 6.2);
      G.push({ x: g.x, y: Y(g.x, g.z) + 0.25, z: g.z, ry: g.h, c: mix(0x9d9a92, 0x85827a, r()) });
    }
  }
  inst(rockG[1], M.world, R, true, true, 170);
  inst(merge([{ g: jig(new T.BoxGeometry(0.9, 0.95, 2.1, 2, 2, 4), 0.09), c: 0xffffff }]), M.world, G, true, true, 170);
};
const jarabacoa = (r, used, libre) => {
  // cafetal: hileras de cafetos bajo la sombra de los plátanos
  const C = [],
    B = [];
  for (const [a, b] of enClaros(EST.N))
    for (const e of [-1, 1])
      for (let s = a; s < b && C.length < 1700; s += 1.9) {
        if (vn(s * 0.012 + e * 5, 3.5) < 0.36 || enPueblo(s, 8) || rios.some((q) => abs(q.s - s) < 30)) continue;
        for (let j = 0; j < 6; j++) {
          const d = 8.8 + j * 2.5,
            w = place(s + (j % 2) * 0.9, e * d),
            n = near(w.x, w.z);
          if (abs(abs(n.d) - d) > 1.2 || !libre(w.x, w.z, 0.3)) continue;
          const y = Y(w.x, w.z);
          C.push({
            x: w.x,
            y: y - 0.1,
            z: w.z,
            sx: 0.85,
            sy: 1.25 + r() * 0.5,
            sz: 0.85,
            ry: r() * 6,
            c: r() < 0.13 ? 0x8a4a2a : mix(0x2f5a24, 0x4a7a30, r()),
          });
          if (j % 3 === 1 && r() < 0.17) B.push({ x: w.x, y: y - 0.1, z: w.z, ry: r() * 6, k: 1.1 + r() * 0.4 });
        }
      }
  inst(bushG[1], M.hoja, Object.assign(C, { adorno: true }), false, true, 135);
  inst(treeGeo.platano[0][0], M.tree, B, true, false, 240);
  // secaderos: patio de cemento con el grano al sol y su enramada
  for (const f of [0.24, 0.68]) {
    for (let s = floor(EST.N * f); s < EST.N * (f + 0.1); s += 11) {
      const w = pone(used, () => true, s, 17, 9);
      if (!w) continue;
      const P = [
        { g: box(13, 0.35, 9, 0, 0.05, 0), c: 0xb9b4a8 },
        { g: box(5.4, 0.08, 7.6, -3, 0.25, 0), c: 0x7a4a2c },
        { g: box(4.6, 0.08, 7.6, 2.7, 0.25, 0), c: 0xb08a55 },
        { g: box(6, 0.12, 4.2, 0, 3, -6.6, 0.16), c: 0x9aa3a6 },
      ];
      for (const x of [-2.7, 2.7])
        for (const z of [-8.3, -4.9]) P.push({ g: cyl([x, -0.5, z], [x, 3, z], 0.08, 0.08, 5), c: 0x6b4a30 });
      const m = new T.Mesh(merge(P), M.world);
      m.position.set(w.x, w.y, w.z);
      m.rotation.y = w.ry + PI / 2;
      m.castShadow = m.receiveShadow = true;
      band(m, 0, 0, 230);
      break;
    }
  }
};
const bani = (r, used) => {
  if (!llanos.length) return;
  // salinas: charcas de poca agua, cada una con su punto de sal, separadas por muritos
  const mat = std({ roughness: 0.22, side: T.DoubleSide, envMap: EST.env, envMapIntensity: 0.7 }),
    TO = [0xe9e4dc, 0xd7a3a0, 0xb9c9c6, 0x8fb7b6, 0xe2c4b8, 0xf4f1ea].map(col),
    sal = [];
  for (const q of llanos) {
    for (const u of [-28, 0, 28]) used.push({ x: q.x + u, z: q.z, r: 27 });
    const p = [],
      c = [],
      ix = [],
      pl = (x, z, w, h, y, k) => {
        const b = p.length / 3;
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          p.push(q.x + x + u * w, q.y + y, q.z + z + v * h);
          c.push(k.r, k.g, k.b);
        }
        ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      };
    pl(-39, -27, 78, 54, 0.05, col(0xa58a63));
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const x = -38 + i * 15.4,
          z = -26 + j * 13.2;
        pl(x, z, 14.2, 12, 0.09, TO[floor(hsh(i + q.x, j) * 6)]);
        if (hsh(i, j + 9) < 0.45)
          for (let k = 0; k < 3; k++)
            sal.push({ x: q.x + x + 2 + k * 4.4, y: q.y + 0.03, z: q.z + z + 1.2, k: 0.8 + r() * 0.7, ry: r() * 6 });
      }
    band(malla(p, c, null, ix, mat), 0, 0);
  }
  inst(
    merge([{ g: jig(new T.ConeGeometry(1, 1.15, 9), 0.12, 2).translate(0, 0.5, 0), c: 0xffffff }]),
    M.world,
    sal,
    true,
    true,
    320,
  );
};
/* la pirámide de Valle Nuevo: cuatro gajos de piedra separados por un paso en cruz */
const piramide = (w) => {
  const q = [{ g: box(12, 0.8, 12, 0, 0, 0), c: 0x7a828a }];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      for (let k = 0; k < 6; k++)
        q.push({
          g: jig(box(4 - k * 0.6, 1.35, 4 - k * 0.6, x * (2.75 - k * 0.3), 1 + k * 1.3, z * (2.75 - k * 0.3)), 0.12, k),
          c: k % 2 ? 0x8d959b : 0x7d858c,
        });
  const m = new T.Mesh(merge(q), M.world);
  m.position.set(w.x, w.y, w.z);
  m.rotation.y = w.ry;
  m.castShadow = m.receiveShadow = true;
  band(m, 0, 0, 300);
  for (const x of [-3, 3]) for (const z of [-3, 3]) choca({ x: w.x + x, z: w.z + z, y: w.y }, w.s + z, 2.6, 6);
};
const vallenuevo = (r, used, libre) => {
  // sabana de pajón: macollas altas y doradas hasta donde alcanza la vista
  const P = [];
  for (const [a, b] of enClaros(EST.N))
    for (let i = 0; i < 2300; i++) {
      const s = a + r() * (b - a),
        d = (r() < 0.5 ? -1 : 1) * (5.4 + r() ** 1.35 * 40),
        w = place(s, d),
        n = near(w.x, w.z);
      if (abs(n.d) < 5.2 || at(hole, s) > 0 || vn(w.x * 0.07, w.z * 0.07) < 0.24) continue;
      const k = 1.3 + r() * 1.1;
      P.push({
        x: w.x,
        y: Y(w.x, w.z) - 0.05,
        z: w.z,
        sx: k,
        sy: k * 1.5,
        sz: k,
        ry: r() * 6,
        c: mix(0xa8a37a, 0xd8d6b4, r()),
      });
    }
  inst(tuftG, M.yerba, Object.assign(P, { adorno: true }), false, true, 130, 50);
  // la pirámide, donde se cruzaban los límites de Constanza y San José de Ocoa: una sola
  for (let s = floor(EST.N * 0.56); s < EST.N * 0.72; s += 8) {
    const w = pone(used, () => true, s, 23, 9);
    if (!w) continue;
    piramide(w);
    break;
  }
  // caseta del parque
  for (let s = floor(EST.N * 0.42); s < EST.N * 0.54; s += 8) {
    const w = pone(used, () => true, s, -13, 4.5);
    if (!w) continue;
    const q = [
      { g: box(4.6, 2.7, 3.8, 0, 1.2, 0), c: 0xe9e4d2 },
      { g: box(4.7, 0.9, 3.9, 0, 0.3, 0), c: 0x3d6b45 },
      { g: box(5.6, 0.12, 2.6, 0, 3, 1.05, 0.42), c: 0x4a5a50 },
      { g: box(5.6, 0.12, 2.6, 0, 3, -1.05, -0.42), c: 0x4a5a50 },
      { g: box(0.9, 1.9, 0.1, 1, 0.95, 1.95), c: 0x4a2f1f },
      { g: box(1, 0.9, 0.1, -1.1, 1.6, 1.95), c: 0x33505a },
    ];
    const m = new T.Mesh(merge(q), M.world);
    m.position.set(w.x, w.y, w.z);
    m.rotation.y = w.ry + PI / 2;
    m.castShadow = m.receiveShadow = true;
    band(m, 0, 0, 220);
    choca(w, w.s, 2.6, 3);
    break;
  }
};
const HACE = {
  constanza,
  casabito,
  jarabacoa,
  bani,
  vallenuevo,
  ...TIERRAS,
  platon: (...a) => (jarabacoa(...a), TIERRAS.barahona(...a)),
};
export const comarca = (r, used, libre) => HACE[ST.reg] && HACE[ST.reg](r, used, libre);

/* ───────── agua que cruza: ríos con puente y vados ───────── */
/* La lámina de agua se acuesta en el cauce: en cada corte se mira el terreno de orilla a orilla, el nivel queda siempre
   por debajo de la orilla más baja y los bordes se meten bajo tierra. Donde no hay cauce que la aguante, el agua se acaba. */
const LADO = 24; // metros que se miran a cada lado del centro
const lamina = (q) => {
  const D = [];
  for (let d = -112; d < -40; d += 4) D.push(d);
  for (let d = -40; d <= 40; d += 2) D.push(d);
  for (let d = 44; d <= 112; d += 4) D.push(d);
  // con puente, el agua pasa por debajo: nunca a menos de 90 cm del camino
  let techo = 1e9;
  if (!q.vado) for (let u = -13; u <= 13; u++) techo = min(techo, surf(q.s + u, 0) - 0.9);
  const c0 = q.vado ? at(base, q.s) - 0.72 : null,
    corte = D.map((d) => {
      if (!q.vado && abs(d) < 8) return null; // ahí está el puente
      const T = [];
      for (let u = -LADO; u <= LADO; u++) {
        const w = place(q.s + u, d);
        T.push(Y(w.x, w.z));
      }
      let b = LADO;
      for (let u = LADO - 7; u <= LADO + 7; u++) if (T[u] < T[b]) b = u;
      const tope = min(max(...T.slice(0, b + 1)) - 0.06, max(...T.slice(b)) - 0.06, abs(d) < 40 ? techo : 1e9),
        k = q.vado ? ss(8, 30, abs(d)) : 1;
      return { T, b, tope, L: min(tope, lerp(c0 ?? 0, T[b] + q.h * 0.3, k)) };
    }),
    m = floor(D.length / 2);
  // del camino hacia fuera: no trepa más de un 4 % y, donde el cauce se pierde, se acaba
  for (const e of [1, -1]) {
    let L = 1e9,
      seco = false;
    for (let i = m; i >= 0 && i < D.length; i += e) {
      const c = corte[i];
      if (!c) continue;
      if (e < 0 && i === m) {
        L = c.L;
        continue;
      }
      c.L = min(c.L, L + 0.04 * abs(D[i] - D[i - e] || 2));
      if (seco || c.L < c.T[c.b] + 0.08) {
        c.seco = seco = true;
        continue;
      }
      L = c.L;
    }
  }
  // sin escalones de un corte al otro, y otra vez por debajo de la orilla
  const L1 = corte.map((c, i) => {
    if (!c || c.seco) return 0;
    const l = [corte[i - 1], c, corte[i + 1]].filter((x) => x && !x.seco);
    return min(c.tope, l.reduce((t, x) => t + x.L, 0) / l.length);
  });
  corte.forEach((c, i) => {
    if (!c || c.seco) return;
    c.L = max(L1[i], c.T[c.b] + 0.05);
    const orilla = (e) => {
      let u = c.b;
      while (u > 0 && u < 2 * LADO && c.T[u] < c.L) u += e;
      // un poco más, bajo tierra: el terreno que se dibuja es de triángulos grandes y no calza al centímetro
      while (u > 0 && u < 2 * LADO && c.T[u] < c.L + 0.3 && c.T[u + e] >= c.T[u]) u += e;
      return clamp(u + e * 0.5, 0, 2 * LADO) - LADO;
    };
    c.a = orilla(-1);
    c.z = orilla(1);
  });
  if (!q.vado) {
    // bajo el puente sigue derecha de un lado al otro
    const x = corte.findIndex((c) => !c),
      y = corte.length - 1 - [...corte].reverse().findIndex((c) => !c),
      A = corte[x - 1],
      B = corte[y + 1];
    for (let i = x; i <= y; i++) {
      const t = (i - x + 1) / (y - x + 2),
        [f, g] = [A.seco ? B : A, B.seco ? A : B];
      corte[i] = f.seco
        ? { seco: true }
        : { L: lerp(f.L, g.L, t), a: max(-12, lerp(f.a, g.a, t)), z: min(12, lerp(f.z, g.z, t)) };
    }
  }
  const p = [],
    ix = [];
  let antes = false;
  D.forEach((d, i) => {
    const c = corte[i],
      moja = !c.seco,
      punta = !moja && c.T && ((corte[i - 1] && !corte[i - 1].seco) || (corte[i + 1] && !corte[i + 1].seco));
    if (!moja && !punta) {
      antes = false;
      return;
    }
    const n = p.length / 3;
    for (let j = 0; j < 4; j++) {
      // donde se acaba, los cuatro puntos se juntan en el fondo, bajo tierra
      const u = punta ? c.b - LADO : lerp(c.a, c.z, [0, 0.34, 0.66, 1][j]),
        w = place(q.s + u, d);
      p.push(w.x, punta ? c.T[c.b] - 0.1 : c.L + (j % 3 ? 0.012 * sin(d * 1.7 + j * 5) : 0), w.z);
    }
    if (antes) for (let j = 1; j < 4; j++) ix.push(n + j, n + j - 4, n + j - 1, n + j - 1, n + j - 4, n + j - 5);
    antes = true;
  });
  return [p, ix];
};
export const agua = (mat) => {
  const PU = [];
  for (const q of rios) {
    const [p, ix] = lamina(q);
    const o = malla(p, null, null, ix, mat);
    o.receiveShadow = true;
    band(o, 0, 0);
    if (q.vado) continue;
    // puente: losa, barandas y estribos
    const w = place(q.s, 0),
      f = (place(q.s, 5.4).x - place(q.s, -5.4).x) ** 2 + (place(q.s, 5.4).z - place(q.s, -5.4).z) ** 2,
      an = Math.sqrt(f) / 2,
      ma = ST.reg === 'jarabacoa',
      c = ma ? 0x7a5636 : 0xb7b3a8,
      P = [
        { g: box(an * 2 + 0.7, 0.55, 26, 0, -0.42, 0), c: ma ? 0x5f4229 : 0x8f8b80 },
        ...[-10, 10].map((z) => ({ g: box(an * 2 + 0.2, 4.4, 1.4, 0, -2.8, z), c: 0x8a857a })),
      ];
    for (const e of [-1, 1]) {
      for (let z = -12.5; z <= 12.5; z += 2.5) P.push({ g: box(0.18, 1.15, 0.18, e * an, 0.4, z), c });
      for (const y of [0.45, 0.92]) P.push({ g: box(0.12, 0.16, 25.4, e * an, y, 0), c: ma ? c : 0xd9d5c8 });
    }
    PU.push([P, w, surf(q.s, 0) + 0.05, Math.atan((surf(q.s + 12, 0) - surf(q.s - 12, 0)) / 24)]);
  }
  for (const [P, w, y, pe] of PU) {
    const m = new T.Mesh(merge(P), M.world);
    m.position.set(w.x, y, w.z);
    m.rotation.set(-pe, w.h, 0, 'YXZ');
    m.castShadow = m.receiveShadow = true;
    band(m, 0, 0);
  }
  // cantos rodados en el cauce
  const R = [];
  for (const q of rios)
    for (let i = 0; i < 90; i++) {
      const d = (i % 2 ? 1 : -1) * (8 + (i * 1.1) ** 1.02),
        s = q.s + (hsh(i, 3) - 0.5) * q.w * 2.6,
        w = place(s, d),
        k = 0.2 + hsh(i, 8) ** 2 * 0.95;
      R.push({
        x: w.x,
        y: Y(w.x, w.z) + k * 0.2,
        z: w.z,
        k,
        ry: i,
        rx: hsh(i, 5),
        c: mix(0x7f7d76, 0xa8a49a, hsh(i, 6)),
      });
    }
  inst(rockG[2], M.world, R, true, true, 200);
};
export { bosque, START };
