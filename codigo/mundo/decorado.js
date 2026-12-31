import * as T from 'three';
import { BAJO } from '../render/equipo.js';
import { band, inst } from './bandas.js';
import { rockG } from './plantas.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, clamp, cos, floor, lerp, sin, vn } from '../nucleo/mate.js';
import {
  ANG,
  K,
  ST,
  START,
  TH,
  Y,
  at,
  bosque,
  bump,
  enPueblo,
  hole,
  near,
  obstacles,
  place,
  pueb,
  riel,
  surf,
} from '../pistas/pista.js';
import { col, mix } from '../render/escena.js';
import { box, cyl, jig, merge, pegar } from '../render/geometria.js';
import { M } from '../render/materiales.js';

/* señales de un tramo cronometrado: control, salida, kilómetros, meta volante y parada */
/* el público se junta en las curvas más cerradas */
export const horq = () => {
  const L = EST.notes
      .filter((q) => q.a && q.s > 180 && q.s < EST.FIN - 160)
      .sort((a, b) => a.r - abs(a.a) * 0.05 - b.r + abs(b.a) * 0.05),
    o = [];
  for (const q of L) if (o.length < 6 && o.every((v) => abs(v - q.s) > 240)) o.push(q.s + 8);
  return o;
};
/* referencias a la orilla del camino. Son lo que hace sentir la velocidad: algo cercano y repetido que pasa a los lados */
export const orillas = (r) => {
  const li = TH.liso,
    L = [],
    P = [],
    H2 = [],
    paso = li ? 9 : 11;
  for (let i = START - 20; i < EST.FIN + 40; i += paso)
    for (const e of [-1, 1]) {
      if (li && riel[clamp(floor(i), 0, EST.N - 1)] & (e > 0 ? 1 : 2)) continue;
      const s = i + (li ? 0 : (r() - 0.5) * 2),
        d = e * (4.85 + (li ? 0 : r() * 0.35) + 0),
        w = place(s, d);
      if (at(hole, s) > 0 || abs(near(w.x, w.z).i - s) > 12) continue;
      L.push({
        x: w.x,
        y: surf(s, d),
        z: w.z,
        ry: w.h,
        rx: li ? 0 : (r() - 0.5) * 0.22,
        rz: li ? 0 : (r() - 0.5) * 0.22,
        k: li ? 1 : 0.8 + r() * 0.4,
      });
    }
  inst(
    merge(
      li
        ? [
            { g: box(0.1, 0.95, 0.05, 0, 0.42), c: 0xf2f0ea },
            { g: box(0.105, 0.15, 0.055, 0, 0.72), c: 0xd8321f },
          ]
        : [
            { g: cyl([0, -0.3, 0], [0.02, 0.82, 0], 0.05, 0.04, 5), c: 0x8a6a48 },
            { g: cyl([0.012, 0.6, 0], [0.018, 0.78, 0], 0.052, 0.047, 5), c: 0xf2ead8 },
          ],
    ),
    M.world,
    L,
    false,
    false,
    150,
    40,
  );
  // postes de luz con cables, como en cualquier carretera del país
  const V = [],
    C = [];
  let an = null;
  for (let s = START + 18; s < EST.FIN + 30; s += 34) {
    if (ST.real != null && !enPueblo(s, 120)) {
      an = null;
      continue;
    }
    const w = place(s, -8.6),
      n = near(w.x, w.z);
    if (abs(n.i - s) > 14 || at(hole, s) > 0) {
      an = null;
      continue;
    }
    const y = Y(w.x, w.z);
    P.push({ x: w.x, y, z: w.z, ry: w.h });
    obstacles.push({ x: w.x, z: w.z, s, y, rr: 0.2, k: 'arbol' });
    const top = [-0.62, 0.62].map((q) => [w.x - cos(w.h) * q, y + 7.05, w.z + sin(w.h) * q]);
    if (an)
      for (let q = 0; q < 2; q++)
        for (let k = 0; k < 5; k++)
          for (const u of [k / 5, (k + 1) / 5])
            V.push(
              lerp(an[q][0], top[q][0], u),
              lerp(an[q][1], top[q][1], u) - 3.2 * u * (1 - u),
              lerp(an[q][2], top[q][2], u),
            );
    an = top;
  }
  inst(
    merge([
      { g: cyl([0, -1, 0], [0, 7.4, 0], 0.15, 0.1, 7), c: 0x7d6a55 },
      { g: box(1.5, 0.1, 0.1, 0, 6.95), c: 0x6b5a48 },
      { g: cyl([-0.62, 7, 0], [-0.62, 7.12, 0], 0.05, 0.05, 5), c: 0xd8dcda },
      { g: cyl([0.62, 7, 0], [0.62, 7.12, 0], 0.05, 0.05, 5), c: 0xd8dcda },
    ]),
    M.world,
    P,
    true,
    false,
    230,
  );
  if (V.length) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(V, 3));
    EST.W.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x1a1d1c, transparent: true, opacity: 0.75 })));
  }
  // tableros de frenado: tres, dos y una franja antes de las curvas cerradas
  const F = [[], [], []];
  let u = 0;
  for (const n of EST.notes) {
    if (!n.a || n.r > 27 || n.s - u < 95 || n.s < 170 || n.s > EST.FIN - 40) continue;
    u = n.s;
    const e = n.a > 0 ? 1 : -1;
    [25, 50, 75].forEach((m, i) => {
      const s = n.s - m,
        d = e * 5.5,
        w = place(s, d);
      if (TH.riel && riel[floor(s)] & (e > 0 ? 1 : 2)) w.y = 0;
      F[i].push({ x: w.x, y: surf(s, d) - 0.1, z: w.z, ry: w.h });
    });
  }
  F.forEach((l, i) => {
    const G = [
      { g: cyl([0, -0.4, 0.03], [0, 1.1, 0.03], 0.04, 0.04, 5), c: 0x9aa0a2 },
      { g: box(0.95, 1.05, 0.04, 0, 1.55), c: 0xf4f1e8 },
    ];
    for (let k = 0; k <= i; k++)
      G.push({
        g: new T.BoxGeometry(1.0, 0.17, 0.05).rotateZ(0.5).translate(0, 1.55 + (k - i / 2) * 0.34, -0.012),
        c: 0xd8321f,
      });
    inst(merge(G), M.world, l, true, false, 200);
  });
};
/* casas de madera pintada y techo de zinc, como en cualquier campo dominicano */
const CASA = (() => {
  const W2 = [{ g: box(6.2, 4.1, 4.6, 0, 0.65), c: 0xffffff }],
    T2 = [],
    zn = 0xa9b0b0,
    ma = 0xf0ece0;
  const tri = new T.BufferGeometry();
  tri.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [3.1, 2.7, 2.3, 3.1, 2.7, -2.3, 3.1, 3.75, 0, -3.1, 2.7, -2.3, -3.1, 2.7, 2.3, -3.1, 3.75, 0],
      3,
    ),
  );
  tri.computeVertexNormals();
  W2.push({ g: tri, c: 0xffffff });
  for (const e of [-1, 1]) T2.push({ g: box(6.9, 0.07, 2.85, 0, 3.27, e * 1.3, e * 0.43), c: zn });
  T2.push({ g: box(6.9, 0.07, 1.9, 0, 2.52, 3.3, 0.16), c: zn });
  for (const x of [-3, -1, 1, 3]) T2.push({ g: cyl([x, -1.6, 4], [x, 2.4, 4], 0.06, 0.06, 5), c: ma });
  T2.push({ g: box(6.6, 0.5, 2, 0, -0.12, 3.2), c: 0x8b8a84 }, { g: box(0.95, 2, 0.08, 0, 1.12, 2.32), c: 0x5b3a24 });
  for (const x of [-2, 2])
    T2.push(
      { g: box(1.15, 1, 0.08, x, 1.6, 2.32), c: 0x35505a },
      { g: box(1.35, 0.1, 0.12, x, 2.15, 2.33), c: ma },
      { g: box(1.35, 0.1, 0.12, x, 1.05, 2.33), c: ma },
    );
  T2.push({ g: box(6.3, 0.12, 4.7, 0, 0.14), c: ma });
  return [merge(W2), merge(T2)];
})();
const PICK = [
  merge([
    { g: box(1.75, 0.62, 4.5, 0, 0.78), c: 0xffffff },
    { g: box(1.6, 0.62, 1.7, 0, 1.38, 0.35), c: 0xffffff },
  ]),
  merge([
    { g: box(1.63, 0.42, 1.5, 0, 1.42, 0.35), c: 0x1c262b },
    { g: box(1.5, 0.3, 1.75, 0, 1.0, -1.2), c: 0x25282a },
    { g: box(1.8, 0.16, 0.12, 0, 0.62, 2.27), c: 0x9aa0a2 },
    ...[-1, 1].flatMap((x) =>
      [-1.4, 1.45].map((z) => ({
        g: new T.CylinderGeometry(0.38, 0.38, 0.24, 10).rotateZ(PI / 2).translate(x * 0.82, 0.38, z),
        c: 0x15171a,
      })),
    ),
  ]),
];
export const caserios = (r, used) => {
  const A = [],
    B = [],
    pin = [0x4fb3a9, 0xe3a13a, 0xd9665a, 0x7fae5a, 0x5b8fc7, 0xe6d9a8, 0xc9789a],
    P = [];
  for (const p of pueb)
    for (const e of [-1, 1])
      for (let s = p.s + (e > 0 ? 4 : 12); s < p.s + p.l; s += 11 + r() * 7) {
        const w = place(s, e * (11.6 + r() * 1.2)),
          g = near(w.x, w.z);
        if (abs(g.d) < 11 || abs(g.i - s) > 14) continue;
        used.push({ x: w.x, z: w.z, r: 5 });
        const y = Y(w.x, w.z) + 0.1,
          q = { x: w.x, y, z: w.z, ry: w.h + (e * PI) / 2 + (r() - 0.5) * 0.14 };
        A.push({ ...q, c: pin[floor(r() * 7)] });
        B.push(q);
        for (const k of [-1.9, 0, 1.9])
          obstacles.push({ x: w.x + sin(w.h) * k, z: w.z + cos(w.h) * k, s: s + k, y, alto: 5, rr: 2.5, k: 'casa' });
        if (r() < 0.45) P.push([s + 7.4, e * 8.6]);
      }
  for (const l of EST.lips) P.push([l.s - 42, (l.s & 1 ? 1 : -1) * 9.6]);
  inst(CASA[0], M.world, A, true, true);
  inst(CASA[1], M.world, B, true, true);
  const a = [],
    b = [];
  for (const [s, d] of P) {
    const w = place(s, d);
    if (abs(near(w.x, w.z).d) < 8 || at(hole, s) > 0) continue;
    used.push({ x: w.x, z: w.z, r: 2.6 });
    const y = Y(w.x, w.z) - 0.05,
      ry = w.h + (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 0.3;
    a.push({ x: w.x, y, z: w.z, ry, c: [0xb9302a, 0xe8e6de, 0x2f4f74, 0x4a5a3a, 0xc2a23a][floor(r() * 5)] });
    b.push({ x: w.x, y, z: w.z, ry });
    for (const k of [-1.2, 1.2])
      obstacles.push({ x: w.x + sin(ry) * k, z: w.z + cos(ry) * k, s: s + k, y, alto: 1.7, rr: 1, k: 'casa' });
  }
  inst(PICK[0], M.world, a, true, true);
  inst(PICK[1], M.world, b, true, true);
};
const NOR = new T.Vector3();
const ARR = new T.Vector3(0, 1, 0);
const QN = new T.Quaternion();
const QG = new T.Quaternion();
const EU = new T.Euler();
/* cercas de alambre, muros de piedra seca, siembras y charcos */
export const AGI = { value: new T.Matrix4() };
export let CHA = {};
export const campo = (r, used, libre) => {
  CHA = {};
  const ps = [],
    V = [],
    mu = [],
    ch = [],
    tema = ST.tema;
  for (const e of [-1, 1]) {
    let an = null;
    for (let s = START + 30; s < EST.FIN + 20; s += 2.7) {
      const ab = bosque(s, e) < 0.4 && !enPueblo(s, 4) && at(hole, s) <= 0 && abs(at(K, s)) < 0.05;
      if (!ab || (tema === 'arena' && vn(s * 0.01, 3) < 0.5) || riel[floor(s)]) {
        an = null;
        continue;
      }
      const w = place(s, e * 7.05),
        g = near(w.x, w.z);
      if (abs(g.d) < 6.4 || !libre(w.x, w.z, 0.3)) {
        an = null;
        continue;
      }
      const y = Y(w.x, w.z);
      ps.push({ x: w.x, y, z: w.z, ry: r() * 6, rx: (r() - 0.5) * 0.2, rz: (r() - 0.5) * 0.2, k: 0.9 + r() * 0.25 });
      if (an) for (const h of [0.35, 0.68, 1]) V.push(an.x, an.y + h, an.z, w.x, y + h, w.z);
      an = { x: w.x, y, z: w.z };
    }
    // muros de piedra seca: solo en los valles de altura, y a trechos
    if (ST.reg === 'constanza' || ST.reg === 'vallenuevo')
      for (let s = 140; s < EST.FIN - 60; s += 1) {
        if (
          vn(s * 0.012 + e * 3, (ST.seed % 23) + 0.5) < 0.72 ||
          enPueblo(s, 3) ||
          at(hole, s) > 0 ||
          riel[s] & (e > 0 ? 1 : 2)
        )
          continue;
        const d = e * (5.75 + (r() - 0.5) * 0.2),
          w = place(s, d);
        if (abs(near(w.x, w.z).d) < 5.3) continue;
        const y = surf(s, d);
        for (let k = 0; k < 2; k++)
          mu.push({
            x: w.x + (r() - 0.5) * 0.2,
            y: y + 0.1 + k * 0.3,
            z: w.z + (r() - 0.5) * 0.2,
            k: 0.27 + r() * 0.11,
            ry: r() * 6,
            rx: r() * 3,
            c: mix(0x77756e, 0x9a958a, r()),
          });
        if (s % 2 === 0) obstacles.push({ x: w.x, z: w.z, s, y, alto: 0.75, rr: 0.42, k: 'riel' });
      }
  }
  inst(
    merge([{ g: cyl([0, -0.4, 0], [0.03, 1.15, 0], 0.055, 0.045, 5), c: 0x6f5a45 }]),
    M.world,
    ps,
    false,
    false,
    130,
  );
  if (V.length) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(V, 3));
    EST.W.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x4a4a46, transparent: true, opacity: 0.6 })));
  }
  inst(rockG[0], M.world, mu, true, true, 160);
  if (tema === 'lodo' || tema === 'tierra') {
    for (let s = 130; s < EST.FIN - 40; s += 3) {
      if (
        vn(s * 0.04, (ST.seed % 17) + 0.5) < (tema === 'lodo' ? 0.55 : 0.74) ||
        abs(at(K, s)) > 0.05 ||
        at(bump, s) > 0.05 ||
        at(hole, s) > 0
      )
        continue;
      const d = (r() < 0.5 ? -1 : 1) * (0.85 + r() * 0.25),
        w = place(s, d);
      const sx = 0.26 + r() * 0.16,
        sz = 0.9 + r() * 1.3,
        // se acuesta sobre el camino, con su cuesta y su caída a los lados
        n = NOR.set(
          (surf(s, d - sx) - surf(s, d + sx)) / (2 * sx),
          1,
          -(surf(s + sz, d) - surf(s - sz, d)) / (2 * sz),
        ).normalize(),
        ry = w.h + (r() - 0.5) * 0.2;
      n.x = -n.x; // `d` crece hacia la izquierda del que maneja
      n.applyAxisAngle(ARR, w.h);
      EU.setFromQuaternion(QN.setFromUnitVectors(ARR, n).multiply(QG.setFromAxisAngle(ARR, ry)), 'XYZ');
      ch.push({
        s,
        d,
        x: w.x,
        y: (surf(s, d) * 2 + surf(s - sz * 0.6, d) + surf(s + sz * 0.6, d)) / 4 + 0.022,
        z: w.z,
        rx: EU.x,
        ry: EU.y,
        rz: EU.z,
        sx,
        sy: 1,
        sz,
      });
    }
    for (const c of ch) (CHA[floor(c.s / 3)] = CHA[floor(c.s / 3)] || []).push({ s: c.s, d: c.d * ANG(c.s), l: c.sz });
    if (ch.length) {
      const g = jig(new T.CircleGeometry(1, 11).rotateX(-PI / 2), 0.0);
      inst(
        g,
        new T.MeshStandardMaterial({
          color: col(tema === 'lodo' ? 0x2c221b : 0x4a2f20),
          roughness: 0.1,
          metalness: 0,
          envMap: EST.env,
          envMapIntensity: 0.5,
          transparent: true,
          opacity: 0.8,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
        ch,
        false,
        true,
        120,
      );
    }
  }
};
export const senales = () => {
  /* todas las señales salen de una hoja de 4 × 8 dibujos y comparten material: una llamada por señal, poste incluido */
  const hoja = document.createElement('canvas');
  hoja.width = 512;
  hoja.height = 1024;
  const H = hoja.getContext('2d'),
    puestas = [];
  const mat = new T.MeshStandardMaterial({ roughness: 0.6, side: T.DoubleSide });
  const pl = (s, e, bg, dib) => {
    const i = puestas.length;
    if (i > 30) return;
    const w = place(s, e * 5.75),
      y = Y(w.x, w.z),
      u0 = (i % 4) / 4,
      v0 = 1 - (floor(i / 4) + 1) / 8;
    H.save();
    H.translate((i % 4) * 128, floor(i / 4) * 128);
    H.beginPath();
    H.rect(0, 0, 128, 128);
    H.clip();
    H.fillStyle = bg;
    H.fillRect(0, 0, 128, 128);
    H.strokeStyle = '#fff';
    H.lineWidth = 7;
    H.strokeRect(5, 5, 118, 118);
    H.fillStyle = H.strokeStyle = '#111';
    H.lineWidth = 8;
    dib(H);
    H.restore();
    const tabla = new T.PlaneGeometry(0.85, 0.85).translate(0, 1.65, 0),
      palo = cyl([0, -0.6, -0.03], [0, 1.9, -0.03], 0.03, 0.03, 6),
      U = tabla.attributes.uv,
      V = palo.attributes.uv;
    for (let k = 0; k < U.count; k++)
      U.setXY(k, u0 + (0.012 + U.getX(k) * 0.976) / 4, v0 + (0.012 + U.getY(k) * 0.976) / 8);
    for (let k = 0; k < V.count; k++) V.setXY(k, 0.875, 0.0625); // último cuadro de la hoja: gris del poste
    const g = new T.Mesh(pegar([tabla, palo]), mat);
    g.castShadow = true;
    g.position.set(w.x, y, w.z);
    g.rotation.y = w.h + PI;
    band(g, w.z - 2, w.z + 2, 170);
    puestas.push(g);
    obstacles.push({ x: w.x, z: w.z, s, y, alto: 1.6, rr: 0.12, k: 'paca', o: g });
  };
  const reloj = (c) => {
      c.beginPath();
      c.arc(64, 64, 34, 0, 7);
      c.stroke();
      c.beginPath();
      c.moveTo(64, 42);
      c.lineTo(64, 64);
      c.lineTo(80, 72);
      c.stroke();
    },
    cuadros = (c) => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) if ((i + j) % 2) c.fillRect(28 + i * 18, 38 + j * 18, 18, 18);
      c.strokeRect(28, 38, 72, 54);
    },
    band2 = (c) => {
      c.fillRect(36, 28, 8, 74);
      c.beginPath();
      c.moveTo(44, 30);
      c.lineTo(98, 46);
      c.lineTo(44, 64);
      c.fill();
    },
    txt =
      (a, k = 44) =>
      (c) => {
        c.font = `900 ${k}px Kanit,Arial`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(a, 64, 68);
      };
  const am = '#f2c21c',
    ro = '#d8321f';
  for (const e of [1, -1]) {
    pl(START - 14, e, am, reloj);
    pl(START + 3, e, ro, band2);
    pl(EST.FIN - 100, e, am, cuadros);
    pl(EST.FIN - 3, e, ro, cuadros);
    pl(EST.FIN + 58, e, ro, txt('STOP', 38));
  }
  for (let k = 1; k * 500 < EST.FIN - START - 120; k++)
    pl(START + k * 500, k % 2 ? 1 : -1, '#f4f1e8', txt((k * 0.5).toFixed(1).replace('.', ',')));
  H.fillStyle = '#b9bec2';
  H.fillRect(384, 896, 128, 128);
  const t = new T.CanvasTexture(hoja);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = BAJO ? 2 : 8;
  mat.map = t;
};
