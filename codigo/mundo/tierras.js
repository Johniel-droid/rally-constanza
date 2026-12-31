import * as T from 'three';
import { inst } from './bandas.js';
import { choca, monta, pone } from './sitio.js';
import { rockG, treeGeo } from './plantas.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, cos, floor, hsh, max, sin, vn } from '../nucleo/mate.js';
import { K, START, Y, at, enPueblo, hole, near, place, rios } from '../pistas/pista.js';
import { mix } from '../render/escena.js';
import { bola, box, cyl, jig, merge, pegar } from '../render/geometria.js';
import { M } from '../render/materiales.js';

/* ═════════ TIERRAS NUEVAS ═════════
   Zona Colonial: calles de piedra entre casas de color, una iglesia y la torre. Pinar Quemado: aserradero y pinos.
   Pedernales: tierra roja de bauxita, roca blanca y maquinaria de mina. Morquecho: cañaverales, vagones y el ingenio.
   Samaná: cocotales, ranchos de yagua y yolas. Barahona: puestos a la orilla y miradores sobre el mar.
   Y los cuatro circuitos de moto que van en esos lugares. */

/* ── ciudad ── */
const TINTA = [0xe9d3a2, 0xd98f5c, 0xe7e0d0, 0x8fb4b0, 0xd9b04f, 0xc98276, 0xb9c49a, 0xe3c1a4, 0x9db6cc];
const puerta = (o, x, y, w, h, z, c) => {
  o.push(
    { g: box(w + 0.34, h + 0.2, 0.1, x, y + h / 2 + 0.05, z), c: 0xe9e2d0 },
    { g: box(w, h, 0.14, x, y + h / 2, z), c },
  );
  o.push({ g: box(0.05, h, 0.17, x, y + h / 2, z), c: 0x2a1c14 });
};
/* frente de 8,6 m: paredes que toman el color de cada casa, y detalles que no */
const colonial = (alta, k) => {
  const H2 = alta ? 7.4 + k * 0.5 : 4.5 + k * 0.4,
    A = [
      { g: box(8.6, H2 + 1.2, 6, 0, H2 / 2 - 0.6, 0), c: 0xffffff },
      { g: box(8.6, 0.7, 0.24, 0, H2 + 0.3, 2.88), c: 0xffffff },
      { g: box(8.6, 0.7, 0.24, 0, H2 + 0.3, -2.88), c: 0xffffff },
    ],
    B = [
      { g: box(8.7, 0.26, 0.5, 0, H2 - 0.08, 3.06), c: 0xf0ebdd },
      { g: box(8.7, 0.95, 0.14, 0, 0.1, 3.03), c: 0x8f8778 },
      { g: box(8.5, 0.1, 5.6, 0, H2 + 0.02, 0), c: 0x9a8f7e },
    ],
    ma = [0x4a2d1c, 0x2f4a3c, 0x35506a][k % 3];
  for (const x of k % 2 ? [-2.9, 0, 2.9] : [-2.6, 0.4, 3]) puerta(B, x, 0, x === 0 ? 1.7 : 1.25, 2.75, 3.04, ma);
  if (alta) {
    for (const x of [-2.8, 0, 2.8]) puerta(B, x, 3.9, 1.15, 2.4, 3.04, ma);
    B.push(
      { g: box(7.8, 0.14, 1, 0, 3.72, 3.5), c: 0xcfc6b2 },
      { g: box(7.8, 0.07, 0.07, 0, 4.72, 3.96), c: 0x23211f },
    );
    for (let i = 0; i <= 13; i++) B.push({ g: box(0.045, 0.95, 0.045, -3.86 + i * 0.594, 4.25, 3.96), c: 0x23211f });
    for (const x of [-3.2, 0, 3.2]) B.push({ g: box(0.16, 0.4, 0.8, x, 3.46, 3.4), c: 0xb5aa94 });
  } else if (k) {
    // techo de tejas a un agua
    B.push(
      { g: box(9, 0.16, 3.7, 0, H2 + 0.95, 1.5, 0.3), c: 0xa9512f },
      { g: box(9, 0.16, 3.7, 0, H2 + 0.95, -1.5, -0.3), c: 0x97452a },
    );
  }
  return [merge(A), merge(B)];
};
const CASAS = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
].map((q) => colonial(...q));
const farola = () => {
  const P = [
    { g: cyl([0, -0.3, 0], [0, 3.4, 0], 0.075, 0.05, 6), c: 0x1f2422 },
    { g: cyl([0, 0, 0], [0, 0.5, 0], 0.15, 0.1, 8), c: 0x1f2422 },
    { g: box(0.34, 0.46, 0.34, 0, 3.66, 0), c: 0xf6e6b8 },
    { g: new T.ConeGeometry(0.34, 0.26, 4).rotateY(PI / 4).translate(0, 4.02, 0), c: 0x1f2422 },
  ];
  return merge(P);
};
const iglesia = () => {
  const pi = 0xd9c7a2,
    os = 0xb9a680,
    P = [
      { g: box(15, 11, 22, 0, 4.5, -11), c: pi },
      { g: box(16, 12.6, 1.6, 0, 5.2, 0.2), c: 0xe3d3b0 },
      {
        g: new T.CylinderGeometry(0.01, 9.2, 3.2, 4, 1)
          .rotateY(PI / 4)
          .scale(0.86, 1, 0.12)
          .translate(0, 13, 0.2),
        c: 0xe3d3b0,
      },
      { g: box(4.4, 5.6, 0.5, 0, 2.6, 1), c: os },
      { g: box(3, 4.4, 0.6, 0, 2, 1.1), c: 0x3f2718 },
      { g: new T.CylinderGeometry(1.5, 1.5, 0.6, 18).rotateX(PI / 2).translate(0, 4.2, 1.1), c: 0x3f2718 },
      { g: new T.TorusGeometry(1.25, 0.2, 6, 20).translate(0, 8.4, 1.05), c: os },
      { g: new T.CylinderGeometry(1.15, 1.15, 0.2, 18).rotateX(PI / 2).translate(0, 8.4, 1), c: 0x4a6a80 },
      { g: box(4.2, 15.5, 4.2, 8.4, 6.8, -1.4), c: pi },
      { g: new T.CylinderGeometry(0.01, 3.1, 2.4, 4, 1).rotateY(PI / 4).translate(8.4, 15.7, -1.4), c: 0xa9512f },
      { g: box(19, 0.5, 4, 0, -0.1, 3), c: 0xa9a08c },
    ];
  for (const e of [-1, 1]) {
    P.push({ g: box(1.1, 12.2, 1.2, e * 7.2, 5, 0.9), c: os });
    P.push(
      { g: box(1.4, 2.6, 0.2, 8.4, 12.2, -1.4 + e * 2.05), c: 0x2c2620 },
      { g: box(0.2, 2.6, 1.4, 8.4 + e * 2.05, 12.2, -1.4), c: 0x2c2620 },
    );
    for (let i = 0; i < 5; i++) P.push({ g: box(1, 8, 1, e * 7.9, 3, -4 - i * 4), c: os });
  }
  return P;
};
const torre = () => {
  const P = [
    { g: box(9, 19, 9, 0, 8.4, 0), c: 0xcbb994 },
    { g: box(9.8, 0.7, 9.8, 0, 17.6, 0), c: 0xb3a07a },
    { g: box(2.2, 3.4, 0.3, 0, 1.4, 4.56), c: 0x3a2417 },
    { g: box(5, 16, 5, 6.4, 6.5, -1.5), c: 0xc2af8a },
  ];
  for (let i = -3; i <= 3; i++)
    for (const [x, z] of [
      [i * 1.5, 4.5],
      [i * 1.5, -4.5],
      [4.5, i * 1.5],
      [-4.5, i * 1.5],
    ])
      if (i % 2) P.push({ g: box(1.5, 1.3, 1.5, x, 18.5, z, 0, 0, 0).scale(1, 1, 1), c: 0xcbb994 });
  for (const y of [6, 10.5, 14]) for (const x of [-2, 2]) P.push({ g: box(0.7, 1.5, 0.2, x, y, 4.55), c: 0x2c2620 });
  return P;
};
/* una fachada cabe si sus cuatro esquinas quedan fuera de todas las calles */
const cabe = (x, z, ry, w, f, m) => {
  for (const u of [-w, 0, w])
    for (const v of [-f, f]) {
      const n = near(x + cos(ry) * u + sin(ry) * v, z - sin(ry) * u + cos(ry) * v);
      if (abs(n.d) < m) return false;
    }
  return true;
};
const colonialCiudad = (r, used, libre) => {
  const G = CASAS.map(() => [[], []]),
    F = [],
    B = [];
  // primero lo grande, con su solar libre
  const solar = (f0, f1, e, d, w, f, P) => {
    for (let s = floor(EST.N * f0); s < EST.N * f1; s += 5) {
      const q = place(s, e * d),
        ry = q.h + (e * PI) / 2;
      if (abs(at(K, s)) > 0.01 || !cabe(q.x, q.z, ry, w, f, 7) || !libre(q.x, q.z, max(w, f))) continue;
      monta(P, q.x, q.z, ry, 600);
      for (let u = -w + 1.6; u <= w - 1.4; u += 3)
        for (const v of [f - 1.6, 0])
          choca({ x: q.x + cos(ry) * u + sin(ry) * v, z: q.z - sin(ry) * u + cos(ry) * v, y: Y(q.x, q.z) }, s, 1.9, 9);
      used.push({ x: q.x, z: q.z, r: max(w, f) + 1 });
      return;
    }
  };
  solar(
    0.12,
    0.5,
    1,
    22,
    9.5,
    11,
    iglesia().map((p) => ({ ...p, g: p.g.translate(0, 0, 9) })),
  );
  solar(0.55, 0.9, -1, 15, 5, 5, torre());
  let k = 0;
  const casa = (s, e, d, m) => {
    const q = place(s, e * d),
      ry = q.h + (e * PI) / 2;
    if (!cabe(q.x, q.z, ry, 4.2, 3, m) || !libre(q.x, q.z, 3.9)) return false;
    const t = floor(hsh(k, s) * 4),
      o = { x: q.x, y: Y(q.x, q.z), z: q.z, ry };
    G[t][0].push({ ...o, c: TINTA[floor(hsh(s, e + 3) * TINTA.length)] });
    G[t][1].push(o);
    used.push({ x: q.x, z: q.z, r: 4.3 });
    k++;
    if (m < 9)
      for (const u of [-3.1, -1.05, 1.05, 3.1])
        choca({ x: q.x + cos(ry) * u + sin(ry) * 1.35, z: q.z - sin(ry) * u + cos(ry) * 1.35, y: o.y }, s, 1.65, 5);
    return true;
  };
  for (const e of [-1, 1]) {
    for (let s = 6; s < EST.N - 4;) s += casa(s, e, 10.4, 6.7) ? 8.75 : 1.5;
    for (let s = 6; s < EST.N - 4;) s += casa(s, e, 19.4, 14) ? 9.2 : 3;
    for (let s = START + 14; s < EST.FIN - 8; s += 27) {
      const q = place(s + (e > 0 ? 0 : 13), e * 6.75);
      if (abs(near(q.x, q.z).d) > 6.2) F.push({ x: q.x, y: Y(q.x, q.z), z: q.z });
    }
  }
  G.forEach(([a, b], i) => {
    inst(CASAS[i][0], M.world, a, true, true, 420);
    inst(CASAS[i][1], M.world, b, true, true, 260);
  });
  inst(farola(), M.world, F, true, false, 200);
  // banderines de fiesta de lado a lado
  const g = [];
  for (let s = START + 60; s < EST.FIN - 40; s += 46) {
    if (abs(at(K, s)) > 0.012) continue;
    const a = place(s, -7.2),
      b = place(s, 7.2),
      y = Y(place(s, 0).x, place(s, 0).z);
    for (let i = 0; i < 17; i++) {
      const u = i / 17,
        v = (i + 0.7) / 17,
        h = (t) => y + 6.1 - 0.9 * 4 * t * (1 - t),
        p = [u, v].map((t) => [a.x + (b.x - a.x) * t, h(t), a.z + (b.z - a.z) * t]),
        t = new T.BufferGeometry();
      t.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [...p[0], ...p[1], (p[0][0] + p[1][0]) / 2, p[0][1] - 0.62, (p[0][2] + p[1][2]) / 2],
          3,
        ),
      );
      t.computeVertexNormals();
      B.push({ g: t, c: [0xe8431c, 0xfff3da, 0x1d5fb8, 0xf2b61c][i % 4] });
    }
    if (B.length > 130) g.push(B.splice(0));
  }
  if (B.length) g.push(B);
  for (const q of g) {
    const m = new T.Mesh(merge(q), M.plain);
    m.castShadow = false;
    EST.W.add(m);
  }
};

/* ── pinar ── */
const pinar = (r, used, libre) => {
  // aserradero: cobertizo, tablas apiladas y troncos
  const T1 = [],
    TR = [];
  let n = 0;
  for (let s = floor(EST.N * 0.36); s < EST.N * 0.66 && n < 3; s += 12) {
    const e = n % 2 ? -1 : 1,
      w = pone(used, libre, s, e * 19, 8);
    if (!w) continue;
    n++;
    const P = [{ g: box(12, 0.14, 8, 0, 4.2, 0, 0.14), c: 0x8f979a }];
    for (const x of [-5.4, 0, 5.4])
      for (const z of [-3.4, 3.4]) P.push({ g: cyl([x, -0.6, z], [x, 4.2, z], 0.13, 0.13, 6), c: 0x6b4a30 });
    P.push(
      { g: box(5, 1, 1.2, 0, 0.5, 0), c: 0x7a5636 },
      { g: new T.CylinderGeometry(0.8, 0.8, 0.05, 18).rotateX(PI / 2).translate(0.4, 1.2, 0), c: 0xb8c0c4 },
    );
    monta(P, w.x, w.z, w.ry + PI / 2, 260);
    choca(w, w.s, 2.6, 3);
    for (let i = 0; i < 5; i++) {
      const q = place(s - 14 - (i % 3) * 5, e * (11 + floor(i / 3) * 4));
      if (abs(near(q.x, q.z).d) < 9.6 || !libre(q.x, q.z, 1.5)) continue;
      T1.push({ x: q.x, y: Y(q.x, q.z), z: q.z, ry: q.h + 0.1 * i });
      choca({ x: q.x, z: q.z, y: Y(q.x, q.z) }, s, 1.5, 1.6, 'tronco');
    }
  }
  const P = [];
  for (let y = 0; y < 7; y++)
    for (let x = -2; x <= 2; x++)
      P.push({ g: box(0.42, 0.09, 3.6, x * 0.48, 0.12 + y * 0.2, 0), c: y % 2 ? 0xd9b27a : 0xc79a60 });
  inst(merge(P), M.world, T1, true, true, 170);
  // tocones entre los pinos
  for (let i = 0; i < 90; i++) {
    const q = place(60 + r() * (EST.N - 120), (r() < 0.5 ? -1 : 1) * (9 + r() * 22));
    if (abs(near(q.x, q.z).d) < 8 || !libre(q.x, q.z, 0.5)) continue;
    TR.push({ x: q.x, y: Y(q.x, q.z), z: q.z, k: 0.8 + r() * 0.7, ry: r() * 6 });
  }
  inst(
    merge([
      { g: jig(new T.CylinderGeometry(0.26, 0.36, 0.5, 9), 0.04).translate(0, 0.18, 0), c: 0x6b452b },
      { g: new T.CylinderGeometry(0.24, 0.24, 0.04, 9).translate(0, 0.43, 0), c: 0xd9ad72 },
    ]),
    M.world,
    TR,
    false,
    true,
    110,
  );
};

/* ── tierra roja ── */
const MONTON = merge([{ g: jig(new T.ConeGeometry(1, 1.15, 11, 3), 0.12, 6).translate(0, 0.5, 0), c: 0xffffff }]);
const volquete = (c) => {
  const P = [
    { g: box(2.7, 0.5, 6.6, 0, 1.15, 0), c: 0x2c3034 },
    { g: box(2.6, 1.9, 1.9, 0, 2.3, 2.5), c },
    { g: box(2.3, 0.8, 0.1, 0, 2.7, 3.47), c: 0x26343c },
    { g: box(2.9, 1.5, 4.2, 0, 2.3, -1.1, -0.05), c: 0x8d8f8a },
    { g: box(2.5, 0.6, 3.8, 0, 3, -1.1), c: 0x9c3a1e },
  ];
  for (const e of [-1, 1])
    for (const z of [2.4, -1.2, -2.6])
      P.push({
        g: new T.CylinderGeometry(0.72, 0.72, 0.5, 14).rotateZ(PI / 2).translate(e * 1.35, 0.7, z),
        c: 0x17191b,
      });
  return P;
};
const cinta = () => {
  // tolva con su banda transportadora
  const P = [
    { g: box(4, 3.4, 4, 0, 5.4, 0), c: 0xc9a227 },
    { g: new T.CylinderGeometry(2.6, 0.7, 2.2, 4).rotateY(PI / 4).translate(0, 2.7, 0), c: 0xb08c1e },
    { g: box(1.1, 0.25, 16, 0, 4.4, 8.6, 0.42), c: 0x3a3f42 },
  ];
  for (const x of [-1.7, 1.7])
    for (const z of [-1.7, 1.7]) P.push({ g: cyl([x, -0.6, z], [x, 4, z], 0.14, 0.14, 6), c: 0x6d7478 });
  for (const z of [6, 11]) P.push({ g: cyl([0, -0.6, z], [0, 5.4 - (z - 1) * 0.42, z], 0.12, 0.12, 6), c: 0x6d7478 });
  return P;
};
const pedernales = (r, used, libre) => {
  const MO = [],
    RO = [];
  for (let i = 0; i < 46 * (EST.N / 2300); i++) {
    const s = 70 + r() * (EST.N - 170),
      k = 1.2 + r() ** 2 * 3.4,
      e = r() < 0.5 ? -1 : 1,
      w = pone(used, libre, s, e * (9 + k + r() * 20), k * 1.1);
    if (!w) continue;
    MO.push({
      x: w.x,
      y: w.y - 0.25,
      z: w.z,
      sx: k * 1.3,
      sy: k * 0.75,
      sz: k * 1.2,
      ry: r() * 6,
      c: mix(0xa23e1f, 0xc4623a, r()),
    });
    choca(w, w.s, k * 0.95, k * 0.6, 'piedra');
  }
  inst(MONTON, M.world, MO, true, true, 300);
  // roca caliza blanca, como dientes que salen del suelo
  for (let i = 0; i < 320 * (EST.N / 2300); i++) {
    const s = 50 + r() * (EST.N - 120),
      d = (r() < 0.5 ? -1 : 1) * (6.8 + r() ** 1.5 * 30),
      w = place(s, d);
    if (abs(near(w.x, w.z).d) < 6.5 || vn(w.x * 0.05, w.z * 0.05) < 0.42 || !libre(w.x, w.z, 0.6)) continue;
    const k = 0.25 + r() ** 2 * 1.1;
    RO.push({
      x: w.x,
      y: Y(w.x, w.z) + k * 0.2,
      z: w.z,
      sx: k,
      sy: k * 1.5,
      sz: k * 0.8,
      ry: r() * 6,
      c: mix(0xd9d3c4, 0xb5ac9a, r()),
    });
    if (k > 0.5 && abs(d) < 26) choca({ x: w.x, z: w.z, y: Y(w.x, w.z) }, s, k * 0.8, k, 'piedra');
  }
  inst(rockG[1], M.world, RO, true, true, 190);
  let n = 0;
  for (let s = floor(EST.N * 0.3); s < EST.N * 0.72 && n < 4; s += 16) {
    const e = n % 2 ? 1 : -1,
      w = pone(used, libre, s, e * (n === 1 ? 26 : 15), n === 1 ? 7 : 4.4);
    if (!w) continue;
    monta(
      n === 1 ? cinta() : volquete([0xd9a21c, 0, 0xc4422a, 0xe8e2d0][n]),
      w.x,
      w.z,
      w.ry + (n === 1 ? 1.2 : 0.25),
      320,
    );
    for (const u of n === 1 ? [0] : [-1.7, 1.7])
      choca({ x: w.x + sin(w.ry + 0.25) * u, z: w.z + cos(w.ry + 0.25) * u, y: w.y }, w.s, n === 1 ? 2.4 : 1.6, 3.4);
    n++;
    s += EST.N * 0.09;
  }
};

/* ── cañaverales ── */
const CANA = (() => {
  const P = [
    {
      g: jig(new T.BoxGeometry(3.5, 1.7, 1.5, 5, 2, 1), 0.34, 3).translate(0, 0.75, 0),
      c: 0xffffff,
      f: (y) => 0.52 + 0.2 * max(0, y),
    },
  ];
  // hojas largas, unas derechas y otras vencidas: rompen el borde y se leen como caña
  for (let i = 0; i < 22; i++) {
    const x = -1.75 + (i % 11) * 0.35 + (hsh(i, 2) - 0.5) * 0.22,
      z = (i % 2 ? 0.6 : -0.6) + (hsh(i, 5) - 0.5) * 0.5,
      h = 2 + hsh(i, 8) * 1.1;
    P.push({
      g: new T.ConeGeometry(0.2, h, 3, 1, true)
        .translate(0, h / 2, 0)
        .rotateX((hsh(i, 11) - 0.5) * 0.5)
        .rotateZ((hsh(i, 13) - 0.5) * 0.55)
        .translate(x, 0, z),
      c: 0xffffff,
      f: (y) => 0.5 + 0.21 * max(0, y),
    });
  }
  return merge(P);
})();
const canas = (sitios) => inst(CANA, M.world, sitios, false, true, 210);
const vagon = () => {
  const P = [
    { g: box(2.3, 0.22, 5, 0, 0.85, 0), c: 0x5a3b28 },
    { g: box(2, 1.5, 4.6, 0, 1.8, 0), c: 0x9aa850 },
  ];
  for (let i = 0; i < 9; i++)
    P.push({
      g: cyl([-1 + (i % 3), 2.5 + hsh(i, 1) * 0.3, -2.7], [-1 + (i % 3) + 0.2, 2.6, 2.7], 0.09, 0.07, 5),
      c: i % 2 ? 0xb7b566 : 0x8a9a45,
    });
  for (const e of [-1, 1]) {
    for (let k = -2; k <= 2; k++) P.push({ g: box(0.08, 2.1, 0.12, e * 1.15, 1.9, k * 1.15), c: 0x7a3b2a });
    for (const z of [-1.7, 1.7])
      P.push({ g: new T.CylinderGeometry(0.5, 0.5, 0.16, 14).rotateZ(PI / 2).translate(e * 1, 0.5, z), c: 0x2a2c2e });
  }
  return P;
};
const ingenio = () => {
  const P = [
    { g: box(26, 11, 15, 0, 5, 0), c: 0xa8b0ac },
    { g: box(26.6, 0.4, 8.4, 0, 12, 3.9, 0.28), c: 0x7f4a38 },
    { g: box(26.6, 0.4, 8.4, 0, 12, -3.9, -0.28), c: 0x7f4a38 },
    { g: box(12, 7, 10, 18, 3, 1), c: 0x8d9692 },
    { g: cyl([-9, -1, -12], [-9, 34, -12], 1.9, 1.25, 14), c: 0xb9654a },
    { g: cyl([-9, 27, -12], [-9, 29.5, -12], 1.5, 1.45, 14), c: 0xf0ece0 },
    { g: cyl([-2, -1, -13], [-2, 25, -13], 1.4, 0.95, 12), c: 0x9aa0a0 },
  ];
  for (let i = -2; i <= 2; i++) P.push({ g: box(2.6, 2, 0.2, i * 4.8, 7.4, 7.55), c: 0x3b4d55 });
  for (const x of [-10, -6.2]) P.push({ g: cyl([x, -0.5, 11], [x, 5.4, 11], 1.7, 1.7, 14), c: 0xd3d6d2 });
  return P;
};
const canaveral = (r, used, libre) => {
  const C = [];
  // primero lo que va dentro del cañaveral
  let n = 0;
  for (let s = floor(EST.N * 0.12); s < EST.N * 0.9 && n < 7; s += 10) {
    const e = n % 2 ? 1 : -1,
      w = pone(used, libre, s, e * 11.5, 3.4);
    if (!w) continue;
    monta(vagon(), w.x, w.z, w.ry, 230);
    for (const u of [-1.5, 1.5]) choca({ x: w.x + sin(w.ry) * u, z: w.z + cos(w.ry) * u, y: w.y }, w.s, 1.3, 2.6);
    n++;
    s += n % 3 ? 4 : EST.N * 0.24;
  }
  for (let s = floor(EST.N * 0.5); s < EST.N * 0.7; s += 12) {
    const w = pone(used, libre, s, 62, 20);
    if (!w) continue;
    monta(ingenio(), w.x, w.z, w.ry + 0.6, 900);
    break;
  }
  for (const e of [-1, 1])
    for (let s = 34; s < EST.N - 30; s += 3.1) {
      if (enPueblo(s, 6) || vn(s * 0.011 + e * 9, 2.5) < 0.3 || at(hole, s) > 0 || rios.some((q) => abs(q.s - s) < 30))
        continue;
      const t = vn(s * 0.004 + e * 3, 7.5); // cada tabla tiene su edad
      for (let j = 0; j < 5; j++) {
        const d = 8.6 + j * 2.1 + (j > 2 ? (j - 2) * 1.6 : 0),
          w = place(s + (j % 2) * 1.5, e * d),
          g = near(w.x, w.z);
        if (abs(abs(g.d) - d) > 2.2 || !libre(w.x, w.z, 1.1)) continue;
        C.push({
          x: w.x,
          y: Y(w.x, w.z) - 0.1,
          z: w.z,
          ry: w.h + PI / 2 + (r() - 0.5) * 0.3,
          sx: 1,
          sy: 0.78 + 0.5 * t + r() * 0.22,
          sz: 1.1 + (j > 2 ? 0.6 : 0),
          c: mix(mix(0x93b23e, 0xc6c266, t), 0x6f9a38, r() * 0.5),
        });
      }
    }
  canas(C);
};

/* ── cocotales ── */
const RANCHO = (() => {
  const P = [
    { g: jig(new T.ConeGeometry(3.3, 2.3, 10, 2), 0.09, 2).translate(0, 3.5, 0), c: 0xa98a52 },
    { g: jig(new T.CylinderGeometry(3.1, 3.4, 0.5, 10, 1, true), 0.1, 4).translate(0, 2.3, 0), c: 0x8f713f },
    { g: box(2.2, 0.12, 1.2, 0, 1, 0), c: 0x8a6a45 },
  ];
  for (let i = 0; i < 6; i++)
    P.push({
      g: cyl(
        [cos(i * 1.047) * 2.3, -0.5, sin(i * 1.047) * 2.3],
        [cos(i * 1.047) * 2.3, 2.5, sin(i * 1.047) * 2.3],
        0.09,
        0.08,
        5,
      ),
      c: 0x7a5a3a,
    });
  for (let i = 0; i < 11; i++)
    P.push({
      g: bola(0.16, -0.8 + (i % 6) * 0.32, 1.2 + floor(i / 6) * 0.24, (i % 2) * 0.3 - 0.15, 1, 1.15, 1, 7),
      c: i % 3 ? 0x5f8f3a : 0x8a6a3a,
    });
  return merge(P);
})();
const YOLA = (() => {
  const g = new T.CylinderGeometry(1, 0.55, 0.85, 12, 1, true).scale(0.8, 1, 3.1).translate(0, 0.45, 0);
  return [
    merge([{ g, c: 0xffffff }]),
    merge([
      { g: new T.CylinderGeometry(0.56, 0.56, 0.06, 12).scale(0.8, 1, 3.1).translate(0, 0.08, 0), c: 0x6b4a30 },
      ...[-1.2, 0.1, 1.4].map((z) => ({ g: box(1.35, 0.06, 0.3, 0, 0.66, z), c: 0x8a6a45 })),
    ]),
  ];
})();
const cocos = (r, used, libre, n, dm = 8) => {
  // cocotal sembrado en filas: se reconoce por la distancia pareja entre palmas
  const L = [[], [], []];
  for (const e of [-1, 1])
    for (let s = 40; s < EST.N - 40; s += 8.5) {
      if (vn(s * 0.006 + e * 4, 5.5) < 0.42 || enPueblo(s, 8) || at(hole, s) > 0) continue;
      for (let j = 0; j < n; j++) {
        const d = dm + 1.2 + j * 7.6 + (r() - 0.5),
          w = place(s + (j % 2) * 4.2, e * d),
          g = near(w.x, w.z);
        if (abs(abs(g.d) - d) > 3 || !libre(w.x, w.z, 1.2)) continue;
        used.push({ x: w.x, z: w.z, r: 0.8 });
        const t = 0.86 + r() * 0.28;
        L[floor(r() * 3)].push({
          x: w.x,
          y: Y(w.x, w.z) - 0.1,
          z: w.z,
          ry: r() * 6.3,
          k: 1 + r() * 0.5,
          c: new T.Color(t, t, t * 0.92),
        });
        if (d < 30) choca({ x: w.x, z: w.z, y: Y(w.x, w.z) }, s, 0.33, 8, 'arbol');
      }
    }
  L.forEach((l, i) => inst(treeGeo.palm[i % treeGeo.palm.length][0], M.tree, l, true, false, 320));
};
const samana = (r, used, libre) => {
  const R = [],
    A = [];
  for (let s = 120, i = 0; s < EST.N - 120; s += 165 + r() * 120, i++) {
    const w = pone(used, libre, s, (i % 2 ? 1 : -1) * 12.5, 3.6);
    if (!w) continue;
    R.push({ x: w.x, y: w.y, z: w.z, ry: r() * 6 });
    choca(w, w.s, 2.3, 3);
  }
  inst(RANCHO, M.world, R, true, true, 260);
  // al final, la playa: yolas varadas
  for (let s = floor(EST.N * 0.86), i = 0; s < EST.N - 30; s += 15, i++) {
    const w = pone(used, libre, s, (i % 2 ? 1 : -1) * (10.5 + r() * 6), 2.4);
    if (!w) continue;
    A.push({
      x: w.x,
      y: w.y,
      z: w.z,
      ry: w.ry + 0.7 + r(),
      rz: 0.1,
      c: [0x2f8fb8, 0xe8c23a, 0xd9563a, 0x3f9a6a][i % 4],
    });
    choca(w, w.s, 1.3, 1);
  }
  inst(YOLA[0], M.plain, A, true, true, 260);
  inst(
    YOLA[1],
    M.world,
    A.map((q) => ({ ...q, c: 0xffffff })),
    true,
    true,
    160,
  );
  cocos(r, used, libre, 4);
};

/* ── la costa ── */
const PUESTO = [0xd9563a, 0x2f8fb8, 0x3f9a6a, 0xe0a72c].map((c, k) => {
  const P = [
    { g: box(4.2, 0.1, 2.9, 0, 2.55, 0.1, 0.12), c },
    { g: box(3.7, 0.9, 0.9, 0, 0.45, 0.8), c: 0x8a6a45 },
    { g: box(3.7, 0.08, 1.2, 0, 0.94, 0.8), c: 0xb08a55 },
  ];
  for (const x of [-1.9, 1.9])
    for (const z of [-1.1, 1.3]) P.push({ g: cyl([x, -0.5, z], [x, 2.6, z], 0.06, 0.06, 5), c: 0x7a5a3a });
  const F = [
    [0xe0a72c, 0xd9563a, 0x7fae3a],
    [0x6fc4d6, 0x9adbe4, 0x4aa6c4],
    [0x5f8f3a, 0x8a6a3a, 0x7fae3a],
    [0xe8c23a, 0xd98a2a, 0xe8c23a],
  ][k]; // frutas, larimar, cocos y mangos
  for (let i = 0; i < 24; i++)
    P.push({ g: bola(0.13, -1.6 + (i % 8) * 0.45, 1.08, 0.5 + floor(i / 8) * 0.28, 1, 1, 1, 6), c: F[i % 3] });
  return merge(P);
});
const mirador = () => {
  const P = [{ g: box(9, 0.4, 6, 0, 0.1, 0), c: 0xb9b2a2 }];
  for (let i = -4; i <= 4; i++) P.push({ g: box(0.2, 1, 0.2, i * 1.05, 0.7, -2.8), c: 0xe9e4d6 });
  P.push({ g: box(8.8, 0.18, 0.28, 0, 1.24, -2.8), c: 0xe9e4d6 });
  for (const x of [-2.4, 2.4]) P.push({ g: cyl([x, 0, 0], [x, 2.9, 0], 0.13, 0.13, 6), c: 0x7a5a3a });
  P.push(
    { g: new T.ConeGeometry(4, 1.7, 4).rotateY(PI / 4).translate(0, 3.6, 0), c: 0xa98a52 },
    { g: box(3.4, 0.12, 0.7, 0, 0.75, 0.4), c: 0x8a6a45 },
  );
  return P;
};
const barahona = (r, used, libre) => {
  const L = PUESTO.map(() => []);
  for (let s = 180, i = 0; s < EST.N - 150; s += 230 + r() * 160) {
    const e = r() < 0.5 ? -1 : 1;
    for (let k = 0; k < 3; k++) {
      const w = pone(used, libre, s + k * 5.2, e * 10.4, 2.3);
      if (!w) continue;
      L[i++ % 4].push({ x: w.x, y: w.y, z: w.z, ry: w.ry + (e * PI) / 2 });
      choca(w, w.s, 1.9, 2.4);
    }
  }
  L.forEach((l, i) => inst(PUESTO[i], M.world, l, true, true, 210));
  let n = 0;
  for (let s = floor(EST.N * 0.2); s < EST.N * 0.92 && n < 4; s += 14) {
    const w = pone(used, libre, s, -13.5, 5);
    if (!w) continue;
    monta(mirador(), w.x, w.z, w.ry - PI / 2, 260);
    choca(w, w.s, 2.6, 3);
    n++;
    s += EST.N * 0.16;
  }
  cocos(r, used, libre, 2, 9);
};

/* ═════════ circuitos de moto ═════════ */
const mx6 = ({ x0, x1, z0, z1, libre, used }) => {
  // El Estadio: muro alrededor, torres de luz y pantalla. Sin gradas
  const c = [],
    a = x0 - 30,
    b = x1 + 30,
    e = z0 - 24,
    f = z1 + 30,
    C2 = [0x1d5fb8, 0xe8431c, 0xf2b61c, 0xf4efe2, 0x14857c];
  let i = 0;
  const pon = (x, z, ry) => {
    c.push({ x, y: Y(x, z) - 0.2, z, ry, c: C2[floor(i++ / 3) % 5] });
    choca({ x, z, y: Y(x, z) }, near(x, z).s, 1.6, 4);
  };
  for (let x = a; x <= b; x += 6.1) (pon(x, e, 0), pon(x, f, PI));
  for (let z = e + 3; z < f; z += 6.1) (pon(a, z, PI / 2), pon(b, z, -PI / 2));
  inst(
    merge([
      { g: box(6, 2.8, 0.7, 0, 1.4, 0), c: 0xffffff },
      { g: box(6.04, 0.5, 0.8, 0, 2.7, 0), c: 0x1b2026 },
      { g: box(6.04, 0.3, 0.9, 0, 0.12, 0), c: 0x3a4046 },
    ]),
    M.world,
    c,
    true,
    true,
    500,
  );
  const T0 = [];
  for (const [x, z] of [
    [a - 4, e - 4],
    [b + 4, e - 4],
    [a - 4, f + 4],
    [b + 4, f + 4],
    [a - 5, (e + f) / 2],
    [b + 5, (e + f) / 2],
  ])
    T0.push({ x, y: Y(x, z), z, ry: Math.atan2((a + b) / 2 - x, (e + f) / 2 - z) });
  const P = [];
  for (const [x, z] of [
    [-0.8, -0.8],
    [0.8, -0.8],
    [0.8, 0.8],
    [-0.8, 0.8],
  ])
    P.push({ g: cyl([x, -1, z], [x * 0.5, 23, z * 0.5], 0.1, 0.08, 5), c: 0xb8c0c4 });
  for (let k = 0; k < 9; k++)
    P.push({ g: cyl([-0.7, k * 2.5, 0.6], [0.7, k * 2.5 + 2.4, 0.6], 0.05, 0.05, 4), c: 0x9aa4aa });
  P.push({ g: box(6.4, 3.6, 0.3, 0, 24, 0.2, 0.32), c: 0x23292e });
  inst(merge(P), M.world, T0, false, false);
  const F = [];
  for (let u = -2; u <= 2; u++)
    for (let v = -1; v <= 1; v++) F.push(new T.CircleGeometry(0.5, 12).translate(u * 1.22, v * 1.12, 0));
  const g = pegar(F).rotateX(0.32).translate(0, 24, 0.42);
  inst(g, new T.MeshBasicMaterial({ color: new T.Color(3.2, 3.1, 2.8), fog: false }), T0, false, false);
  used.push({ x: (a + b) / 2, z: f, r: 9 });
};
const mx7 = ({ r, used, libre, varios, x0, x1, z0, z1 }) => {
  // La Playa: palmas, ranchos y yolas
  const L = [[], [], []],
    R = [],
    A = [];
  varios(9, 17, 3.6, (w) => {
    R.push({ x: w.x, y: w.y, z: w.z, ry: w.ry });
    choca(w, w.s, 2.3, 3);
  });
  varios(9, 16, 2.4, (w, i) => {
    A.push({ x: w.x, y: w.y, z: w.z, ry: w.ry, rz: 0.1, c: [0x2f8fb8, 0xe8c23a, 0xd9563a, 0x3f9a6a][i % 4] });
    choca(w, w.s, 1.3, 1);
  });
  varios(130, 14, 1, (w, i) => {
    const t = 0.86 + r() * 0.28;
    L[i % 3].push({ x: w.x, y: w.y - 0.1, z: w.z, ry: w.ry, k: 0.95 + r() * 0.5, c: new T.Color(t, t, t * 0.92) });
    choca(w, w.s, 0.33, 8, 'arbol');
  });
  inst(RANCHO, M.world, R, true, true, 300);
  inst(YOLA[0], M.plain, A, true, true, 260);
  inst(
    YOLA[1],
    M.world,
    A.map((q) => ({ ...q, c: 0xffffff })),
    true,
    true,
    160,
  );
  L.forEach((l, i) => inst(treeGeo.palm[i % treeGeo.palm.length][0], M.tree, l, true, false, 340));
};
const mx8 = ({ r, varios }) => {
  const MO = [],
    RO = [];
  varios(26, 17, 5, (w) => {
    const k = 1.6 + r() ** 2 * 3.6;
    MO.push({
      x: w.x,
      y: w.y - 0.25,
      z: w.z,
      sx: k * 1.3,
      sy: k * 0.8,
      sz: k * 1.2,
      ry: w.ry,
      c: mix(0xa23e1f, 0xc4623a, r()),
    });
    choca(w, w.s, k * 0.95, k * 0.6, 'piedra');
  });
  varios(150, 13, 0.8, (w) => {
    const k = 0.3 + r() ** 2 * 1.2;
    RO.push({
      x: w.x,
      y: w.y + k * 0.2,
      z: w.z,
      sx: k,
      sy: k * 1.5,
      sz: k * 0.8,
      ry: w.ry,
      c: mix(0xd9d3c4, 0xb5ac9a, r()),
    });
    if (k > 0.5) choca(w, w.s, k * 0.8, k, 'piedra');
  });
  inst(MONTON, M.world, MO, true, true, 340);
  inst(rockG[1], M.world, RO, true, true, 220);
  varios(4, 18, 4.4, (w, i) => {
    monta(volquete([0xd9a21c, 0xc4422a, 0xe8e2d0, 0xd9a21c][i]), w.x, w.z, w.ry, 320);
    for (const u of [-1.7, 1.7]) choca({ x: w.x + sin(w.ry) * u, z: w.z + cos(w.ry) * u, y: w.y }, w.s, 1.6, 3.4);
  });
  varios(1, 24, 8, (w) => {
    monta(cinta(), w.x, w.z, w.ry, 400);
    choca(w, w.s, 2.4, 6);
  });
};
const mx9 = ({ r, used, libre, varios, x0, x1, z0, z1 }) => {
  const C = [];
  varios(1, 34, 20, (w) => {
    monta(ingenio(), w.x, w.z, w.ry, 900);
    for (const u of [-10, -5, 0, 5, 10]) choca({ x: w.x + cos(w.ry) * u, z: w.z - sin(w.ry) * u, y: w.y }, w.s, 6, 11);
  });
  varios(7, 16, 3.4, (w) => {
    monta(vagon(), w.x, w.z, w.ry, 260);
    for (const u of [-1.5, 1.5]) choca({ x: w.x + sin(w.ry) * u, z: w.z + cos(w.ry) * u, y: w.y }, w.s, 1.3, 2.6);
  });
  for (let z = z0 - 20; z < z1 + 20; z += 2.5)
    for (let x = x0 - 24; x < x1 + 24; x += 3.6) {
      if (vn(x * 0.02 + 9, z * 0.03) < 0.44 || abs(near(x, z).d) < 13 || !libre(x, z, 1.2)) continue;
      C.push({
        x,
        y: Y(x, z) - 0.1,
        z,
        ry: r() * 6.3,
        sx: 1,
        sy: 0.85 + r() * 0.4,
        sz: 1.25,
        c: mix(0x93b23e, 0xc6c266, r()),
      });
    }
  canas(C);
};
export const TIERRAS = {
  colonial: colonialCiudad,
  pinar,
  pedernales,
  canaveral,
  samana,
  barahona,
  mx6,
  mx7,
  mx8,
  mx9,
};
