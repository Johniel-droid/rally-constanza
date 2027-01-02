import * as T from 'three';
import { INTERIOR } from '../datos/interiores.js';
import { MOD } from '../datos/vehiculos.js';
import { PI, cos, hsh, sin } from '../nucleo/mate.js';
import { BAJO } from '../render/equipo.js';
import { col } from '../render/escena.js';
import { bola, box, cyl, merge, tex } from '../render/geometria.js';
import { luna } from './luna.js';
import { BM, conRebote } from './pintura.js';

/* ═════════ EL CARRO POR DENTRO ═════════
   Tablero, volante, palancas, butacas, jaula, piloto y copiloto. El del jugador (`fino`) lleva además un forro pintado
   en un lienzo (tablero, botonera y puertas), relojes que se mueven y un gallito en el tablero. Los rivales llevan lo
   que se alcanza a ver por la ventana. */
const hex = (c) => '#' + new T.Color(c).getHexString();
const claroQue = (c) => {
  const q = new T.Color(c);
  return q.r * 0.3 + q.g * 0.59 + q.b * 0.11 > 0.5;
};

/* ── el forro ── lienzo de 1024 × 512: arriba la tapa del tablero, en medio el frente y abajo la puerta.
   En el frente, `x` va en metros como en el carro: 0,71 es la puerta del piloto */
const ALTO = { tapa: [0, 150], frente: [150, 384], puerta: [384, 512] };
const pintarForro = (I, c1, c2, n, nombre) => (g, W) => {
  const e = W / 1024;
  g.scale(e, e);
  const X = (x) => ((0.71 - x) / 1.42) * 1024,
    ruido = (x, y, w, h, c, a, paso = 3) => {
      for (let j = 0; j < h; j += paso)
        for (let i = 0; i < w; i += paso) {
          const q = hsh(i + x, j + y * 3);
          if (q > 0.5) {
            g.fillStyle = `rgba(${c},${(q - 0.5) * a})`;
            g.fillRect(x + i, y + j, paso, paso);
          }
        }
    },
    costura = (x0, y, x1, c) => {
      g.strokeStyle = c;
      g.lineWidth = 2;
      g.setLineDash([9, 6]);
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x1, y);
      g.stroke();
      g.setLineDash([]);
    },
    caja = (x, y, w, h, c, r = 6) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.fill();
    },
    txt = (t, x, y, tam, c, al = 'center', f = '700') => {
      g.fillStyle = c;
      g.font = `${f} ${tam}px Kanit,Arial`;
      g.textAlign = al;
      g.textBaseline = 'middle';
      g.fillText(t, x, y);
    },
    tornillo = (x, y) => {
      g.fillStyle = '#9aa1a6';
      g.beginPath();
      g.arc(x, y, 3.6, 0, 7);
      g.fill();
      g.strokeStyle = '#2b2f33';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x - 2.4, y - 1.4);
      g.lineTo(x + 2.4, y + 1.4);
      g.stroke();
    };
  const pinta1 = hex(c1),
    pinta2 = hex(c2),
    sobre1 = claroQue(c1) ? '#15181b' : '#f6efdd';
  // tapa: tela mate que no refleja en el vidrio, con la salida de aire contra el parabrisas
  {
    const [y0, y1] = ALTO.tapa,
      q = g.createLinearGradient(0, y0, 0, y1);
    q.addColorStop(0, '#15181b');
    q.addColorStop(1, '#2b2f34');
    g.fillStyle = q;
    g.fillRect(0, y0, 1024, y1 - y0);
    ruido(0, y0, 1024, y1 - y0, '150,158,166', 0.2);
    for (let i = 0; i < 3; i++) {
      caja(120 + i * 290, 16, 210, 13, '#08090a', 6);
      for (let k = 0; k < 21; k++) {
        g.fillStyle = '#3a4046';
        g.fillRect(124 + i * 290 + k * 10, 17, 2, 11);
      }
    }
    costura(0, y1 - 16, 1024, I.cara === 'carbono' ? pinta2 : '#6d747b');
  }
  // frente
  {
    const [y0, y1] = ALTO.frente,
      H = y1 - y0;
    if (I.cara === 'carbono') {
      g.fillStyle = '#1a1d20';
      g.fillRect(0, y0, 1024, H);
      for (let j = 0; j < H / 6; j++)
        for (let i = 0; i < 1024 / 6; i++) {
          const q = (i + j) % 4;
          g.fillStyle = q < 2 ? '#2b3036' : '#14171a';
          g.fillRect(i * 6, y0 + j * 6, 5.4, 5.4);
        }
      const q = g.createLinearGradient(0, y0, 0, y1);
      q.addColorStop(0, 'rgba(255,255,255,.16)');
      q.addColorStop(0.4, 'rgba(255,255,255,0)');
      q.addColorStop(1, 'rgba(0,0,0,.35)');
      g.fillStyle = q;
      g.fillRect(0, y0, 1024, H);
    } else if (I.cara === 'vinil') {
      g.fillStyle = '#2d3135';
      g.fillRect(0, y0, 1024, H);
      ruido(0, y0, 1024, H, '0,0,0', 0.5);
      ruido(5, y0 + 1, 1018, H - 2, '170,178,186', 0.16, 4);
      costura(0, y0 + 26, 1024, '#8b9298');
      costura(0, y1 - 40, 1024, '#8b9298');
    } else {
      // chapa pintada del color del carro
      const q = g.createLinearGradient(0, y0, 0, y1);
      const c = new T.Color(c1),
        l = (k) =>
          '#' +
          c
            .clone()
            .lerp(new T.Color(k > 0 ? 0xffffff : 0), Math.abs(k))
            .getHexString();
      q.addColorStop(0, l(0.22));
      q.addColorStop(0.25, l(0));
      q.addColorStop(1, l(-0.34));
      g.fillStyle = q;
      g.fillRect(0, y0, 1024, H);
      if (I.cara === 'madera') {
        const ym = y0 + 20,
          hm = H - 74;
        g.fillStyle = '#6a3d1f';
        g.fillRect(0, ym, 1024, hm);
        for (let i = 0; i < 90; i++) {
          g.strokeStyle = `rgba(${i % 3 ? '36,16,6' : '190,120,66'},${0.1 + hsh(i, 2) * 0.3})`;
          g.lineWidth = 1 + hsh(i, 3) * 3;
          g.beginPath();
          const y = ym + hsh(i, 1) * hm;
          g.moveTo(0, y);
          g.bezierCurveTo(300, y + (hsh(i, 4) - 0.5) * 46, 700, y + (hsh(i, 5) - 0.5) * 46, 1024, y);
          g.stroke();
        }
        g.fillStyle = '#c9cfd3';
        g.fillRect(0, ym - 5, 1024, 4);
        g.fillRect(0, ym + hm + 1, 1024, 4);
      } else {
        g.fillStyle = '#d5dade';
        g.fillRect(0, y0 + 30, 1024, 5);
        g.fillRect(0, y1 - 62, 1024, 5);
      }
    }
    // hueco de los relojes
    caja(X(0.54), y0 + 18, X(0.18) - X(0.54), 122, '#0a0c0d', 20);
    g.strokeStyle = I.cara === 'carbono' ? pinta2 : '#a9b1b6';
    g.lineWidth = 4;
    g.stroke();
    // franja del color del carro, menos donde el frente ya va pintado
    if (I.cara === 'carbono' || I.cara === 'vinil') {
      g.fillStyle = pinta2;
      g.fillRect(X(0.14), y0 + 34, 1024, 9);
      g.fillRect(0, y0 + 34, X(0.56), 9);
    }
    // botonera del centro
    const bx = X(0.135),
      bw = X(-0.135) - bx;
    caja(bx, y0 + 50, bw, 132, I.cara === 'carbono' ? '#0e1113' : '#1b1e21', 8);
    g.strokeStyle = '#6d757b';
    g.lineWidth = 2;
    g.stroke();
    for (const [a, b] of [
      [9, 9],
      [bw - 9, 9],
      [9, 123],
      [bw - 9, 123],
    ])
      tornillo(bx + a, y0 + 50 + b);
    ['LUZ', 'AGUA', 'VENT', 'BOMBA'].forEach((t, i) => {
      txt(t, bx + 30 + i * 44, y0 + 112, 11, '#e6ebee');
      caja(bx + 24 + i * 44, y0 + 62, 12, 6, ['#58c46a', '#58c46a', '#f2c21c', '#e0452f'][i], 3);
    });
    txt('ARRANQUE', bx + 46, y0 + 172, 11, '#e6ebee');
    caja(bx + 92, y0 + 126, 90, 42, '#c4261c', 5);
    txt('CORTE', bx + 148, y0 + 140, 13, '#fff');
    txt('GENERAL', bx + 148, y0 + 155, 11, '#fff');
    g.fillStyle = '#f2c21c';
    g.beginPath();
    g.moveTo(bx + 110, y0 + 132);
    g.lineTo(bx + 101, y0 + 149);
    g.lineTo(bx + 109, y0 + 149);
    g.lineTo(bx + 105, y0 + 163);
    g.lineTo(bx + 119, y0 + 144);
    g.lineTo(bx + 111, y0 + 144);
    g.closePath();
    g.fill();
    // lado del copiloto: guantera, nombre del modelo, número y bandera
    const gx = X(-0.2),
      gw = X(-0.64) - gx;
    g.strokeStyle = 'rgba(0,0,0,.55)';
    g.lineWidth = 4;
    g.strokeRect(gx, y0 + 74, gw, 112);
    g.strokeStyle = 'rgba(255,255,255,.14)';
    g.lineWidth = 2;
    g.strokeRect(gx + 3, y0 + 77, gw - 6, 106);
    const oscuro = I.cara === 'carbono' || I.cara === 'vinil' || I.cara === 'madera';
    txt(nombre, gx + 46, y0 + 106, 30, oscuro ? '#eef1f2' : sobre1, 'left', 'italic 900');
    caja(gx + 20, y0 + 132, 62, 42, '#f6efdd', 4);
    txt(n, gx + 51, y0 + 155, 32, '#15181b', 'center', '900');
    {
      const x = gx + 96,
        y = y0 + 132;
      g.fillStyle = '#fff';
      g.fillRect(x, y, 62, 42);
      g.fillStyle = '#17346e';
      g.fillRect(x, y, 26, 16);
      g.fillRect(x + 36, y + 26, 26, 16);
      g.fillStyle = '#c4202c';
      g.fillRect(x + 36, y, 26, 16);
      g.fillRect(x, y + 26, 26, 16);
    }
    caja(gx + 172, y0 + 132, 128, 42, '#ff7d1f', 4);
    txt('RALLY', gx + 236, y0 + 145, 17, '#14211d', 'center', 'italic 900');
    txt('CONSTANZA', gx + 236, y0 + 162, 15, '#14211d', 'center', 'italic 900');
  }
  // puerta: forro cosido, franja del carro, bolsillo y tirador
  {
    const [y0, y1] = ALTO.puerta,
      H = y1 - y0,
      tela = hex(I.asiento[0]);
    g.fillStyle = I.chapa ? pinta1 : '#262a2e';
    g.fillRect(0, y0, 1024, H);
    caja(18, y0 + 14, 988, H - 26, tela, 10);
    ruido(18, y0 + 14, 988, H - 26, '0,0,0', 0.4);
    costura(28, y0 + 24, 996, 'rgba(255,255,255,.5)');
    costura(28, y1 - 22, 996, 'rgba(255,255,255,.5)');
    g.fillStyle = pinta2;
    g.fillRect(18, y0 + 36, 988, 11);
    g.fillStyle = hex(I.asiento[1]);
    g.fillRect(18, y0 + 50, 988, 4);
    caja(560, y0 + 66, 340, 44, 'rgba(0,0,0,.55)', 8);
    g.strokeStyle = 'rgba(255,255,255,.2)';
    g.lineWidth = 2;
    for (let i = 0; i < 17; i++) {
      g.beginPath();
      g.moveTo(566 + i * 20, y0 + 68);
      g.lineTo(586 + i * 20, y0 + 108);
      g.moveTo(586 + i * 20, y0 + 68);
      g.lineTo(566 + i * 20, y0 + 108);
      g.stroke();
    }
  }
};
/* tira que sigue un perfil [alto, fondo] de un lado a otro del carro; en el centro se hunde un poco */
const manto = (perfil, [a, b]) => {
  const N = 18,
    p = [],
    u = [],
    ix = [],
    L = [0];
  perfil.forEach(([y, z], i) => i && L.push(L[i - 1] + Math.hypot(y - perfil[i - 1][0], z - perfil[i - 1][1])));
  const T1 = L[L.length - 1];
  perfil.forEach(([y, z], j) => {
    for (let i = 0; i <= N; i++) {
      const x = 0.71 - (1.42 * i) / N,
        k = (x / 0.71) ** 2;
      p.push(x, y - 0.006 * k, z - 0.035 * k);
      u.push(i / N, 1 - (a + ((b - a) * L[j]) / T1) / 512);
      if (i && j) {
        const q = j * (N + 1) + i;
        ix.push(q, q - 1, q - N - 2, q, q - N - 2, q - N - 1);
      }
    }
  });
  return plano(p, u, ix);
};
const plano = (p, u, ix) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};
const forro = (I, c1, c2, n, nombre) => {
  const W = BAJO ? 512 : 1024,
    m = conRebote(
      new T.MeshStandardMaterial({
        map: tex(W, W / 2, pintarForro(I, c1, c2, n, nombre)),
        roughness: I.cara === 'chapa' ? 0.42 : 0.78,
        side: T.DoubleSide,
      }),
    ),
    G = [
      manto(
        [
          [0.95, 0.94],
          [0.968, 0.76],
          [0.969, 0.6],
          [0.962, 0.562],
        ],
        ALTO.tapa,
      ),
      manto(
        [
          [0.962, 0.562],
          [0.948, 0.545],
          [0.9, 0.538],
          [0.8, 0.552],
          [0.7, 0.6],
        ],
        ALTO.frente,
      ),
    ];
  for (const e of [1, -1]) {
    const [a, b] = ALTO.puerta;
    G.push(
      plano(
        [
          [0.6, 0.945],
          [-0.42, 0.945],
          [0.6, 0.64],
          [-0.42, 0.64],
        ].flatMap(([z, y]) => [e * 0.722, y, z]),
        [0, 1 - a / 512, 1, 1 - a / 512, 0, 1 - b / 512, 1, 1 - b / 512],
        e > 0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2],
      ),
    );
  }
  return G.map((g) => {
    const o = new T.Mesh(g, m);
    o.receiveShadow = true;
    return o;
  });
};

/* piloto y copiloto sentados: casco con visera, cuello, hombros y brazos */
/* de cerca y a plena luz, los blancos se queman: en el interior propio van un poco más bajos */
const bajar = (c) => (claroQue(c) ? new T.Color(c).multiplyScalar(0.74).getHex() : c);
const tripulante = (c2, x, cas, mano) => {
  const o = [],
    q = (c, g) => o.push({ c, g }),
    z = -0.4,
    y = 1.105;
  q(c2, new T.CylinderGeometry(0.185, 0.15, 0.42, 10).scale(1, 1, 0.64).rotateX(-0.12).translate(x, 0.75, z));
  q(
    0xf4efe2,
    new T.CylinderGeometry(0.188, 0.178, 0.06, 10)
      .scale(1, 1, 0.66)
      .rotateX(-0.12)
      .translate(x, 0.85, z - 0.01),
  );
  q(0x15171a, cyl([x, 0.92, z - 0.02], [x, 1.02, z + 0.01], 0.06, 0.06, 8));
  q(cas, bola(0.128, x, y, z + 0.015, 1, 1.04, 1.1, 16));
  q(0x101315, bola(0.115, x, y + 0.002, z + 0.055, 1, 0.5, 1, 12));
  q(cas, box(0.17, 0.05, 0.07, x, y - 0.085, z + 0.115));
  q(c2, bola(0.13, x, y + 0.004, z + 0.012, 0.2, 1.04, 1.1, 16));
  // cinturón de seis puntos, con su hebilla
  for (const e of [-1, 1]) q(0xb3241c, box(0.05, 0.31, 0.012, x + e * 0.085, 0.8, z + 0.12, -0.12));
  q(0xb3241c, box(0.33, 0.045, 0.012, x, 0.655, z + 0.1, -0.12));
  q(0xc9ced2, box(0.06, 0.06, 0.02, x, 0.665, z + 0.108, -0.12));
  mano.forEach(([mx, my, mz], i) => {
    const e = i ? 1 : -1,
      a = [x + e * 0.18, 0.92, z],
      d = [x + e * 0.25, 0.76, z + 0.26],
      m = [x + mx, my, mz];
    q(c2, bola(0.068, ...a, 1, 1, 1, 8));
    q(c2, cyl(a, d, 0.058, 0.05, 8));
    q(c2, bola(0.05, ...d, 1, 1, 1, 8));
    q(c2, cyl(d, m, 0.05, 0.04, 8));
    q(0x1b1d20, bola(0.045, ...m, 1, 1, 1, 8));
  });
  return o;
};
/* butaca de competencia: respaldo con aletas, orejas a la altura del casco y franja al centro */
const butaca = (x, [tela, franja]) => {
  const o = [
    { c: tela, g: box(0.4, 0.58, 0.07, x, 0.84, -0.57, -0.16) },
    { c: tela, g: box(0.29, 0.2, 0.06, x, 1.15, -0.625, -0.12) },
    { c: franja, g: box(0.15, 0.56, 0.012, x, 0.85, -0.528, -0.16) },
    { c: franja, g: box(0.15, 0.17, 0.012, x, 1.15, -0.59, -0.12) },
    { c: tela, g: box(0.42, 0.11, 0.46, x, 0.54, -0.28) },
    { c: franja, g: box(0.15, 0.012, 0.44, x, 0.6, -0.28) },
    // ranuras por donde pasa el cinturón, vistas desde atrás
    ...[-0.08, 0.08].map((d) => ({ c: 0x0b0c0d, g: box(0.07, 0.03, 0.09, x + d, 1.015, -0.6, -0.14) })),
  ];
  for (const e of [-1, 1])
    o.push(
      { c: tela, g: box(0.05, 0.44, 0.19, x + e * 0.2, 0.8, -0.48, -0.16, -e * 0.12) },
      { c: tela, g: box(0.045, 0.17, 0.17, x + e * 0.155, 1.15, -0.55, -0.12, -e * 0.22) },
      { c: tela, g: box(0.06, 0.15, 0.44, x + e * 0.2, 0.6, -0.28) },
      { c: franja, g: box(0.012, 0.42, 0.02, x + e * 0.2, 0.81, -0.385, -0.16) },
    );
  return o;
};
const R0 = 0.162; // las manos van siempre a este radio
const aroDe = (tipo, c2) => {
  const V = [],
    q = (c, g) => V.push({ c, g });
  if (tipo === 'recto') {
    // de competencia: base recta, marca arriba, botones al alcance del pulgar y levas detrás
    q(0x17191c, new T.TorusGeometry(R0, 0.0145, 10, 40, PI * 1.66).rotateZ(-PI * 0.33));
    const x = R0 * cos(-PI * 0.33),
      y = R0 * sin(-PI * 0.33);
    q(0x17191c, cyl([x, y, 0], [-x, y, 0], 0.0145, 0.0145, 8));
    q(c2, new T.TorusGeometry(R0, 0.0158, 10, 6, 0.2).rotateZ(PI / 2 - 0.1));
    for (const a of [0.45, PI - 0.45]) q(0x3a4046, new T.TorusGeometry(R0, 0.0166, 10, 5, 0.34).rotateZ(a - 0.17));
    for (const a of [0.12, PI - 0.12, -PI / 2]) {
      const l = a === -PI / 2 ? 0.135 : 0.155;
      q(0x4a5056, cyl([cos(a) * 0.04, sin(a) * 0.04, 0.012], [cos(a) * l, sin(a) * l, 0], 0.011, 0.008, 6));
    }
    for (const e of [-1, 1]) {
      q(0x23272b, box(0.05, 0.036, 0.02, e * 0.088, -0.006, -0.002));
      q(e > 0 ? 0xf2c21c : 0x3f8fd8, cyl([e * 0.1, 0.0, 0], [e * 0.1, 0.0, -0.02], 0.0065, 0.0065, 10));
      q(e > 0 ? 0xe8e6df : 0xd8321f, cyl([e * 0.078, -0.012, 0], [e * 0.078, -0.012, -0.02], 0.0065, 0.0065, 10));
      q(0x2f353b, box(0.07, 0.03, 0.005, e * 0.11, -0.035, 0.035, 0, 0, -e * 0.3));
    }
  } else {
    const ma = tipo === 'madera';
    q(ma ? 0x7a4522 : 0x1a1c1f, new T.TorusGeometry(R0, ma ? 0.0125 : 0.0152, 10, 48));
    if (ma) {
      // remaches del aro
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 2 * PI;
        q(0xd5dade, cyl([cos(a) * R0, sin(a) * R0, 0], [cos(a) * R0, sin(a) * R0, -0.0138], 0.0032, 0.0032, 6));
      }
    } else q(0xc4261c, new T.TorusGeometry(R0, 0.0162, 10, 5, 0.13).rotateZ(PI / 2 - 0.065));
    for (const a of [0.1, PI - 0.1, -PI / 2]) {
      const m = (r) => [cos(a) * r, sin(a) * r, 0.006];
      q(ma ? 0xc9ced2 : 0x30353a, box(0.125, 0.024, 0.005, ...m(0.097), 0, 0, a));
      for (const r of [0.075, 0.1, 0.125])
        q(0x14171a, cyl([m(r)[0], m(r)[1], 0.0095], [m(r)[0], m(r)[1], 0.0025], 0.0068, 0.0068, 8));
    }
  }
  q(0x23272b, new T.CylinderGeometry(0.046, 0.05, 0.022, 20).rotateX(PI / 2));
  q(tipo === 'recto' ? c2 : 0xf4efe2, new T.CylinderGeometry(0.026, 0.026, 0.028, 18).rotateX(PI / 2));
  q(tipo === 'recto' ? 0xf4efe2 : 0xc4261c, new T.CylinderGeometry(0.012, 0.012, 0.031, 14).rotateX(PI / 2));
  return merge(V);
};
/* un gallito de resorte pegado al tablero: se menea con cada curva */
const gallito = () =>
  merge([
    { c: 0x8f1f14, g: bola(0.021, 0, 0.032, 0, 0.9, 1, 1.25, 12) },
    { c: 0xa8481a, g: bola(0.013, 0, 0.056, -0.014, 0.9, 1.4, 0.9, 10) },
    { c: 0xa8481a, g: bola(0.011, 0, 0.074, -0.018, 1, 1, 1, 10) },
    { c: 0xb8160f, g: box(0.004, 0.014, 0.018, 0, 0.087, -0.017) },
    { c: 0xb8160f, g: box(0.004, 0.011, 0.007, 0, 0.064, -0.03) },
    { c: 0xf2c21c, g: new T.ConeGeometry(0.0045, 0.014, 6).rotateX(-PI / 2).translate(0, 0.073, -0.033) },
    ...[-1, 1].map((e) => ({ c: 0x0b0c0d, g: bola(0.0022, e * 0.0095, 0.077, -0.024, 1, 1, 1, 6) })),
    ...[0, 1, 2].map((i) => ({
      c: [0x1f5c4c, 0x17346e, 0x14171a][i],
      g: box(0.006, 0.036, 0.011, (i - 1) * 0.007, 0.055 - i * 0.003, 0.03 + i * 0.002, 0.55),
    })),
    { c: 0x9aa1a6, g: cyl([0, 0, 0], [0, 0.016, 0], 0.004, 0.004, 6) },
  ]);

export const armarInterior = (caja, { S, mod, c1: p1, c2: p2, n, fino }) => {
  const c1 = fino ? bajar(p1) : p1,
    c2 = fino ? bajar(p2) : p2;
  let lista = null;
  const I = INTERIOR[mod] || INTERIOR[0],
    cre = 0xf4efe2,
    In = new T.Group(),
    casco = new T.Group(),
    vol = new T.Group(),
    pal = new T.Group(),
    manos = [],
    lunas = [],
    IM = fino ? BM.i : BM.c, // el interior propio tiene su material, con la luz que rebota adentro
    jaula = I.jaula === 'c1' ? c1 : I.jaula === 'c2' ? c2 : I.jaula,
    P = [],
    D = [], // lo que solo se distingue desde el asiento: se dibuja nada más en esa cámara
    p = (c, g) => lista.push({ c, g }),
    neg = fino ? 0x2b3035 : 0x15171a,
    gri = fino ? 0x454c53 : 0x24282c,
    met = 0x8b9298,
    hueco = 0x0b0c0d;
  caja.add(In);
  lista = P;
  let muneco = null,
    detalle = null;
  // piso, túnel, consola y patas de la columna
  p(neg, box(1.36, 0.05, 2.3, 0, 0.42, -0.3));
  p(neg, box(0.24, 0.3, 0.95, 0, 0.5, 0.12));
  p(gri, fino ? box(0.26, 0.2, 0.1, 0, 0.6, 0.52, -0.3) : box(0.3, 0.34, 0.1, 0, 0.74, 0.5, -0.3));
  if (!fino) {
    p(neg, box(1.42, 0.07, 0.42, 0, 0.915, 0.74, 0.1));
    p(gri, box(1.42, 0.2, 0.1, 0, 0.82, 0.6, -0.18));
    p(neg, box(0.35, 0.03, 0.2, 0.36, 0.958, 0.56, 0.1));
  }
  P.push(...butaca(0.36, I.asiento), ...butaca(-0.36, I.asiento));
  // jaula: arcos, diagonal, techo y las barras de la puerta, siempre por dentro de la cabina de cada carro
  const C = S.E.cab,
    techo = (z) => {
      const L = C.yr;
      if (z < C.zC) return L[L.length - 1][1] + ((0.99 - L[L.length - 1][1]) * (C.zC - z)) / (C.zC - C.zD);
      for (let i = 1; i < L.length; i++)
        if (z >= L[i][0]) return L[i][1] + ((L[i - 1][1] - L[i][1]) * (z - L[i][0])) / (L[i - 1][0] - L[i][0]);
      return L[L.length - 1][1];
    },
    zh = Math.max(-0.66, C.zC - 0.1), // arco de atrás
    yh = techo(zh) - 0.07,
    xh = Math.min(0.57, C.xC - 0.045),
    xt = Math.min(0.6, C.xB - 0.04),
    yt = techo(0.16) - 0.065,
    xp = C.xA - 0.05,
    tubo = (a, b, r = 0.02) => p(jaula, cyl(a, b, r, r, 8));
  for (const e of [1, -1]) {
    tubo([e * 0.6, 0.4, zh - 0.04], [e * xh, yh, zh]);
    tubo([e * xh, yh, zh], [e * xt, yt, 0.16], 0.018);
    tubo([e * xt, yt, 0.16], [e * xp, 0.92, 0.78], 0.016);
    tubo([e * 0.69, 0.62, -0.6], [e * 0.7, 0.72, 0.6], 0.018);
    if (C.zD < -1.3) tubo([e * xh, yh - 0.04, zh], [e * 0.5, 0.75, -1.25], 0.018);
    if (fino) {
      tubo([e * 0.69, 0.8, -0.6], [e * 0.7, 0.62, 0.6], 0.016);
      // espuma donde queda la cabeza y cinta amarilla en la barra del parabrisas
      const en = (k) => [e * (xt + (xp - xt) * k), yt + (0.92 - yt) * k, 0.16 + 0.62 * k];
      p(0x1b1e21, cyl([e * xh, yh, zh + 0.14], [e * xt, yt, 0.08], 0.027, 0.027, 10));
      for (const k of [0.2, 0.5]) p(0xf2c21c, cyl(en(k), en(k + 0.03), 0.0175, 0.0175, 8));
    }
  }
  tubo([-xh, yh, zh], [xh, yh, zh]);
  tubo([-0.58, 0.5, zh - 0.02], [xh, yh - 0.04, zh], 0.018);
  let forros = [];
  if (fino) {
    forros = forro(I, p1, p2, n, MOD[mod].n);
    In.add(...forros);
    lista = D;
    // visera de los relojes
    const ag = I.reloj === 'agujas';
    p(
      0x1a1d20,
      new T.CylinderGeometry(0.19, 0.19, 0.1, 26, 1, true, PI / 2, PI)
        .rotateX(PI / 2)
        .rotateZ(0)
        .scale(1, 0.5, 1)
        .translate(0.36, 0.9, 0.55),
    );
    p(0x30353a, new T.TorusGeometry(0.19, 0.011, 8, 28, PI).scale(1, 0.5, 1).translate(0.36, 0.9, 0.5));
    if (ag)
      for (const e of [1, -1])
        p(
          0xd5dade,
          new T.TorusGeometry(0.0525, 0.0045, 8, 30).rotateX(0.3).translate(0.36 + e * 0.0675, 0.872, 0.5205),
        );
    // rejillas: redondas en los antiguos, de persiana en los demás
    for (const x of [-0.175, -0.645, 0.645]) {
      if (ag) {
        p(hueco, cyl([x, 0.9, 0.53], [x, 0.9, 0.56], 0.036, 0.036, 18));
        p(0xc9ced2, new T.TorusGeometry(0.037, 0.005, 8, 22).translate(x, 0.9, 0.53));
        for (const k of [-1, 0, 1]) p(0x565d64, box(0.064, 0.004, 0.012, x, 0.9 + k * 0.017, 0.53));
      } else {
        p(hueco, box(0.13, 0.055, 0.02, x, 0.902, 0.534));
        for (const k of [-1, 0, 1]) p(0x565d64, box(0.12, 0.005, 0.016, x, 0.902 + k * 0.015, 0.524, 0.4));
        p(met, box(0.136, 0.004, 0.014, x, 0.931, 0.526));
      }
    }
    // interruptores de la botonera, con su llave de paso y el botón de arranque
    [0.096, 0.035, -0.026, -0.087].forEach((x, i) => {
      p(met, cyl([x, 0.868, 0.53], [x, 0.868, 0.545], 0.011, 0.011, 10));
      p(0xd5dade, cyl([x, 0.868, 0.535], [x, 0.868 + (i === 2 ? -0.012 : 0.012), 0.508], 0.004, 0.0055, 8));
    });
    p(met, cyl([0.074, 0.8, 0.53], [0.074, 0.8, 0.552], 0.022, 0.022, 16));
    p(0xd8321f, cyl([0.074, 0.8, 0.521], [0.074, 0.8, 0.54], 0.016, 0.016, 16));
    // columna, tapa de la consola, radio, guantera y extintor
    p(0x1b1e21, box(0.25, 0.1, 0.03, 0, 0.72, 0.53, -0.25));
    p(0x9df07a, box(0.1, 0.022, 0.006, 0.03, 0.735, 0.512, -0.25));
    for (const x of [0.1, -0.1]) p(0xc9ced2, cyl([x, 0.73, 0.5], [x, 0.73, 0.53], 0.013, 0.013, 12));
    p(met, box(0.05, 0.012, 0.014, -0.57, 0.872, 0.534));
    p(0xc4261c, cyl([-0.02, 0.48, -0.1], [-0.02, 0.48, 0.22], 0.05, 0.05, 12));
    p(0x15181b, cyl([-0.02, 0.48, 0.22], [-0.02, 0.48, 0.27], 0.022, 0.014, 10));
    p(met, cyl([-0.02, 0.48, -0.02], [-0.02, 0.48, 0.0], 0.052, 0.052, 12));
    // pedales y descansapiés del copiloto
    for (const x of [0.25, 0.35, 0.46]) p(met, box(0.06, 0.1, 0.012, x, 0.55, 0.72, 0.5));
    p(0x4a5056, box(0.5, 0.01, 0.3, -0.36, 0.52, 0.62, -0.5));
    // en el techo: caja de los audífonos, con su luz
    const yc = techo(-0.02) - 0.06;
    p(0x1b1e21, box(0.13, 0.035, 0.09, 0, yc, -0.02));
    p(0x58c46a, box(0.01, 0.006, 0.004, 0.04, yc - 0.007, -0.067));
    for (const x of [0.02, -0.02]) p(met, cyl([x, yc - 0.007, -0.064], [x, yc - 0.007, -0.078], 0.008, 0.008, 8));
    // tiradores de las puertas
    for (const e of [1, -1]) {
      p(met, box(0.014, 0.02, 0.13, e * 0.712, 0.86, 0.3));
      p(0xc4261c, box(0.01, 0.018, 0.2, e * 0.712, 0.79, 0.02));
    }
    // aparato de medir el camino, del lado del copiloto
    p(0x14171a, box(0.19, 0.085, 0.05, -0.36, 1.005, 0.6, -0.25));
    p(met, cyl([-0.36, 0.955, 0.63], [-0.36, 0.985, 0.62], 0.012, 0.012, 8));
    for (const x of [-0.29, -0.43]) p(0xf2c21c, cyl([x, 0.976, 0.578], [x, 0.976, 0.568], 0.007, 0.007, 8));
    lista = P;
    detalle = new T.Group();
    detalle.add(new T.Mesh(merge(D), IM));
    muneco = new T.Group();
    muneco.add(new T.Mesh(gallito(), IM));
    muneco.position.set(0.02, 0.965, 0.66);
    detalle.add(muneco);
    In.add(detalle);
    // lunas de los retrovisores de las puertas: enseñan el lado que les toca
    const xe = S.wb(0.6) + 0.13,
      chico = S.E.cua;
    for (const e of [1, -1]) {
      const o = luna(0.166, chico ? 0.088 : 0.096, e > 0 ? 0.6 : 0, e > 0 ? 1 : 0.4, 0, 0.95, chico ? 0.5 : 0.7);
      o.position.set(e * xe, 1.03, 0.5315);
      In.add(o);
      lunas.push([o, e > 0 ? 'espI' : 'espD']);
    }
  }
  // copiloto con libreta
  P.push(
    ...tripulante(c2, -0.36, cre, [
      [-0.1, 0.84, -0.02],
      [0.1, 0.84, -0.02],
    ]),
    { c: 0xb9b4a4, g: box(0.24, 0.005, 0.17, -0.36, 0.865, 0.03, -0.5) },
    { c: 0x2b3035, g: box(0.25, 0.006, 0.18, -0.36, 0.86, 0.032, -0.5) },
  );
  In.add(new T.Mesh(merge(P), IM));
  casco.add(
    new T.Mesh(
      merge(
        tripulante(c2, 0.36, c1, [
          [-0.15, 0.93, 0.3],
          [0.15, 0.93, 0.3],
        ]),
      ),
      IM,
    ),
  );
  In.add(casco);
  // pantalla del tablero y, abajo en el mismo lienzo, la del medidor del copiloto
  let tab = null;
  {
    const k = fino && !BAJO ? 2 : 1,
      cv = document.createElement('canvas');
    cv.width = 256 * k;
    cv.height = 160 * k;
    const x = cv.getContext('2d');
    x.scale(k, k);
    const t = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    const m = new T.MeshBasicMaterial({ map: t }),
      pla = (w, h, v0, v1) => {
        const g = new T.PlaneGeometry(w, h).rotateY(PI),
          u = g.attributes.uv;
        for (let i = 0; i < u.count; i++) u.setY(i, v0 + (v1 - v0) * u.getY(i));
        return g;
      },
      o = new T.Mesh(
        pla(0.27, 0.11, 1 - 104 / 160, 1)
          .rotateX(-0.3)
          .translate(0.36, 0.872, 0.523),
        m,
      );
    if (fino)
      o.add(
        new T.Mesh(
          pla(0.165, 0.045, 0, 50 / 160)
            .rotateX(-0.25)
            .translate(-0.36, 1.012, 0.5715),
          m,
        ),
      );
    In.add(o);
    tab = { g: x, t, o, tipo: I.reloj };
  }
  // volante, columna, palanca de cambios y freno de mano
  vol.add(new T.Mesh(aroDe(I.aro, c2), IM));
  vol.position.set(0.36, 0.905, 0.33);
  vol.rotation.order = 'YXZ';
  vol.rotation.x = -0.36;
  In.add(vol);
  const columna = [{ c: gri, g: cyl([0.36, 0.9, 0.34], [0.36, 0.84, 0.6], 0.024, 0.03, 10) }];
  if (fino)
    for (const e of [1, -1])
      columna.push(
        { c: 0x15181b, g: cyl([0.36, 0.885, 0.4], [0.36 + e * 0.13, 0.9, 0.385], 0.005, 0.006, 6) },
        { c: 0xc9ced2, g: bola(0.008, 0.36 + e * 0.132, 0.9, 0.385, 1, 1, 1, 8) },
      );
  In.add(new T.Mesh(merge(columna), IM));
  const viejo = I.aro !== 'recto';
  pal.add(
    new T.Mesh(
      merge([
        { c: 0xb5bbc0, g: cyl([0, 0, 0], [0, 0.2, 0], 0.009, 0.007, 8) },
        { c: I.aro === 'madera' ? 0x7a4522 : 0x1a1c1f, g: bola(0.026, 0, 0.215, 0, 1, viejo ? 1 : 1.3, 1) },
        { c: 0xf4efe2, g: cyl([0, 0.236, 0], [0, 0.2425, 0], 0.011, 0.009, 10) },
        { c: 0x1b1e21, g: cyl([0, -0.03, 0], [0, 0.06, 0], 0.062, 0.016, 12) },
      ]),
      IM,
    ),
  );
  pal.position.set(0.09, 0.66, 0.3);
  In.add(pal);
  In.add(
    new T.Mesh(
      merge([
        { c: 0xb5bbc0, g: cyl([-0.03, 0.62, 0.2], [-0.03, 0.9, 0.12], 0.009, 0.009, 8) },
        { c: 0xd8321f, g: cyl([-0.03, 0.86, 0.131], [-0.03, 0.98, 0.097], 0.016, 0.015, 10) },
        { c: 0x1b1e21, g: cyl([-0.03, 0.885, 0.124], [-0.03, 0.892, 0.122], 0.0175, 0.0175, 10) },
        { c: 0x1b1e21, g: cyl([-0.03, 0.945, 0.107], [-0.03, 0.952, 0.105], 0.0175, 0.0175, 10) },
      ]),
      IM,
    ),
  );
  // brazos: mano, antebrazo y puño del traje
  for (const e of [1, -1]) {
    const G = new T.Group(),
      gu = 0x1b1d20;
    G.add(
      new T.Mesh(
        merge([
          { c: gu, g: bola(0.036, 0, 0, -0.004, 1, 1.25, 0.9) },
          ...[-0.024, -0.008, 0.008, 0.024].flatMap((y) => [
            { c: 0x2b2f34, g: bola(0.0125, -e * 0.012, y, 0.02, 1.5, 0.95, 1.1, 8) },
            { c: c2, g: bola(0.0075, e * 0.004, y, -0.0325, 1.2, 0.8, 0.5, 8) },
          ]),
          { c: gu, g: bola(0.014, -e * 0.03, 0.026, -0.008, 1.5, 0.9, 1, 8) },
          { c: 0xff7d1f, g: box(0.03, 0.012, 0.004, e * 0.014, -0.002, -0.036) },
        ]),
        IM,
      ),
    );
    const br = new T.Mesh(
      merge([
        { c: gu, g: cyl([0, 0, 0], [0, 0.1, 0], 0.029, 0.036, 10) },
        { c: c2, g: cyl([0, 0.08, 0], [0, 0.55, 0], 0.042, 0.058, 10) },
        { c: 0xf4efe2, g: cyl([0, 0.1, 0], [0, 0.115, 0], 0.0445, 0.0455, 10) },
        { c: c1, g: cyl([0, 0.2, 0], [0, 0.24, 0], 0.0468, 0.0482, 10) },
      ]),
      IM,
    );
    In.add(G, br);
    manos.push({ G, br, e });
  }
  return { In, casco, vol, pal, manos, lunas, tab, muneco, detalle };
};
/* de qué color se ve la lata por dentro */
export const lata = (mod, c1) => {
  const I = INTERIOR[mod] || INTERIOR[0];
  return I.chapa ? col(c1).lerp(col(0x3d444b), 0.66) : col(0x3d444b);
};
