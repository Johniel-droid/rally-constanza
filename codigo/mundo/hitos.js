import * as T from 'three';
import { inst } from './bandas.js';
import { vivos } from './lugares.js';
import { rockG } from './plantas.js';
import { choca, monta, pone } from './sitio.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, clamp, cos, floor, hsh, lerp, sin, ss, vn } from '../nucleo/mate.js';
import { K, ST, START, Y, at, place } from '../pistas/pista.js';
import { col, mix } from '../render/escena.js';
import { box, cyl, jig, merge, tex } from '../render/geometria.js';
import { M } from '../render/materiales.js';

/* ═════════ HITOS ═════════
   Lo que se ve en un solo lugar del país. Montecristi: El Morro, una loma de cima plana junto al mar. Samaná: el Salto de
   El Limón. Dajabón: las pirámides blancas que marcan la frontera. Bahoruco: los túneles de donde sale el larimar.
   Puerto Plata: el faro de hierro. */

/* cuánto falta desde un punto hasta la parte más cercana del camino, mirando el tramo entero */
const lejos = (x, z) => {
  let m = 1e9;
  for (let s = 0; s < EST.N; s += 12) {
    const q = place(s, 0);
    m = Math.min(m, (q.x - x) ** 2 + (q.z - z) ** 2);
  }
  return Math.sqrt(m);
};
/* busca sitio grande a un lado del camino, dentro del trozo [f0, f1] */
const solar = (f0, f1, d0, d1, radio) => {
  for (let d = d0; d <= d1; d += 15)
    for (let s = floor(EST.N * f0); s < EST.N * f1; s += 24)
      for (const e of [1, -1]) {
        const w = place(s, e * d);
        if (lejos(w.x, w.z) > radio) return { x: w.x, z: w.z, h: w.h, e, s };
      }
  return null;
};

/* loma hecha de anillos [radio, altura]; `forma(j, a)` devuelve cuánto se estira el radio, cuánto sube y el color */
const loma = (PE, sx, sz, forma) => {
  const R = 46,
    p = [],
    c = [],
    ix = [],
    v = new T.Color();
  PE.forEach(([r, y], j) => {
    for (let i = 0; i <= R; i++) {
      const a = ((i % R) / R) * 2 * PI,
        [f, h] = forma(j, a, v);
      p.push(sin(a) * r * f * sx, y + h, cos(a) * r * f * sz);
      v.multiplyScalar(0.86 + 0.28 * hsh(i % R, j));
      c.push(v.r, v.g, v.b);
      if (i && j) {
        const q = j * (R + 1) + i;
        ix.push(q, q - 1, q - R - 1, q - 1, q - R - 2, q - R - 1);
      }
    }
  });
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g = g.toNonIndexed(); // cada cara con su propia luz, como el resto del paisaje
  g.computeVertexNormals();
  return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
};
const ruido = (a, k, j) => vn(cos(a) * k + 9, sin(a) * k + j) - 0.5;

/* loma de cima plana: falda verde, farallón claro y meseta */
const mesa = () => {
  const w = solar(0.9, 0.99, 205, 430, 198) || solar(0.5, 0.99, 205, 500, 198);
  if (!w) return;
  const falda = col(0x6f7f43),
    seco = col(0xa08f58),
    roca = col(0xb09468),
    cima = col(0x7f8b4a),
    m = loma(
      [
        [150, -46],
        [122, -6],
        [104, 8],
        [92, 21],
        [83, 33],
        [77, 44],
        [74, 62],
        [72, 76],
        [67, 81],
        [44, 83],
        [20, 85],
        [0, 85],
      ],
      1.25,
      0.85,
      (j, a, v) => {
        const n = ruido(a, 2.1, j * 0.05),
          q = ruido(a, 7, j * 0.4);
        v.copy(falda)
          .lerp(seco, clamp(0.35 + n + q, 0, 1))
          .lerp(roca, ss(4.2, 5.2, j) * (1 - ss(7, 8, j)))
          .lerp(cima, ss(7.4, 8.4, j));
        return [1 + n * 0.34 + q * (j < 5 ? 0.12 : 0.07), (j > 1 && j < 8 ? q * 5 : 0) + sin(a + 1) * 3 * ss(5, 8, j)];
      },
    );
  m.position.set(w.x, Y(w.x, w.z), w.z);
  m.rotation.y = w.h;
  m.name = 'hito';
  EST.W.add(m);
};

/* salto de agua: una loma con un corte de piedra por el que cae, bruma abajo y poza */
const cascada = (r, used) => {
  const w = solar(0.3, 0.72, 62, 140, 52);
  if (!w) return;
  const g = new T.Group(),
    H = 37,
    o = place(w.s - 30, 0);
  // claro entre el camino y el agua, para que se vea al acercarse
  for (const v of [-46, -22, 4]) {
    const q = place(w.s + v, 0);
    for (let u = 0; u < 7; u++) used.push({ x: lerp(w.x, q.x, u / 7), z: lerp(w.z, q.z, u / 7), r: 16 - u });
  }
  used.push({ x: w.x, z: w.z, r: 44 });
  const verde = col(0x3a7a32),
    claro = col(0x6c9c40),
    roca = col(0x565c50),
    musgo = col(0x3f5a36),
    cerro = loma(
      [
        [66, -30],
        [50, -5],
        [42, 4],
        [37, 13],
        [33, 22],
        [29, 31],
        [23, 37],
        [12, 41],
        [0, 42],
      ],
      1.15,
      1,
      (j, a, v) => {
        const n = ruido(a, 2.4, j * 0.2),
          q = ruido(a, 8, j * 0.7),
          b = abs(a > PI ? a - 2 * PI : a), // rumbo respecto al frente
          corte = (1 - ss(0.3, 0.72, b)) * (1 - ss(5.5, 7, j)) * ss(0, 1, j);
        v.copy(verde)
          .lerp(claro, clamp(0.4 + n + q, 0, 1))
          .lerp(roca, clamp(ss(0.08, 0.4, corte) * 1.2, 0, 1) * (1 - ss(5, 6.5, j)))
          .lerp(musgo, corte * clamp(q * 2 + 0.3, 0, 1) * 0.6);
        return [(1 + n * 0.3 + q * 0.14) * (1 - corte * (0.68 - j * 0.05)), q * 4 * ss(0, 2, j)];
      },
    );
  const mata = [];
  for (let i = 0; i < 90; i++) {
    const a = 0.8 + hsh(i, 1) * 4.7,
      u = hsh(i, 2),
      d = lerp(12, 46, u),
      y = u < 0.5 ? lerp(41, 30, u * 2) : lerp(30, 0, u * 2 - 1),
      k = 1.5 + hsh(i, 3) * 2.4;
    mata.push({
      g: jig(new T.IcosahedronGeometry(k, 1), 0.5, i)
        .scale(1, 0.8, 1)
        .translate(sin(a) * d * 1.02, y - 2.5, cos(a) * d * 0.9),
      c: mix(0x2f6a2b, 0x6fa23e, hsh(i, 4)),
    });
  }
  const verdor = new T.Mesh(merge(mata), M.world);
  const t = tex(64, 256, (q) => {
    q.clearRect(0, 0, 64, 256);
    for (let i = 0; i < 230; i++) {
      const x = 4 + hsh(i, 1) * 56,
        l = 20 + hsh(i, 2) * 90,
        y = hsh(i, 3) * 256;
      q.fillStyle = `rgba(${225 + hsh(i, 4) * 30},245,255,${0.16 + 0.34 * hsh(i, 5)})`;
      for (const o of [0, -256]) q.fillRect(x, y + o, 1 + hsh(i, 6) * 3.4, l);
    }
  });
  t.wrapT = T.RepeatWrapping;
  t.repeat.set(1, 1.6);
  const agua = new T.Mesh(
    new T.CylinderGeometry(3.2, 4.8, H, 12, 1, true, -PI / 2.3, PI / 1.15),
    new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: 0xeaf6fa }),
  );
  agua.position.set(0, H / 2 + 1, 16);
  const poza = new T.Mesh(
    new T.CircleGeometry(11, 22).rotateX(-PI / 2),
    new T.MeshLambertMaterial({ color: col(0x3f9a96), transparent: true, opacity: 0.9 }),
  );
  poza.position.set(0, 1.4, 25);
  const b = tex(64, 64, (q) => {
    const f = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, 'rgba(255,255,255,.75)');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = f;
    q.fillRect(0, 0, 64, 64);
  });
  const bruma = [0, 1, 2].map((i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: b, transparent: true, depthWrite: false, opacity: 0.5 }));
    s.position.set((i - 1) * 4, 3.5 + i, 23);
    s.scale.setScalar(11 + i * 2);
    return s;
  });
  g.add(cerro, verdor, agua, poza, ...bruma);
  g.position.set(w.x, Y(w.x, w.z), w.z);
  g.rotation.y = Math.atan2(o.x - w.x, o.z - w.z);
  g.name = 'hito';
  EST.W.add(g);
  vivos.push((dt, tt) => {
    t.offset.y = (t.offset.y + dt * 0.55) % 1;
    bruma.forEach((s, i) => (s.material.opacity = 0.42 + 0.12 * sin(tt * 1.3 + i * 2)));
  });
};

/* pirámides de la frontera, a la orilla, cada pocos cientos de metros */
const frontera = (r, used, libre) => {
  const L = [],
    G = merge([
      { g: new T.CylinderGeometry(0.16, 0.62, 1.9, 4).rotateY(PI / 4).translate(0, 0.95, 0), c: 0xf2efe6 },
      { g: box(1.5, 0.28, 1.5, 0, 0.1, 0), c: 0xd8d2c4 },
      { g: box(0.46, 0.3, 0.05, 0, 0.9, 0.3, -0.22), c: 0x2c3a52 },
    ]);
  for (let s = START + 90; s < EST.FIN - 40; s += 230) {
    const w = pone(used, libre, s, L.length % 2 ? -8.6 : 8.6, 1);
    if (!w) continue;
    L.push({ x: w.x, y: w.y - 0.1, z: w.z, k: 1.3, ry: w.ry - PI / 2 });
    choca(w, w.s, 0.75, 1.8, 'piedra');
  }
  inst(G, M.world, L, true, true, 220);
};

/* la mina: escombreras con piedra azul, techos de zinc sobre los pozos y el torno para subir los cubos */
const mina = (r, used, libre) => {
  const az = [],
    pozo = [
      { g: box(4.6, 0.08, 4.2, 0, 2.9, 0, 0.14), c: 0xa9b0b4 },
      { g: box(2.1, 0.5, 2.1, 0, 0.05, 0), c: 0x6f5a44 },
      { g: box(1.5, 0.52, 1.5, 0, 0.07, 0), c: 0x0d0b0a },
      { g: cyl([-1.5, 1.45, 0], [1.5, 1.45, 0], 0.12, 0.12, 8), c: 0x8a6a45 },
      { g: cyl([-0.35, 1.45, 0], [0.35, 1.45, 0], 0.26, 0.26, 9), c: 0xc9b98e },
      { g: cyl([0, 1.3, 0], [0, 0.5, 0], 0.02, 0.02, 4), c: 0xc9b98e },
    ];
  for (const x of [-2, 2])
    for (const z of [-1.8, 1.8])
      pozo.push({ g: cyl([x, -0.5, z], [x, 2.9 - z * 0.14, z], 0.08, 0.07, 5), c: 0x6b4d33 });
  for (const x of [-1.4, 1.4]) pozo.push({ g: cyl([x, 0, 0], [x, 1.6, 0], 0.07, 0.07, 5), c: 0x6b4d33 });
  let n = 0;
  for (let s = floor(EST.N * 0.7); s < EST.N - 70 && n < 7; s += 14) {
    const e = n % 2 ? -1 : 1;
    if (abs(at(K, s)) > 0.03) continue;
    const w = pone(used, libre, s, e * (11 + r() * 3), 3.2);
    if (!w) continue;
    monta(pozo, w.x, w.z, w.ry + r() * 0.5, 260);
    choca(w, w.s, 2.1, 2.6);
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.3,
        d = 2.8 + r() * 3.4,
        x = w.x + cos(a) * d,
        z = w.z + sin(a) * d;
      if (lejos(x, z) < 6.4) continue;
      const k = 0.14 + r() ** 2 * 0.5;
      az.push({
        x,
        y: Y(x, z) + k * 0.3,
        z,
        k,
        ry: r() * 6,
        c: r() < 0.5 ? mix(0x4fb6d2, 0xbfeaf0, r()) : mix(0x8d8577, 0x5f584c, r()),
      });
    }
    n++;
    s += 70;
  }
  inst(rockG[0], M.world, az, true, true, 150);
};

/* faro de hierro: fuste calado, balcón y linterna */
export const faro = () => {
  const P = [
    { g: new T.CylinderGeometry(4, 4.3, 1.4, 10).translate(0, 0.3, 0), c: 0xe9e3d2 },
    { g: cyl([0, 0.8, 0], [0, 19.5, 0], 1.25, 0.85, 14), c: 0xf4d06a },
    { g: new T.CylinderGeometry(2.5, 1.5, 0.8, 14).translate(0, 19.6, 0), c: 0xffffff },
    { g: cyl([0, 20, 0], [0, 22.4, 0], 1.15, 1.15, 10), c: 0x9fc4cf },
    { g: new T.ConeGeometry(1.7, 1.5, 10).translate(0, 23.1, 0), c: 0xb5342a },
    { g: new T.TorusGeometry(2.45, 0.05, 5, 20).rotateX(PI / 2).translate(0, 20.9, 0), c: 0xffffff },
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      x = cos(a),
      z = sin(a);
    P.push(
      { g: cyl([x * 3.2, 0.9, z * 3.2], [x * 1.9, 19.3, z * 1.9], 0.11, 0.09, 5), c: 0xffffff },
      { g: cyl([x * 2.45, 20, z * 2.45], [x * 2.45, 20.9, z * 2.45], 0.04, 0.04, 4), c: 0xffffff },
    );
    for (let j = 0; j < 4; j++) {
      const b = a + PI / 4,
        y0 = 1 + j * 4.6,
        y1 = y0 + 4.6,
        q = (y) => lerp(3.2, 1.9, (y - 0.9) / 18.4);
      P.push({ g: cyl([x * q(y0), y0, z * q(y0)], [cos(b) * q(y1), y1, sin(b) * q(y1)], 0.05, 0.05, 4), c: 0xffffff });
    }
  }
  return P;
};
const HITO = { mesa, cascada, frontera, mina };
export const hitos = (r, used, libre) => HITO[ST.hito] && HITO[ST.hito](r, used, libre);
