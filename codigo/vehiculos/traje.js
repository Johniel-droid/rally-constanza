import * as T from 'three';
import { PI, abs, floor, max, min } from '../nucleo/mate.js';
import { BAJO } from '../render/equipo.js';

/* ═════════ EL TRAJE IMPRESO ═════════
   El traje se corta como los de verdad: pechera y espalda, dos mangas y dos piernas. Cada pieza tiene su sitio en un
   lienzo y ahí se imprime el dibujo; en otro lienzo igual se marcan las costuras, los acolchados y el tejido, que son los
   que le dan relieve. vehiculos/piel.js sabe qué punto del cuerpo cae en cada sitio. */
const L = 1024;
/* piezas: [x, y, ancho, alto] en el lienzo. Los dibujos van en centímetros del cuerpo, así nada sale estirado */
export const PLANO = [
  [0, 0, 1024, 560],
  [0, 560, 256, 464],
  [256, 560, 256, 464],
  [512, 560, 256, 464],
  [768, 560, 256, 464],
];
const MED = [
  [96, 66],
  [34, 52],
  [34, 52],
  [50, 85],
  [50, 85],
];
const NEGRO = '#14171a';
const hex = (c) => '#' + new T.Color(c).getHexString();
const claro = (c) => {
  const k = new T.Color(c);
  return k.r * 0.3 + k.g * 0.59 + k.b * 0.11;
};
const tono = (c, k) => '#' + new T.Color(c).lerp(new T.Color(k > 0 ? 0xffffff : 0), abs(k)).getHexString();
const azar = (s) => () => {
  s = (s * 16807 + 11) % 2147483647;
  return (s & 0xffff) / 0xffff;
};
/* una pieza con sus dos lienzos a la vez: color y relieve */
const pieza = (g, b, i) => {
  const [X, Y, W, H] = PLANO[i],
    [w, h] = MED[i];
  for (const k of [g, b]) {
    k.save();
    k.beginPath();
    k.rect(X, Y, W, H);
    k.clip();
    k.translate(X, Y);
    k.scale(W / w, H / h);
    k.lineJoin = 'miter';
  }
  const traza = (k, p, cierra) => {
    k.beginPath();
    p.forEach(([x, y], j) => (j ? k.lineTo(x, y) : k.moveTo(x, y)));
    if (cierra) k.closePath();
  };
  const q = {
    w,
    h,
    pol(p, c, alto) {
      traza(g, p, 1);
      g.fillStyle = c;
      g.fill();
      if (alto != null) {
        traza(b, p, 1);
        b.fillStyle = `rgba(${alto > 0 ? '255,255,255' : '0,0,0'},${abs(alto)})`;
        b.fill();
      }
    },
    rec(x, y, a, l, c, alto) {
      q.pol(
        [
          [x, y],
          [x + a, y],
          [x + a, y + l],
          [x, y + l],
        ],
        c,
        alto,
      );
    },
    lin(p, an, c, cap = 'butt') {
      traza(g, p);
      g.lineCap = cap;
      g.lineWidth = an;
      g.strokeStyle = c;
      g.stroke();
    },
    /* costura: un surco con su pespunte a los dos lados */
    cose(p, c = 'rgba(0,0,0,.45)') {
      q.lin(p, 0.22, c);
      traza(b, p);
      b.lineWidth = 0.9;
      b.strokeStyle = 'rgba(255,255,255,.5)';
      b.stroke();
      b.lineWidth = 0.3;
      b.strokeStyle = '#000';
      b.stroke();
      for (const k of [-0.45, 0.45]) {
        g.save();
        g.translate(k, k * 0.6);
        traza(g, p);
        g.setLineDash([0.32, 0.22]);
        g.lineWidth = 0.1;
        g.strokeStyle = 'rgba(255,255,255,.35)';
        g.stroke();
        g.restore();
      }
    },
    /* tela elástica: acordeón */
    acordeon(x, y, a, l, c, n) {
      q.rec(x, y, a, l, c);
      for (let j = 0; j < n; j++) {
        const u = y + (l * j) / n;
        b.fillStyle = '#fff';
        b.fillRect(x, u, a, (l / n) * 0.55);
        b.fillStyle = '#222';
        b.fillRect(x, u + (l / n) * 0.55, a, (l / n) * 0.45);
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(x, u + (l / n) * 0.6, a, (l / n) * 0.4);
      }
    },
    /* almohadilla que se levanta, con sus nervios */
    acolcha(x, y, a, l, c, n = 3) {
      const r = min(a, l) * 0.28;
      for (const [k, f, m] of [
        [g, c, 0],
        [b, 'rgba(255,255,255,.85)', 0],
      ]) {
        k.beginPath();
        k.moveTo(x + r, y + m);
        k.arcTo(x + a, y, x + a, y + l, r);
        k.arcTo(x + a, y + l, x, y + l, r);
        k.arcTo(x, y + l, x, y, r);
        k.arcTo(x, y, x + a, y, r);
        k.closePath();
        k.fillStyle = f;
        k.fill();
      }
      for (let j = 1; j < n; j++) {
        b.fillStyle = '#111';
        b.fillRect(x + a * 0.12, y + (l * j) / n - 0.25, a * 0.76, 0.5);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(x + a * 0.12, y + (l * j) / n - 0.2, a * 0.76, 0.4);
      }
    },
    /* texto centrado en (x, y); `giro` en cuartos de vuelta */
    txt(s, x, y, t, c, giro = 0, filo, tope = 99) {
      g.save();
      g.translate(x, y);
      // la pieza está a otra escala a lo ancho que a lo alto: se corrige para que la letra no salga aplastada
      g.rotate((giro * PI) / 2);
      g.font = `italic 900 ${t}px Kanit,Arial`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (filo) {
        g.lineWidth = t * 0.16;
        g.lineJoin = 'round';
        g.strokeStyle = filo;
        g.strokeText(s, 0, 0, tope);
      }
      g.fillStyle = c;
      g.fillText(s, 0, 0, tope);
      g.restore();
    },
    fin() {
      g.restore();
      b.restore();
    },
  };
  return q;
};
/* camino de escalones, como las pistas de un circuito: baja por la tela dando saltos a escuadra */
const pista = (q, r, x, y, largo, an, c, { salto = 2.4, tramo = 5, ojo = 0, dir = 1 } = {}) => {
  const p = [[x, y]];
  let Y = y,
    X = x;
  const fin = y + largo * dir;
  while ((fin - Y) * dir > 0.5) {
    Y = dir > 0 ? min(fin, Y + tramo * (0.4 + r())) : max(fin, Y - tramo * (0.4 + r()));
    p.push([X, Y]);
    if ((fin - Y) * dir > 0.5) {
      X += (r() < 0.5 ? -1 : 1) * salto * (0.5 + r() * 0.7);
      p.push([X, Y]);
    }
  }
  q.lin(p, an, c, 'square');
  if (ojo) {
    q.rec(X - ojo, Y - ojo, ojo * 2, ojo * 2, c);
    q.rec(X - ojo * 0.45, Y - ojo * 0.45, ojo * 0.9, ojo * 0.9, 'rgba(255,255,255,.75)');
  }
};
/* borde en escalones entre dos telas */
const escalon = (q, r, x0, x1, y, alto, c, abajo, paso = 2) => {
  const p = [[x0, abajo]];
  let Y = y;
  for (let x = x0; x < x1 - 0.01; x += paso) {
    p.push([x, Y], [min(x1, x + paso), Y]);
    Y = y + (r() - 0.5) * alto;
  }
  p.push([x1, abajo]);
  q.pol(p, c);
};
const chispas = (q, r, x, y, a, l, c, n, t = 1) => {
  for (let i = 0; i < n; i++) {
    const w = t * (0.4 + r() * 1.6);
    q.rec(x + r() * a, y + r() * l, w, t * (0.25 + r() * 0.5), c);
  }
};
/* lo que imprime cada diseño. `i` es la pieza; `C` los colores */
const DIBUJOS = [
  // Hombros
  (q, i, C) => {
    q.rec(0, 0, q.w, q.h, C.a);
    if (!i)
      for (const x of [0, 48])
        q.pol(
          [
            [x, 0],
            [x + 48, 0],
            [x + 48, 26],
            [x + 24, 17],
            [x, 26],
          ],
          C.b,
        );
    else if (i < 3) {
      q.rec(0, 0, q.w, 17, C.b);
      q.rec(0, 17, q.w, 1.2, C.n);
    } else q.rec(q.w / 2 - 2, 0, 4, q.h, C.b);
  },
  // Franjas
  (q, i, C) => {
    q.rec(0, 0, q.w, q.h, C.a);
    const c = q.w / 2;
    if (!i)
      for (const x of [0, 48]) {
        q.pol(
          [
            [x + 5, 0],
            [x + 12, 0],
            [x + 9, 66],
            [x + 2, 66],
          ],
          C.b,
        );
        q.pol(
          [
            [x + 43, 0],
            [x + 36, 0],
            [x + 39, 66],
            [x + 46, 66],
          ],
          C.b,
        );
      }
    else {
      q.rec(c - 3.4, 0, 6.8, q.h, C.b);
      for (const e of [-4.4, 3.9]) q.rec(c + e, 0, 0.6, q.h, C.n);
    }
  },
  // Banda cruzada
  (q, i, C) => {
    q.rec(0, 0, q.w, q.h, C.a);
    if (!i)
      for (const [x, e] of [
        [0, 1],
        [48, -1],
      ]) {
        const p = (a) => x + 24 + e * a;
        q.pol(
          [
            [p(-26), 8],
            [p(-26), 22],
            [p(26), 62],
            [p(26), 46],
          ],
          C.b,
        );
        q.pol(
          [
            [p(-26), 24],
            [p(-26), 26],
            [p(26), 66],
            [p(26), 64],
          ],
          C.n,
        );
      }
    else if (i < 3)
      q.pol(
        [
          [0, 18],
          [q.w, 8],
          [q.w, 24],
          [0, 34],
        ],
        C.b,
      );
    else
      q.pol(
        [
          [0, 20],
          [q.w, 8],
          [q.w, 26],
          [0, 38],
        ],
        C.b,
      );
  },
  // Mitades
  (q, i, C) => {
    if (i) q.rec(0, 0, q.w, q.h, i % 2 ? C.b : C.a);
    else {
      q.rec(0, 0, 96, 66, C.a);
      q.rec(24, 0, 48, 66, C.b);
    }
  },
  // Liso
  (q, i, C) => q.rec(0, 0, q.w, q.h, C.a),
  // Circuito
  (q, i, C, r) => {
    q.rec(0, 0, q.w, q.h, C.a);
    if (!i) {
      for (const x of [0, 48]) {
        // hombros negros que bajan en escalones, panel de color a un lado y pistas que corren hacia el cinturón
        escalon(q, r, x, x + 15, 15, 9, C.n, 0);
        escalon(q, r, x + 33, x + 48, 15, 9, C.n, 0);
        escalon(q, r, x + 3, x + 12, 24, 7, C.b, 50);
        q.pol(
          [
            [x + 30, 20],
            [x + 35, 20],
            [x + 35, 34],
            [x + 38, 34],
            [x + 38, 66],
            [x + 31.5, 66],
            [x + 31.5, 42],
            [x + 30, 42],
          ],
          C.b,
        );
        for (let k = 0; k < 3; k++)
          pista(q, r, x + 14 + k * 3.1, 16 + k * 5, 44, [1.1, 0.5, 0.8][k], C.n, { ojo: k === 1 ? 0.7 : 0 });
        pista(q, r, x + 40, 20, 42, 1.3, C.n, { salto: 3 });
        pista(q, r, x + 28, 30, 30, 0.45, C.v, { ojo: 0.6 });
        pista(q, r, x + 7, 30, 34, 0.5, C.a);
        chispas(q, r, x + 8, 40, 34, 20, C.n, 14);
        chispas(q, r, x + 8, 10, 34, 12, C.g, 8);
      }
    } else if (i < 3) {
      escalon(q, r, 0, q.w, 12, 8, C.b, 0);
      escalon(q, r, 0, q.w, 5, 6, C.n, 0);
      q.pol(
        [
          [6, 17],
          [28, 14],
          [28, 41],
          [6, 44],
        ],
        C.n,
      );
      for (let k = 0; k < 4; k++)
        pista(q, r, 3 + k * 9, 14, 34, [0.5, 1, 0.5, 0.8][k], k % 2 ? C.v : C.n, { ojo: 0.55, salto: 1.8 });
      chispas(q, r, 0, 16, q.w, 30, C.g, 12, 0.8);
      escalon(q, r, 0, q.w, 46, 4, C.n, q.h);
    } else {
      // por fuera la franja de color; por dentro negro
      for (const x of [0, q.w - 9]) q.rec(x, 0, 9, q.h, C.n);
      q.pol(
        [
          [19, 0],
          [30, 0],
          [30, 22],
          [33, 22],
          [33, 44],
          [29, 44],
          [29, 85],
          [22, 85],
          [22, 36],
          [19, 36],
        ],
        C.b,
      );
      for (let k = 0; k < 5; k++)
        pista(q, r, 11 + k * 7, 3 + k * 4, 62, [1.3, 0.5, 0.9, 0.5, 1.2][k], k === 1 ? C.v : C.n, {
          ojo: k % 2 ? 0.7 : 0,
          salto: 2.2,
        });
      chispas(q, r, 9, 30, 32, 50, C.n, 18);
    }
  },
  // Fragmentos
  (q, i, C, r) => {
    q.rec(0, 0, q.w, q.h, C.a);
    const c = [C.b, C.n, C.v, C.b, C.g, C.n];
    for (let k = 0; k < (i ? 15 : 34); k++) {
      const x = r() * q.w,
        y = r() * q.h,
        t = 3 + r() * (i ? 9 : 13),
        a = -0.9 + (r() - 0.5) * 0.5,
        u = [Math.cos(a) * t, Math.sin(a) * t];
      q.pol(
        [
          [x, y],
          [x + u[0], y + u[1]],
          [x + u[0] * 0.55 + 2.6, y + u[1] * 0.3 + 2.2],
        ],
        c[k % 6],
      );
    }
  },
  // Camuflaje
  (q, i, C, r) => {
    q.rec(0, 0, q.w, q.h, C.a);
    const t = 1.6;
    for (let k = 0; k < (i ? 60 : 190); k++) {
      const c = [C.b, C.n, C.o, C.b][k % 4];
      let x = floor((r() * q.w) / t) * t,
        y = floor((r() * q.h) / t) * t;
      for (let m = 0; m < 9; m++) {
        q.rec(x, y, t * (1 + floor(r() * 3)), t, c);
        r() < 0.5 ? (x += r() < 0.5 ? -t : t) : (y += r() < 0.5 ? -t : t);
      }
    }
  },
];
const HECHOS = new Map();
/* los dos lienzos del traje de `q`, con el número y el nombre de quien maneja */
export const lienzoTraje = (q, n = 0, nom = '', chico = false) => {
  const k = [q.td, q.t1, q.t2, q.gu, n, nom, chico].join();
  if (HECHOS.has(k)) return HECHOS.get(k);
  const f = BAJO || chico ? 0.5 : 1,
    [cg, cb] = [0, 1].map(() => {
      const c = document.createElement('canvas');
      c.width = c.height = L * f;
      return c;
    }),
    g = cg.getContext('2d'),
    b = cb.getContext('2d');
  g.scale(f, f);
  b.scale(f, f);
  b.fillStyle = '#777';
  b.fillRect(0, 0, L, L);
  const os = claro(q.t1) < 0.06,
    C = {
      a: hex(q.t1),
      b: hex(q.t2),
      n: os ? '#c9ced2' : NEGRO, // trazos
      v: hex(claro(q.gu) < 0.03 ? 0x8b3fd6 : q.gu),
      g: tono(q.t1, os ? 0.3 : -0.28),
      o: tono(q.t2, -0.45),
    },
    r = azar(7 + q.td * 31),
    dib = DIBUJOS[q.td] || DIBUJOS[4],
    s = nom || 'GO RALLY';
  for (let i = 0; i < 5; i++) {
    const p = pieza(g, b, i);
    dib(p, i, C, r);
    if (!i) {
      for (const x of [0, 48]) {
        // hombro, costado y cinturón
        p.cose([
          [x, 17],
          [x + 13, 13],
          [x + 19, 7],
        ]);
        p.cose([
          [x + 48, 17],
          [x + 35, 13],
          [x + 29, 7],
        ]);
        p.acordeon(x - 3.5, 20, 7, 31, NEGRO, 13);
        p.acordeon(x + 44.5, 20, 7, 31, NEGRO, 13);
        p.rec(x, 51.3, 48, 3.6, NEGRO, 0.9);
        p.rec(x, 51.3, 48, 0.35, 'rgba(255,255,255,.25)');
        p.rec(x, 0, 48, 7.2, NEGRO, 0.5); // cuello
        p.cose([
          [x, 7.4],
          [x + 48, 7.4],
        ]);
      }
      // adelante: cierre con su solapa, parches y el número
      p.rec(22.9, 7, 2.2, 44, tono(q.t1, os ? 0.16 : -0.14), 0.8);
      p.lin(
        [
          [24, 7],
          [24, 51],
        ],
        0.35,
        '#8d9499',
      );
      p.rec(22.6, 51.5, 2.8, 3.2, '#c3c9cd', 1);
      p.rec(28, 18.6, 9, 4.4, NEGRO, 0.9);
      p.txt('GO RALLY', 32.5, 20.9, 2.4, '#fff', 0, null, 8);
      p.rec(12.6, 18.6, 6.4, 4.4, '#f4efe2', 0.9);
      p.txt(String(n), 15.8, 20.9, 4, NEGRO);
      // atrás: nombre arriba y el número grande
      p.acordeon(61, 38, 22, 12, NEGRO, 7);
      p.txt(s, 72, 15.5, 4.6, '#fff', 0, NEGRO, 24);
      p.txt(String(n), 72, 27.5, 17, hex(q.t2), 0, claro(q.t2) > 0.35 ? NEGRO : '#fff');
    } else if (i < 3) {
      const m = p.w / 2;
      // codera, puño y el nombre corriendo por el antebrazo
      p.acordeon(0, 22, 7, 9, NEGRO, 6);
      p.acordeon(p.w - 7, 22, 7, 9, NEGRO, 6);
      p.acolcha(i === 1 ? m + 2 : m - 11, 23, 9, 9, NEGRO, 4);
      p.txt(i === 1 ? s : 'GO RALLY', m + (i === 1 ? -3 : 3), 37, 4.4, C.v, i === 1 ? 3 : 1, '#fff', 17);
      p.acordeon(0, 48.5, p.w, 4, NEGRO, 4);
      p.cose([
        [0, 1],
        [p.w, 1],
      ]);
      p.cose(
        [
          [m, 2],
          [m, 22],
        ],
        'rgba(0,0,0,.25)',
      );
    } else {
      // rodillera grande adelante, tela elástica detrás y refuerzo por dentro
      const m = p.w / 2,
        F = i === 3 ? m - 12.5 : m + 12.5; // el frente
      p.acordeon(i === 3 ? m + 6 : m - 20, 34, 14, 13, NEGRO, 8);
      p.acolcha(F - 6.5, 30, 13, 24, NEGRO, 5);
      p.acolcha(F - 4.2, 33, 8.4, 9, hex(q.t2), 3);
      p.txt('RALLY', m, 18, 7, '#fff', 1, NEGRO, 22);
      p.cose(
        [
          [m, 30],
          [m, 84],
        ],
        'rgba(0,0,0,.3)',
      );
      p.cose([
        [0, 1],
        [p.w, 1],
      ]);
      p.rec(0, 66, p.w, 20, NEGRO, 0.3);
    }
    p.fin();
  }
  // suciedad y desgaste muy leves, para que no parezca recién planchado
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${i % 3 ? '60,40,24' : '255,255,255'},${0.02 + r() * 0.035})`;
    g.beginPath();
    g.ellipse(r() * L, r() * L, 4 + r() * 34, 2 + r() * 12, r() * 3, 0, 7);
    g.fill();
  }
  // el tejido
  b.globalAlpha = 0.07;
  for (let y = 0; y < L; y += 4) {
    b.fillStyle = y % 8 ? '#fff' : '#000';
    b.fillRect(0, y, L, 2);
  }
  const t = { map: new T.CanvasTexture(cg), bump: chico ? null : new T.CanvasTexture(cb) };
  t.map.encoding = T.sRGBEncoding;
  for (const x of [t.map, t.bump]) if (x) x.anisotropy = BAJO ? 1 : 4;
  HECHOS.set(k, t);
  if (HECHOS.size > 5) {
    const [a, v] = HECHOS.entries().next().value;
    v.map.dispose();
    if (v.bump) v.bump.dispose();
    HECHOS.delete(a);
  }
  return t;
};
export const telaTraje = (t, mas = {}, con = (m) => m) =>
  con(
    new T.MeshStandardMaterial({
      map: t.map,
      bumpMap: t.bump,
      bumpScale: 0.0035,
      vertexColors: true,
      roughness: 0.78,
      metalness: 0,
      side: T.DoubleSide,
      ...mas,
    }),
  );
