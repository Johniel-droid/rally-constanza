import * as T from 'three';
import { far, inst } from './bandas.js';
import { malla } from './letreros.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, clamp, coarse, cos, fbm, floor, max, rng, sin, ss, vn } from '../nucleo/mate.js';
import { ST, TH, near, place, terr } from '../pistas/pista.js';
import { BAJO } from '../render/equipo.js';
import { cc, col, mix } from '../render/escena.js';
import { merge, tex } from '../render/geometria.js';
import { M } from '../render/materiales.js';
import { soltar } from '../render/recursos.js';

/* ═════════ LO QUE QUEDA LEJOS ═════════
   El cielo con sus nubes, las tres filas de lomas y el monte a media distancia. Todo se arma al cargar el tramo: en
   carrera no cuesta más que dibujarlo. */

/* un copo de nube, pintado una vez por color; las nubes se hacen estampándolo */
const copo = (c, dura) => {
  const q = document.createElement('canvas');
  q.width = q.height = 64;
  const g = q.getContext('2d'),
    G = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  G.addColorStop(0, `rgba(${c},1)`);
  G.addColorStop(dura, `rgba(${c},.92)`);
  G.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = G;
  g.fillRect(0, 0, 64, 64);
  return q;
};
const rgb = (h) => {
  const c = new T.Color(h);
  return [c.r, c.g, c.b].map((v) => Math.round(v * 255));
};
const entre = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)).join();

const pintarCielo = (th, r) => (g, w, h) => {
  const H = h * 0.5, // el horizonte
    s = th.sky.map(rgb),
    q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, `rgb(${entre(s[0], [0, 0, 0], 0.12)})`);
  q.addColorStop(0.3, `rgb(${s[0]})`);
  q.addColorStop(0.68, `rgb(${s[1]})`);
  q.addColorStop(0.9, `rgb(${entre(s[1], s[2], 0.72)})`);
  q.addColorStop(1, `rgb(${s[2]})`);
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  // dónde cae el sol en el lienzo
  const d = new T.Vector3(...th.sun).normalize(),
    sx = ((Math.atan2(d.z, -d.x) / (2 * PI) + 1) % 1) * w,
    sy = (Math.acos(d.y) / PI) * h,
    k = w / 2048;
  const halo = (R, a, c) => {
    for (const o of [-w, 0, w]) {
      const G = g.createRadialGradient(sx + o, sy, 0, sx + o, sy, R);
      G.addColorStop(0, `rgba(${c},${a})`);
      G.addColorStop(0.35, `rgba(${c},${a * 0.38})`);
      G.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = G;
      g.fillRect(sx + o - R, sy - R, R * 2, R * 2);
    }
  };
  if (th.night) {
    for (let i = 0; i < 620; i++) {
      g.fillStyle = `rgba(235,242,255,${0.15 + r() ** 2 * 0.85})`;
      const v = (r() < 0.07 ? 2.6 : 1.3) * k;
      g.fillRect(r() * w, r() * H * 0.9, v, v);
    }
  } else if (!th.llu && th.nev !== 2) {
    const c = rgb(th.sunC).join();
    halo(520 * k, 0.6, c);
    halo(150 * k, 0.75, '255,250,232');
  }
  // nubes: primero la sombra de abajo, luego el cuerpo y al final la luz del lado del sol
  const oscura = th.night ? [26, 36, 62] : th.llu ? [126, 138, 146] : [150, 164, 186],
    clara = th.night ? [74, 92, 128] : th.llu ? [196, 205, 208] : [250, 248, 244],
    C = [0, 1, 2].map((i) => {
      const L = i * 0.4; // las de atrás, más metidas en el color del aire
      return [
        copo(entre(oscura, s[2], L), 0.5),
        copo(entre(clara, s[2], L * 0.8), 0.45),
        copo(th.night ? '110,128,165' : th.llu ? '214,220,222' : entre([255, 255, 252], rgb(th.sunC), 0.25), 0.3),
      ];
    });
  const nube = (x, y, L, alto, n, f, a) => {
    const P = [];
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1 + (r() - 0.5) * 0.12,
        e = Math.sqrt(max(0, 1 - u * u)),
        R = L * (0.1 + 0.15 * e) * (0.75 + r() * 0.5);
      P.push([x + u * L, y - r() * alto * e - R * 0.2, R]);
      if (e > 0.5) P.push([x + u * L * 0.8, y - alto * e * (0.55 + r() * 0.6), R * 0.85]);
    }
    const hacia = Math.sign(sx - x) * (abs(sx - x) > w / 2 ? -1 : 1);
    g.globalAlpha = a;
    [
      [0, 0.16, 1.08],
      [1, -0.1, 0.94],
      [2, -0.32, 0.56],
    ].forEach(([c, dy, m], capa) => {
      for (const [px, py, R] of P) {
        const v = R * m;
        for (const o of [-w, 0, w])
          if (px + o > -v * 2 && px + o < w + v * 2)
            g.drawImage(
              C[f][c],
              px + o - v * 1.25 + (capa ? hacia * R * 0.16 * capa : 0),
              py + dy * R - v,
              v * 2.5,
              v * 2,
            );
      }
    });
    g.globalAlpha = 1;
  };
  const cuantas = th.llu ? 34 : 24;
  for (let i = 0; i < cuantas; i++) {
    // de lejos a cerca: abajo chiquitas y pegadas, arriba grandes y sueltas
    const t = i / (cuantas - 1),
      y = H * (0.95 - 0.52 * t - r() * 0.08),
      L = (34 + 95 * t * (0.6 + r() * 0.8)) * k * (th.llu ? 1.9 : 1);
    nube(
      r() * w,
      y,
      L,
      L * (0.24 + r() * 0.22),
      7 + floor(r() * 5 + t * 5),
      t < 0.35 ? 2 : t < 0.7 ? 1 : 0,
      th.llu ? 0.55 : 0.9,
    );
  }
  // el aire espeso de abajo se come las nubes que tocan el horizonte
  const b = g.createLinearGradient(0, H * 0.72, 0, H);
  b.addColorStop(0, `rgba(${s[2]},0)`);
  b.addColorStop(1, `rgba(${s[2]},.9)`);
  g.fillStyle = b;
  g.fillRect(0, H * 0.72, w, h);
  if (!th.night && !th.llu) halo(46 * k, 1, '255,255,250');
};

/* tres filas de lomas: cresta quebrada, monte oscuro en las faldas y más aire cuanto más lejos */
const lomas = (th) =>
  [
    [1250, 250, 0.6],
    [860, 150, 0.36],
    [600, 78, 0.13],
  ].forEach(([rr, hh, hz], L) => {
    const p = [],
      c = [],
      ix = [],
      Q = BAJO ? 130 : 300,
      V = BAJO ? 4 : 8,
      A = col(th.hill),
      monte = A.clone().multiplyScalar(0.55).lerp(col(0x1f3d22), 0.25),
      pelado = A.clone().lerp(col(th.g[1]), 0.5),
      F = col(th.sky[2]).lerp(col(th.fog), 0.5),
      MAR = col([0x5f9fb4, 0x3f8aa6, 0x2f7f9c][L]);
    for (let i = 0; i <= Q; i++)
      for (let j = 0; j <= V; j++) {
        const a = ((i % Q) / Q) * 2 * PI,
          k = j / V,
          x = cos(a),
          z = sin(a),
          n = fbm(x * 3.2 + L * 9 + 20, z * 3.2 + 20),
          cresta = 1 - abs(vn(x * 9 + L * 5 + 40, z * 9 + 12) * 2 - 1), // picos y quebradas
          // filos que bajan de la cresta a la falda, con quebradas entre uno y otro
          filo = 1 - abs(vn(x * 15 + L * 7 + 60 + k * 0.8, z * 15 + k * 1.6) * 2 - 1),
          chico = vn(x * 52 + 30, z * 52 + k * 5 + L),
          R2 = rr * (1 - (1 - k) * (0.1 + 0.15 * filo * vn(x * 6 + 70, z * 6 + L * 3))) + (chico - 0.5) * 26 * (1 - k),
          mar = th.mar ? ss(0.2, 0.5, cos(a - (th.marA ?? 0.6))) : 0, // hacia ese lado se abre el mar
          alt = hh * (th.mont || 1) * (1 - mar),
          y =
            -40 +
            (alt * (0.28 + 1.05 * n + 0.34 * cresta * k + 0.1 * (filo - 0.5) * k) + 40 - mar * (14 - L * 4)) *
              k ** 0.85 +
            (chico - 0.5) * alt * 0.05;
        p.push(x * R2, y, z * R2);
        const verde = ss(0.36, 0.62, vn(x * 19 + L, z * 19 + k * 3)) * 0.7 + (1 - filo) * 0.3;
        cc.copy(pelado)
          .lerp(A, 0.5)
          .lerp(monte, clamp(verde * (1 - k * 0.3), 0, 1) * 0.85)
          .multiplyScalar(0.92 + 0.16 * chico)
          .lerp(F, clamp(hz + (1 - k) * 0.3, 0, 1));
        if (mar) cc.lerp(MAR, mar);
        c.push(cc.r, cc.g, cc.b);
        if (i && j) {
          const q = i * (V + 1) + j;
          ix.push(q, q - 1, q - V - 1, q - 1, q - V - 2, q - V - 1);
        }
      }
    const o = malla(p, c, null, ix, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }));
    o.receiveShadow = false;
    far.add(o);
  });

export const horizonte = () => {
  while (far.children.length) soltar(far.children[0]);
  const th = TH,
    n = BAJO || coarse ? 1024 : 2048,
    sk = tex(n, n / 2, pintarCielo(th, rng(ST.seed + 412))),
    m = new T.Mesh(
      new T.SphereGeometry(1900, 40, 20),
      new T.MeshBasicMaterial({ map: sk, side: T.BackSide, fog: false, toneMapped: false }),
    );
  if (EST.FX) m.material.opacity = 0;
  far.add(m);
  if (th.night) {
    const l = new T.Mesh(
      new T.CircleGeometry(48, 28),
      new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.3, 2.6), fog: false, toneMapped: false }),
    );
    l.position.set(520, 640, 1500);
    l.lookAt(0, 0, 0);
    l.scale.setScalar(0.8);
    far.add(l);
  }
  lomas(th);
};

/* ── el monte a media distancia ── copas sencillas, sin tronco ni sombra, donde el suelo ya está pintado de monte */
const copa = (L) => merge(L.map(([g, c]) => ({ g, c, f: (y) => 0.62 + 0.42 * ss(0.2, 4.6, y) })));
const COPAS = {
  ancha: copa([
    [new T.IcosahedronGeometry(2.6, 0).scale(1, 0.82, 1).translate(0, 2.5, 0), 0xffffff],
    [new T.IcosahedronGeometry(1.7, 0).translate(1.7, 1.7, 0.6), 0xe6e6e6],
  ]),
  pino: copa([
    [new T.ConeGeometry(1.9, 4.2, 6).translate(0, 2.9, 0), 0xffffff],
    [new T.ConeGeometry(1.3, 3.4, 6).translate(0, 5.3, 0), 0xffffff],
  ]),
};
export const monte = (r, libre) => {
  const th = TH,
    tipos = ST.arboles || th.trees;
  if (th.mato === 0 || ST.tema === 'arena' || th.dens < 0.25) return;
  const pinos = tipos.filter((q) => q === 'pine').length / tipos.length,
    secos = tipos.some((q) => q === 'cactus' || q === 'cambron'),
    nieve = ST.tema === 'escarcha' || th.nev,
    L = { ancha: [], pino: [] },
    N = floor(EST.N * (BAJO ? 1.1 : coarse ? 1.7 : 2.9) * clamp(th.dens, 0.4, 1.2) * (secos ? 0.35 : 1)),
    fondo = th.night ? 0.8 : 1;
  for (let i = 0; i < N; i++) {
    const w = place(r() * EST.N, (r() < 0.5 ? -1 : 1) * (40 + r() ** 1.15 * 190)),
      q = vn(w.x * 0.0105 + 31, w.z * 0.0105 + 7); // el mismo dibujo con el que se pinta el monte en el suelo
    if (q < 0.53 || r() > ss(0.52, 0.6, q)) continue;
    const n = near(w.x, w.z);
    if (abs(n.d) < 36 || !libre(w.x, w.z, 2.5)) continue;
    const pino = r() < pinos,
      k = (0.8 + r() * 0.75) * (secos ? 0.6 : 1),
      c = mix(pino ? 0x2f5f34 : 0x3c7a2e, pino ? 0x4b7d3c : 0x7da63c, r())
        .lerp(col(th.g[0]), secos ? 0.55 : 0.2)
        .multiplyScalar(fondo);
    if (nieve) c.lerp(col(0xdbe6ee), th.nev ? 0.62 : 0.3);
    L[pino ? 'pino' : 'ancha'].push({
      x: w.x,
      y: terr(w.x, w.z, n) - 0.5,
      z: w.z,
      k,
      sy: k * (0.85 + r() * 0.4),
      ry: r() * 6,
      c,
    });
  }
  for (const q in L) inst(COPAS[q], M.copa, Object.assign(L[q], { adorno: true }), false, false, 430, 120);
};
