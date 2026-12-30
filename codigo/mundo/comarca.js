import * as T from 'three';
import { band, inst } from './bandas.js';
import { malla } from './letreros.js';
import { bushG, rockG, treeGeo, tuftG } from './plantas.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, cos, floor, hsh, lerp, max, min, sin, ss, vn } from '../nucleo/mate.js';
import {
  START,
  ST,
  Y,
  at,
  base,
  bosque,
  enPueblo,
  hole,
  llanos,
  near,
  obstacles,
  place,
  rios,
  surf,
} from '../pistas/pista.js';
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
const enClaros = (n) => (ST.claro || [[0.05, 0.95]]).map(([a, b]) => [floor(a * n) + 14, floor(b * n) - 14]);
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
const pone = (used, libre, s, d, q) => {
  const w = place(s, d),
    n = near(w.x, w.z);
  if (abs(abs(n.d) - abs(d)) > 3 || at(hole, n.s) > 0 || enPueblo(s, 10) || !libre(w.x, w.z, q)) return null;
  used.push({ x: w.x, z: w.z, r: q });
  return { x: w.x, z: w.z, y: Y(w.x, w.z), ry: w.h, s: n.s };
};
const choca = (w, s, rr, alto, k = 'casa') => obstacles.push({ x: w.x, z: w.z, s, y: w.y, rr, alto, k });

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
  inst(bushG[1], M.hoja, C, false, true, 135);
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
    pl(-39, -27, 78, 54, 0.42, col(0xa58a63));
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const x = -38 + i * 15.4,
          z = -26 + j * 13.2;
        pl(x, z, 14.2, 12, 0.47, TO[floor(hsh(i + q.x, j) * 6)]);
        if (hsh(i, j + 9) < 0.45)
          for (let k = 0; k < 3; k++)
            sal.push({ x: q.x + x + 2 + k * 4.4, y: q.y + 0.4, z: q.z + z + 1.2, k: 0.8 + r() * 0.7, ry: r() * 6 });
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
  inst(tuftG, M.yerba, P, false, true, 130, 50);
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
/* ───────── alrededor de los circuitos de moto ───────── */
const monta = (P, x, z, ry, mx = 300) => {
  const m = new T.Mesh(merge(P), M.world);
  m.position.set(x, Y(x, z), z);
  m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  band(m, 0, 0, mx);
  return m;
};
export const alrededor = (r, used, libre) => {
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (let s = 0; s < EST.N; s += 9) {
    const w = place(s, 0);
    x0 = min(x0, w.x);
    x1 = max(x1, w.x);
    z0 = min(z0, w.z);
    z1 = max(z1, w.z);
  }
  /* un sitio libre a no menos de `q` metros del camino */
  const sitio = (q, radio, f = 34) => {
    for (let k = 0; k < 60; k++) {
      const x = x0 - f + r() * (x1 - x0 + 2 * f),
        z = z0 - f + r() * (z1 - z0 + 2 * f),
        n = near(x, z);
      if (abs(n.d) < q || abs(n.d) > 70 || !libre(x, z, radio)) continue;
      used.push({ x, z, r: radio });
      return { x, z, y: Y(x, z), s: n.s, ry: r() * 6.3 };
    }
    return null;
  };
  const varios = (n, q, radio, f) => {
    for (let i = 0; i < n; i++) {
      const w = sitio(q, radio);
      if (w) f(w, i);
    }
  };
  if (ST.mx === 1) {
    // El Rodeo: finca de Constanza con sus naves y un establo
    const N = [];
    varios(6, 24, 12, (w) => {
      for (const q of [-1, 0, 1]) {
        const x = w.x - cos(w.ry) * q * 6.1,
          z = w.z + sin(w.ry) * q * 6.1;
        N.push({ x, y: Y(x, z) - 0.15, z, ry: w.ry });
        for (const u of [-6.5, 0, 6.5]) choca({ x: x + sin(w.ry) * u, z: z + cos(w.ry) * u, y: w.y }, w.s, 3, 3.4);
      }
    });
    inst(NAVE(), M.plain, N, true, true, 300);
    varios(2, 22, 9, (w) => {
      const P = [
        { g: box(12, 3.4, 8, 0, 1.6, 0), c: 0x9c3b2c },
        { g: box(12.6, 0.14, 5, 0, 4.5, 2.1, 0.5), c: 0xa9b0b0 },
        { g: box(12.6, 0.14, 5, 0, 4.5, -2.1, -0.5), c: 0xa9b0b0 },
        { g: box(3.2, 2.8, 0.1, 0, 1.35, 4.02), c: 0xf0ece0 },
      ];
      for (let i = 0; i < 12; i++)
        P.push({
          g: box(1.7, 0.75, 0.85, 8 + (i % 3) * 0.9, 0.35 + floor(i / 6) * 0.75, -3 + (i % 6) * 1.1, 0, PI / 2),
          c: 0xd2a544,
        });
      monta(P, w.x, w.z, w.ry);
      choca(w, w.s, 6, 5);
    });
  } else if (ST.mx === 2) {
    // La Cantera: pilas de árido, bancos de roca y maquinaria
    const G = [];
    varios(16, 17, 6, (w) => {
      const k = 2.2 + r() * 2.6;
      G.push({
        x: w.x,
        y: w.y - 0.3,
        z: w.z,
        sx: k * 1.25,
        sy: k * 0.8,
        sz: k * 1.25,
        ry: w.ry,
        c: mix(0xc9b58c, 0x9f927c, r()),
      });
      choca(w, w.s, k * 0.95, k * 0.7, 'piedra');
    });
    inst(
      merge([{ g: jig(new T.ConeGeometry(1, 1.2, 12, 3), 0.1, 4).translate(0, 0.55, 0), c: 0xffffff }]),
      M.world,
      G,
      true,
      true,
      320,
    );
    varios(5, 24, 11, (w, i) => {
      const P = [];
      for (let k = 0; k < 3; k++)
        P.push({
          g: jig(new T.BoxGeometry(18 - k * 4, 3.4, 9 - k * 2.4, 5, 1, 3), 0.9, i * 5 + k).translate(
            0,
            1 + k * 3.2,
            -k * 1.4,
          ),
          c: mix(0xb59a6c, 0x8d7a5c, k / 3),
        });
      monta(P, w.x, w.z, w.ry, 340);
      for (const u of [-5, 0, 5])
        choca({ x: w.x + cos(w.ry) * u, z: w.z - sin(w.ry) * u, y: w.y }, w.s, 4.2, 6, 'piedra');
    });
    varios(2, 17, 5, (w) => {
      const am = 0xe0a31c,
        P = [
          { g: box(3, 0.9, 3.6, 0, 1.4, 0), c: am },
          { g: box(1.2, 1.4, 1.5, -0.7, 2.5, 0.8), c: 0x2a3238 },
          { g: box(0.45, 0.45, 4.4, 0.6, 3, 2.8, -0.55), c: am },
          { g: box(0.35, 0.35, 3, 0.6, 3, 5.4, 0.8), c: am },
          { g: box(1.1, 0.8, 0.8, 0.6, 1.8, 6.3), c: 0x4a4e50 },
        ];
      for (const e of [-1.2, 1.2]) P.push({ g: box(0.7, 0.95, 4, e, 0.45, 0), c: 0x24282a });
      monta(P, w.x, w.z, w.ry);
      choca(w, w.s, 2.4, 4);
    });
  } else if (ST.mx === 3) {
    // Bajo Yaque: el río pasa junto al circuito, con plátanos y bambú en la orilla
    const mat = std({
        color: 0xffffff,
        roughness: 0.15,
        side: T.DoubleSide,
        envMap: EST.env,
        envMapIntensity: 0.6,
        transparent: true,
        opacity: 0.86,
      }),
      p = [],
      c = [],
      ix = [],
      k0 = col(0x55694a),
      R = [];
    const xr = x1 + (ST.esp ? 0 : 30),
      sg = ST.esp ? -1 : 1,
      X0 = ST.esp ? x0 - 30 : xr;
    for (let i = 0; i <= 60; i++) {
      const z = z0 - 60 + ((z1 - z0 + 120) * i) / 60,
        x = X0 + sg * (6 * sin(z * 0.03) + 3);
      let y = 1e9;
      for (const e of [-8, 0, 8]) y = min(y, Y(x + e, z) + 0.15);
      p.push(x - 8, y, z, x + 8, y, z);
      c.push(k0.r, k0.g, k0.b, k0.r, k0.g, k0.b);
      if (i) ix.push(i * 2, i * 2 + 1, i * 2 - 1, i * 2, i * 2 - 1, i * 2 - 2);
      used.push({ x, z, r: 9 });
      for (let q = 0; q < 4; q++) {
        const a = x + (r() < 0.5 ? -1 : 1) * (7 + r() * 3),
          b = z + r() * 4;
        R.push({
          x: a,
          y: Y(a, b) + 0.1,
          z: b,
          k: 0.25 + r() ** 2 * 0.9,
          ry: r() * 6,
          c: mix(0x7f7d76, 0xa8a49a, r()),
        });
      }
    }
    band(malla(p, c, null, ix, mat), 0, 0);
    inst(rockG[2], M.world, R, true, true, 200);
    const B = [];
    varios(60, 15, 1.5, (w) => B.push({ ...w, k: 1 + r() * 0.5 }));
    inst(treeGeo.platano[0][0], M.tree, B, true, false, 240);
  } else if (ST.mx === 4) {
    // Cerro Gordo: antena en la cumbre, reses y corral
    const w = { x: (ST.esp ? -1 : 1) * 60, z: 142 },
      P = [];
    if (abs(near(w.x, w.z).d) > 9) {
      for (let k = 0; k < 9; k++) {
        const a = 1.5 - k * 0.15,
          b = a - 0.15;
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          P.push(
            { g: cyl([x * a, k * 3, z * a], [x * b, k * 3 + 3, z * b], 0.07, 0.07, 4), c: k % 2 ? 0xf0f0ec : 0xd8321f },
            { g: cyl([x * a, k * 3, z * a], [z * b, k * 3 + 3, -x * b], 0.035, 0.035, 3), c: 0xc4c8ca },
          );
      }
      monta(P, w.x, w.z, 0.4, 500);
      choca({ ...w, y: Y(w.x, w.z) }, near(w.x, w.z).s, 1.9, 20);
      used.push({ ...w, r: 3 });
    }
    const V = [];
    varios(22, 16, 1.6, (q) => {
      V.push({ ...q, k: 0.95 + r() * 0.15, c: [0xf2ede2, 0x8a5a38, 0xffffff, 0x3a2f28][floor(r() * 4)] });
      choca(q, q.s, 0.8, 1.4, 'poste');
    });
    const Q = [
      { g: box(0.62, 0.72, 1.6, 0, 1.05, 0), c: 0xffffff },
      { g: box(0.34, 0.42, 0.55, 0, 1.35, 1.0, 0.4), c: 0xffffff },
      { g: box(0.62, 0.06, 0.08, 0, 1.56, 0.95), c: 0xb9b09a },
    ];
    for (const x of [-0.2, 0.2])
      for (const z of [-0.6, 0.6]) Q.push({ g: box(0.15, 0.75, 0.15, x, 0.36, z), c: 0xdddddd });
    inst(merge(Q), M.world, V, true, true, 180);
  } else {
    // La Nevera: sabana de pajón y la pirámide al fondo
    const P = [];
    for (let i = 0; i < 1900; i++) {
      const x = x0 - 30 + r() * (x1 - x0 + 60),
        z = z0 - 30 + r() * (z1 - z0 + 60);
      if (abs(near(x, z).d) < 9.5 || vn(x * 0.07, z * 0.07) < 0.3) continue;
      const k = 1.3 + r();
      P.push({ x, y: Y(x, z) - 0.05, z, sx: k, sy: k * 1.5, sz: k, ry: r() * 6, c: mix(0xa8a37a, 0xd8d6b4, r()) });
    }
    inst(tuftG, M.yerba, P, false, true, 130, 50);
    varios(1, 26, 9, (w) => {
      piramide(w);
    });
  }
};
const HACE = { constanza, casabito, jarabacoa, bani, vallenuevo };
export const comarca = (r, used, libre) => HACE[ST.reg] && HACE[ST.reg](r, used, libre);

/* ───────── agua que cruza: ríos con puente y vados ───────── */
export const agua = (mat) => {
  const PU = [];
  for (const q of rios) {
    const p = [],
      ix = [],
      D = [];
    for (let d = -112; d <= 112; d += 4) D.push(d);
    let alt = D.map((d) => {
      const w = place(q.s, d);
      return abs(d) < 8 ? null : Y(w.x, w.z);
    });
    const c0 = q.vado ? at(base, q.s) - 0.72 : null,
      k0 = alt.findIndex((v) => v == null),
      k1 = alt.length - 1 - [...alt].reverse().findIndex((v) => v == null);
    alt = alt.map((v, i) =>
      v == null ? (c0 ?? lerp(alt[k0 - 1], alt[k1 + 1], (i - k0 + 1) / (k1 - k0 + 2))) : v + q.h * 0.3,
    );
    if (c0 != null) alt = alt.map((v, i) => lerp(c0, v, ss(8, 40, abs(D[i]))));
    // el agua no trepa: desde el camino hacia fuera sube como mucho un 4 %; si la ladera sube más, el río nace de ella
    {
      const m = floor(D.length / 2);
      for (let i = m + 1; i < alt.length; i++) alt[i] = min(alt[i], alt[i - 1] + 0.16);
      for (let i = m - 1; i >= 0; i--) alt[i] = min(alt[i], alt[i + 1] + 0.16);
    }
    D.forEach((d, i) => {
      const y = (alt[max(0, i - 1)] + alt[i] + alt[min(D.length - 1, i + 1)]) / 3;
      for (const e of [-1, -0.33, 0.33, 1]) {
        const w = place(q.s + e * q.w * (0.95 + 0.12 * sin(d * 0.21 + e)), d);
        p.push(w.x, y + 0.03 * sin(d * 1.7 + e * 5), w.z);
      }
      if (i)
        for (let j = 1; j < 4; j++) {
          const m = i * 4 + j;
          ix.push(m, m - 4, m - 1, m - 1, m - 4, m - 5);
        }
    });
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
