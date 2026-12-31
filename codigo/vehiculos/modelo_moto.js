import { comun } from '../render/recursos.js';
import * as T from 'three';
import { MOTOS } from '../datos/vehiculos.js';
import { PI, abs, cos, lerp, max, min, sin } from '../nucleo/mate.js';
import { ground } from '../pistas/pista.js';
import { S } from '../render/escena.js';
import { bola, box, cyl, merge, pegar, miembro, tex } from '../render/geometria.js';
import { puffP } from '../render/particulas.js';
import { EST } from '../nucleo/estado.js';
import { BM, GM, chapaMoto } from './pintura.js';

// perfil lateral [z,y] extruido a lo ancho; x es el centro
const ladoM = (pts, w, x = 0, bev = 0.012) => {
  const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1])));
  const g = new T.ExtrudeGeometry(s, {
    depth: max(0.004, w - 2 * bev),
    bevelEnabled: bev > 0,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2,
    steps: 1,
  });
  g.translate(0, 0, -max(0.004, w - 2 * bev) / 2);
  g.rotateY(-PI / 2);
  g.translate(x, 0, 0);
  return g;
};
const tuboM = (pts, r, seg = 20) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), seg, r, 8);
const ruedaM = (aro = 0x2b2d30) => {
  const P = [],
    a = (k, c, g) => P.push({ k, c, g: g.rotateY(PI / 2) }),
    blk = 0x1a1918;
  a('c', blk, new T.TorusGeometry(0.295, 0.056, 9, 36));
  for (let i = 0; i < 26; i++) {
    const t = (i / 26) * 2 * PI;
    for (const e of i % 2 ? [-0.042, 0.042] : [0])
      a(
        'c',
        0x232120,
        box(0.046, 0.03, i % 2 ? 0.034 : 0.05, 0, 0.35, 0)
          .translate(0, 0, e)
          .rotateZ(t),
      );
  }
  a('m', aro, new T.TorusGeometry(0.246, 0.016, 6, 36));
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * 2 * PI;
    a(
      'm',
      0xc9ced2,
      cyl(
        [0.035 * cos(t + 1), 0.035 * sin(t + 1), i % 2 ? 0.035 : -0.035],
        [0.24 * cos(t), 0.24 * sin(t), 0],
        0.0035,
        0.0035,
        3,
      ),
    );
  }
  a('m', 0xb0b6ba, new T.CylinderGeometry(0.036, 0.036, 0.13, 12).rotateX(PI / 2));
  a('m', 0x9aa0a5, new T.RingGeometry(0.075, 0.118, 24).translate(0, 0, 0.062));
  a('m', 0x9aa0a5, new T.RingGeometry(0.075, 0.118, 24).rotateY(PI).translate(0, 0, 0.058));
  return P;
};
const RUEDA = {};
const numM = (n, bg, fg) =>
  tex(128, 96, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    g.fillStyle = fg;
    g.font = 'italic 900 74px Kanit,Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(n, w / 2, h / 2 + 5, w * 0.9);
  });
export function hacerMoto({ c1, c2, c3 = 0xf4efe4, rc = 0x2b2d30, n, ghost, mm = 0, md = 0, cas = null, aca = 0 }) {
  const Mo = MOTOS[mm] || MOTOS[0],
    cH = cas ?? c1,
    cP = [c1, c1, c2, c1][md] ?? c1,
    cQ = [c2, c1, c1, c3][md] ?? c2,
    cR = [c3, c2, c3, c2][md] ?? c3;
  const root = new T.Group(),
    body = new T.Group(),
    fork = new T.Group(),
    rider = new T.Group(),
    hd = new T.Group(),
    rear = new T.Group(),
    front = new T.Group(),
    legs = [new T.Group(), new T.Group()];
  root.rotation.order = 'YXZ';
  root.add(body, rear);
  body.add(fork, rider);
  fork.add(front);
  rider.add(hd, ...legs);
  rear.position.set(0, 0.36, -0.72);
  front.position.set(0, 0.36, 0.76);
  const blk = 0x1c1b1b,
    dos = Mo.dos,
    tb = Mo.tubo,
    asi = Mo.asi ?? 0x1c1b1b,
    pan = Mo.panel ?? cR,
    gu2 = tb ? 0.036 : 0.031,
    sil = 0xc3c8cc,
    wht = cR,
    gold = 0xc08a2e,
    skin = 0x9a6544,
    al = tb ? c1 : mm === 0 ? 0xc4c9cd : 0x9ca2a8;
  const fin = (G, P) => {
    if (!BM.gl) BM.gl = comun(BM.g.clone());
    for (const k of ['g', 'gl', 'm', 'c']) {
      const q = P.filter((p) => p.k === k);
      if (!q.length) continue;
      const o = new T.Mesh(merge(q), ghost ? GM : k === 'g' && aca ? chapaMoto(aca, EST.env) : BM[k]);
      // las piezas mínimas (hebillas, tacones) no dan sombra propia: la tapa la del resto
      o.castShadow = !ghost && o.geometry.attributes.position.count > (k === 'c' ? 3000 : 400);
      o.receiveShadow = !ghost;
      o.frustumCulled = false;
      G.add(o);
    }
  };
  let P;
  // las dos ruedas, y las de todas las motos con el mismo rin, comparten malla
  if (!RUEDA[rc]) {
    fin(rear, ruedaM(rc));
    if (!ghost) RUEDA[rc] = comun(rear.children.map((o) => ({ g: o.geometry, m: o.material })));
  }
  for (const G of [rear, front])
    if (!G.children.length)
      for (const q of RUEDA[rc] || []) {
        const o = new T.Mesh(q.g, ghost ? GM : q.m);
        o.castShadow = o.receiveShadow = !ghost;
        o.frustumCulled = false;
        G.add(o);
      }
  if (ghost && !front.children.length) fin(front, ruedaM(rc));
  // cuadro, motor, escape
  P = [];
  const a = (k, c, g) => P.push({ k, c, g });
  for (const e of [-1, 1]) {
    a(
      'm',
      al,
      tuboM(
        [
          [0, 0.98, 0.44],
          [e * 0.08, 0.86, 0.34],
          [e * 0.13, 0.72, 0.06],
          [e * 0.12, 0.58, -0.17],
          [e * 0.11, 0.4, -0.2],
        ],
        tb ? 0.019 : mm === 0 ? 0.033 : 0.026,
      ),
    );
    if (tb)
      a(
        'm',
        al,
        tuboM(
          [
            [0, 0.92, 0.45],
            [e * 0.09, 0.74, 0.3],
            [e * 0.12, 0.6, 0.02],
            [e * 0.115, 0.5, -0.18],
          ],
          0.013,
        ),
      );
    a(
      'm',
      al,
      tuboM(
        [
          [0, 0.94, 0.45],
          [e * 0.05, 0.66, 0.38],
          [e * 0.09, 0.36, 0.26],
          [e * 0.1, 0.3, 0.02],
          [e * 0.11, 0.36, -0.18],
        ],
        0.019,
      ),
    );
    a('m', al, cyl([e * 0.1, 0.72, -0.12], [e * 0.075, 0.9, -0.62], 0.014));
    a('m', al, cyl([e * 0.11, 0.56, -0.18], [e * 0.075, 0.86, -0.6], 0.012));
    a(
      'm',
      0xaeb4b9,
      ladoM(
        [
          [-0.13, 0.52],
          [-0.13, 0.42],
          [-0.74, 0.33],
          [-0.76, 0.39],
          [-0.4, 0.47],
        ],
        0.035,
        e * 0.1,
      ),
    );
    a('m', 0x6d7276, box(0.13, 0.022, 0.06, e * 0.2, 0.4, -0.13));
    // tapas y plásticos
    {
      const F = dos
          ? [
              [0.42, 0.99],
              [0.5, 0.9],
              [0.42, 0.78],
              [0.3, 0.7],
              [0.2, 0.7],
              [0.12, 0.8],
              [0, 0.9],
              [-0.06, 0.94],
              [0.2, 0.98],
            ]
          : tb
            ? [
                [0.46, 0.99],
                [0.56, 0.86],
                [0.4, 0.66],
                [0.24, 0.58],
                [0.2, 0.72],
                [0.06, 0.87],
                [-0.04, 0.93],
                [0.2, 0.975],
              ]
            : mm === 3
              ? [
                  [0.44, 1.0],
                  [0.55, 0.93],
                  [0.5, 0.77],
                  [0.36, 0.62],
                  [0.22, 0.55],
                  [0.18, 0.68],
                  [0.04, 0.84],
                  [-0.06, 0.93],
                  [0.2, 0.985],
                ]
              : mm === 4
                ? [
                    [0.45, 1.01],
                    [0.52, 0.88],
                    [0.48, 0.7],
                    [0.3, 0.56],
                    [0.16, 0.6],
                    [0.14, 0.74],
                    [0, 0.87],
                    [-0.06, 0.94],
                    [0.2, 0.99],
                  ]
                : [
                    [0.44, 1.0],
                    [0.53, 0.9],
                    [0.45, 0.74],
                    [0.31, 0.6],
                    [0.2, 0.57],
                    [0.16, 0.7],
                    [0.02, 0.86],
                    [-0.06, 0.93],
                    [0.2, 0.985],
                  ],
        F2 = dos
          ? [
              [0.42, 0.95],
              [0.46, 0.89],
              [0.06, 0.86],
              [0, 0.9],
            ]
          : tb
            ? [
                [0.5, 0.9],
                [0.53, 0.85],
                [0.28, 0.62],
                [0.25, 0.7],
              ]
            : mm === 3
              ? [
                  [0.46, 0.9],
                  [0.5, 0.8],
                  [0.36, 0.64],
                  [0.25, 0.6],
                  [0.24, 0.72],
                  [0.12, 0.84],
                ]
              : mm === 4
                ? [
                    [0.44, 0.9],
                    [0.47, 0.74],
                    [0.3, 0.6],
                    [0.19, 0.62],
                    [0.3, 0.76],
                    [0.18, 0.86],
                  ]
                : [
                    [0.42, 0.93],
                    [0.47, 0.86],
                    [0.34, 0.68],
                    [0.24, 0.645],
                    [0.22, 0.74],
                    [0.1, 0.88],
                  ];
      a('g', cP, ladoM(F, 0.034, e * 0.155));
      a('g', cQ, ladoM(F2, 0.03, e * 0.164, 0.006));
    }
    a(
      'g',
      wht,
      ladoM(
        [
          [0.33, 0.915],
          [0.37, 0.875],
          [0.28, 0.75],
          [0.24, 0.76],
        ],
        0.03,
        e * 0.169,
        0.004,
      ),
    );
    a(
      'g',
      blk,
      ladoM(
        [
          [0.44, 0.86],
          [0.4, 0.64],
          [0.28, 0.62],
          [0.3, 0.86],
        ],
        0.06,
        e * 0.12,
      ),
    );
    a(
      'g',
      md === 2 ? c1 : cP,
      ladoM(
        [
          [-0.02, 0.88],
          [-0.12, 0.68],
          [-0.24, 0.62],
          [-0.6, 0.8],
          [-0.72, 0.92],
          [-0.4, 0.89],
        ],
        0.026,
        e * 0.128,
      ),
    );
    a(
      'g',
      pan,
      ladoM(
        [
          [-0.16, 0.845],
          [-0.23, 0.665],
          [-0.48, 0.755],
          [-0.58, 0.86],
        ],
        0.026,
        e * 0.137,
        0.005,
      ),
    );
  }
  a(
    'c',
    asi,
    ladoM(
      [
        [-0.8, 0.965],
        [-0.45, 0.925],
        [-0.1, 0.945],
        [0.18, 1.02],
        [0.33, 1.05],
        [0.36, 0.98],
        [0.1, 0.9],
        [-0.3, 0.85],
        [-0.76, 0.9],
      ],
      0.17,
      0,
      0.03,
    ),
  );
  a(
    'g',
    c2,
    ladoM(
      [
        [-0.8, 0.985],
        [-0.62, 0.958],
        [-0.6, 0.92],
        [-0.78, 0.93],
      ],
      0.182,
      0,
      0.01,
    ),
  );
  a(
    'g',
    c1,
    ladoM(
      [
        [-0.56, 0.9],
        [-0.8, 0.95],
        [-1.0, 1.02],
        [-1.2, 1.115],
        [-1.21, 1.09],
        [-1.0, 0.965],
        [-0.8, 0.89],
        [-0.56, 0.85],
      ],
      0.17,
      0,
      0.012,
    ),
  );
  a('g', 0xc4210f, box(0.09, 0.03, 0.02, 0, 1.055, -1.19, 0.4));
  a('m', 0x6f757a, new T.CylinderGeometry(0.155, 0.155, 0.2, 18).rotateZ(PI / 2).translate(0, 0.45, 0.02));
  a('m', 0x7f858a, new T.CylinderGeometry(0.115, 0.115, 0.24, 16).rotateZ(PI / 2).translate(0, 0.49, -0.14));
  a('m', 0x3a3d40, new T.CylinderGeometry(0.1, 0.1, 0.26, 16).rotateZ(PI / 2).translate(0, 0.45, 0.05));
  a('m', 0x575c60, box(0.2, 0.16, 0.3, 0, 0.4, -0.03));
  for (let i = 0; i < 7; i++)
    a('m', i > 4 ? 0x7b8186 : 0x54585c, box(0.175, 0.014, 0.19, 0, 0.6 + i * 0.031, 0.1 + i * 0.004, -0.16));
  a('m', 0x4a4e52, box(0.13, 0.24, 0.14, 0, 0.7, 0.1, -0.16));
  if (mm === 0)
    a(
      'c',
      c1,
      ladoM(
        [
          [-0.78, 0.972],
          [-0.45, 0.932],
          [-0.42, 0.9],
          [-0.76, 0.92],
        ],
        0.176,
        0,
        0.012,
      ),
    );
  if (dos) {
    const R3 = [
      [0.02, 0.7, 0.24, 0.03],
      [0.05, 0.62, 0.4, 0.045],
      [0.1, 0.46, 0.42, 0.075],
      [0.13, 0.36, 0.3, 0.095],
      [0.145, 0.34, 0.12, 0.09],
      [0.15, 0.42, -0.06, 0.055],
      [0.16, 0.56, -0.22, 0.032],
      [0.165, 0.68, -0.38, 0.024],
    ];
    for (let i = 0; i < R3.length - 1; i++) {
      const [p, q] = [R3[i], R3[i + 1]];
      a('m', 0xd5dadd, cyl(p.slice(0, 3), q.slice(0, 3), p[3], q[3], 14));
      a('m', 0xd5dadd, bola(q[3] * 1.005, q[0], q[1], q[2], 1, 1, 1, 12));
    }
    a('m', 0xb9bfc4, cyl([0.165, 0.68, -0.38], [0.16, 0.78, -0.68], 0.036, 0.036, 12));
    a('c', blk, cyl([0.16, 0.78, -0.68], [0.16, 0.795, -0.73], 0.037, 0.022, 12));
  } else {
    a(
      'm',
      tb ? 0x8f959a : 0xa8793c,
      tuboM(
        [
          [0.02, 0.74, 0.2],
          [0.04, 0.7, 0.34],
          [0.09, 0.5, 0.37],
          [0.13, 0.38, 0.24],
          [0.15, 0.42, 0.02],
          [0.165, 0.58, -0.18],
          [0.165, 0.7, -0.36],
        ],
        0.024,
        28,
      ),
    );
    a('m', 0xb9bfc4, cyl([0.165, 0.7, -0.36], [0.16, 0.87, -0.84], 0.05, 0.055, 14));
    a('c', blk, cyl([0.16, 0.87, -0.84], [0.159, 0.885, -0.885], 0.056, 0.04, 14));
    a('c', blk, cyl([0.165, 0.695, -0.345], [0.165, 0.715, -0.4], 0.052, 0.054, 14));
    if (mm === 0) {
      a(
        'm',
        0xa8793c,
        tuboM(
          [
            [-0.02, 0.74, 0.2],
            [-0.06, 0.62, 0.02],
            [-0.15, 0.6, -0.18],
            [-0.165, 0.7, -0.36],
          ],
          0.022,
          20,
        ),
      );
      a('m', 0xb9bfc4, cyl([-0.165, 0.7, -0.36], [-0.16, 0.87, -0.84], 0.05, 0.055, 14));
      a('c', blk, cyl([-0.16, 0.87, -0.84], [-0.159, 0.885, -0.885], 0.056, 0.04, 14));
      a('c', blk, cyl([-0.165, 0.695, -0.345], [-0.165, 0.715, -0.4], 0.052, 0.054, 14));
    }
  }
  a(
    'm',
    c2,
    tuboM(
      [...Array(29)].map((_, i) => [0.045 * cos(i * 1.5), 0.5 + i * 0.0115, -0.24 + i * 0.004 + 0.045 * sin(i * 1.5)]),
      0.0085,
      90,
    ),
  );
  a('m', sil, cyl([0, 0.46, -0.25], [0, 0.86, -0.13], 0.016));
  a('c', 0x2a2a2a, box(0.012, 0.018, 0.56, -0.13, 0.45, -0.42, -0.09));
  a('c', 0x2a2a2a, box(0.012, 0.018, 0.56, -0.13, 0.35, -0.42, 0.04));
  a('m', 0x888e92, new T.CylinderGeometry(0.095, 0.095, 0.012, 18).rotateZ(PI / 2).translate(-0.13, 0.365, -0.72));
  fin(body, P);
  // horquilla y manubrio
  P = [];
  for (const e of [-1, 1]) {
    a('m', sil, cyl([e * 0.105, 0.34, 0.765], [e * 0.105, 0.72, 0.61], 0.023));
    a('m', tb ? 0xd8dcdf : mm === 3 ? 0x24272a : gold, cyl([e * 0.105, 0.62, 0.65], [e * 0.105, 1.07, 0.47], gu2));
    a(
      'g',
      c1,
      ladoM(
        [
          [0.82, 0.34],
          [0.73, 0.62],
          [0.69, 0.61],
          [0.75, 0.33],
        ],
        0.05,
        e * 0.115,
        0.008,
      ),
    );
  }
  a('m', 0x33363a, box(0.29, 0.045, 0.1, 0, 1.04, 0.475, -0.38));
  a('m', 0x33363a, box(0.29, 0.045, 0.1, 0, 0.86, 0.55, -0.38));
  a('m', 0x777d82, cyl([-0.13, 0.36, 0.76], [0.13, 0.36, 0.76], 0.014));
  a('m', 0x4a4e52, box(0.05, 0.11, 0.07, -0.075, 0.47, 0.67));
  a(
    'g',
    c1,
    ladoM(
      [
        [0.42, 0.83],
        [0.62, 0.875],
        [0.84, 0.875],
        [1.06, 0.82],
        [1.26, 0.71],
        [1.25, 0.685],
        [1.04, 0.78],
        [0.84, 0.825],
        [0.62, 0.825],
        [0.43, 0.79],
      ],
      0.13,
      0,
      0.012,
    ),
  );
  a(
    'g',
    c1,
    ladoM(
      [
        [0.54, 0.86],
        [0.84, 0.87],
        [1.0, 0.835],
        [0.98, 0.815],
        [0.82, 0.84],
        [0.56, 0.82],
      ],
      0.2,
      0,
      0.012,
    ),
  );
  a(
    'g',
    wht,
    ladoM(
      [
        [0.57, 1.13],
        [0.63, 1.1],
        [0.7, 0.9],
        [0.67, 0.88],
        [0.6, 0.94],
      ],
      0.2,
      0,
      0.012,
    ),
  );
  a(
    'm',
    0x3f4347,
    tuboM(
      [
        [-0.41, 1.155, 0.27],
        [-0.27, 1.165, 0.32],
        [-0.13, 1.12, 0.4],
        [0, 1.105, 0.42],
        [0.13, 1.12, 0.4],
        [0.27, 1.165, 0.32],
        [0.41, 1.155, 0.27],
      ],
      0.013,
      30,
    ),
  );
  a('c', c2, new T.CylinderGeometry(0.028, 0.028, 0.2, 12).rotateZ(PI / 2).translate(0, 1.165, 0.37));
  for (const e of [-1, 1]) {
    a('c', blk, cyl([e * 0.3, 1.163, 0.31], [e * 0.415, 1.155, 0.268], 0.019, 0.019, 10));
    a('m', sil, cyl([e * 0.28, 1.16, 0.345], [e * 0.4, 1.15, 0.33], 0.006, 0.006, 5));
    a(
      'g',
      c1,
      ladoM(
        [
          [0.36, 1.2],
          [0.4, 1.17],
          [0.4, 1.11],
          [0.35, 1.1],
          [0.33, 1.16],
        ],
        0.15,
        e * 0.37,
        0.012,
      ),
    );
  }
  fin(fork, P);
  // piloto: torso y brazos
  P = [];
  a('c', c2, bola(0.15, 0, 1.17, -0.4, 1.1, 0.85, 0.95));
  a(
    'c',
    c1,
    cyl([0, 1.17, -0.4], [0, 1.52, -0.1], 0.135, 0.175, 14).applyMatrix4(new T.Matrix4().makeScale(1.12, 1, 1)),
  );
  a('c', c1, bola(0.17, 0, 1.5, -0.11, 1.2, 0.85, 0.9));
  a(
    'c',
    blk,
    cyl([0, 1.19, -0.385], [0, 1.215, -0.365], 0.152, 0.153, 14).applyMatrix4(new T.Matrix4().makeScale(1.1, 1, 1)),
  );
  a('c', wht, cyl([0, 1.58, -0.05], [0, 1.63, 0], 0.075, 0.07, 10));
  for (const e of [-1, 1]) {
    miembro(P, 'c', c1, [e * 0.2, 1.52, -0.09], [e * 0.44, 1.36, 0.02], 0.077, 0.06);
    miembro(P, 'c', c2, [e * 0.44, 1.36, 0.02], [e * 0.375, 1.2, 0.22], 0.058, 0.046);
    a('c', c2, bola(0.064, e * 0.442, 1.362, 0.0, 1, 1, 1, 8));
    a('c', blk, box(0.09, 0.075, 0.11, e * 0.365, 1.175, 0.275, 0.2, 0, 0));
    a('c', 0x2c2c2c, box(0.09, 0.035, 0.06, e * 0.36, 1.135, 0.29, 0.2));
  }
  fin(rider, P);
  // casco
  P = [];
  a('gl', cH, bola(0.148, 0, 0, -0.01, 0.92, 1, 1.08, 20));
  a('gl', wht, bola(0.149, 0, 0.012, -0.012, 0.3, 1, 1.08, 16));
  a('gl', cH, bola(0.128, 0, -0.072, 0.034, 1.02, 0.6, 1.1, 20));
  a('gl', wht, bola(0.129, 0, -0.076, 0.036, 0.62, 0.42, 1.1, 16));
  a('c', blk, box(0.075, 0.03, 0.02, 0, -0.082, 0.172));
  a('c', blk, bola(0.146, 0, 0.014, 0.022, 0.97, 0.47, 1.07, 24));
  a('gl', 0xff8a26, bola(0.139, 0, 0.018, 0.04, 0.84, 0.33, 1.06, 24));
  a(
    'gl',
    c2,
    ladoM(
      [
        [-0.05, 0.142],
        [0.08, 0.152],
        [0.2, 0.148],
        [0.262, 0.118],
        [0.255, 0.108],
        [0.18, 0.122],
        [0.08, 0.1],
        [-0.02, 0.12],
      ],
      0.19,
      0,
      0.01,
    ),
  );
  hd.position.set(0, 1.755, 0.06);
  fin(hd, P);
  // piernas: separadas para sacar el pie en las curvas
  [-1, 1].forEach((e, i) => {
    P = [];
    const h = [0, 0, 0],
      k = [e * 0.1, -0.27, 0.36],
      f = [e * 0.085, -0.66, 0.24];
    miembro(P, 'c', c2, h, k, 0.098, 0.075);
    a('c', c1, bola(0.082, ...k, 1, 1.15, 0.9, 10));
    miembro(P, 'c', c2, k, [lerp(k[0], f[0], 0.35), lerp(k[1], f[1], 0.35), lerp(k[2], f[2], 0.35)], 0.072, 0.07);
    a('g', wht, cyl([lerp(k[0], f[0], 0.3), lerp(k[1], f[1], 0.3), lerp(k[2], f[2], 0.3)], f, 0.078, 0.058, 10));
    a(
      'g',
      c1,
      box(0.05, 0.17, 0.05, (k[0] + f[0]) / 2 + e * 0.02, (k[1] + f[1]) / 2 - 0.02, (k[2] + f[2]) / 2 + 0.06, -0.28),
    );
    a(
      'g',
      wht,
      ladoM(
        [
          [f[2] - 0.07, f[1] + 0.05],
          [f[2] + 0.09, f[1] + 0.02],
          [f[2] + 0.21, f[1] - 0.045],
          [f[2] + 0.21, f[1] - 0.08],
          [f[2] - 0.07, f[1] - 0.08],
        ],
        0.09,
        f[0],
        0.012,
      ),
    );
    a('c', blk, box(0.1, 0.022, 0.3, f[0], f[1] - 0.1, f[2] + 0.06));
    for (let q = 0; q < 3; q++)
      a('m', 0x3a3d40, box(0.012, 0.016, 0.09, f[0] + e * 0.06, f[1] + 0.06 + q * 0.085, f[2] + 0.005 + q * 0.02));
    legs[i].position.set(e * 0.105, 1.13, -0.38);
    fin(legs[i], P);
  });
  if (!ghost) {
    const pl = (G, w, h, x, y, z, rx, ry, m) => {
        const o = new T.Mesh(new T.PlaneGeometry(w, h), m);
        o.rotation.order = 'YXZ';
        o.position.set(x, y, z);
        o.rotation.set(rx, ry, 0);
        G.add(o);
      },
      m1 = new T.MeshStandardMaterial({ map: numM(n, null, '#15110d'), transparent: true, roughness: 0.5 }),
      m3 =
        Mo.panel != null
          ? new T.MeshStandardMaterial({ map: numM(n, null, '#fff8ea'), transparent: true, roughness: 0.5 })
          : m1,
      m2 = new T.MeshStandardMaterial({ map: numM(n, null, '#fff8ea'), transparent: true, roughness: 0.9 });
    pl(fork, 0.17, 0.17, 0, 1.02, 0.685, -0.3, 0, m1);
    // los dos números de los costados, en una sola malla
    body.add(
      new T.Mesh(
        pegar(
          [1, -1].map((e) => new T.PlaneGeometry(0.2, 0.13).rotateY((e * PI) / 2).translate(e * 0.158, 0.785, -0.36)),
        ),
        m3,
      ),
    );
    pl(rider, 0.25, 0.2, 0, 1.49, -0.355, -0.71, PI, m2);
    root.userData.mats = m3 === m1 ? [m1, m2] : [m1, m2, m3];
  }
  return { moto: 1, Mo, root, body, fork, rider, front, rear, hd, legs };
}
export const HAND = new T.Vector3(0, 1.16, 0.28);
const MIDM = new T.Vector3(0, 0.85, 0);
export const EJE = new T.Vector3(1, 0, 0);
export const tvM = new T.Vector3();
/* al caer, el piloto se suelta de la moto y rueda por su cuenta */
const CENM = new T.Vector3(0, 1.15, -0.2);
export const rqM = new T.Quaternion();
const reM = new T.Euler();
export const soltarM = (m, b) => {
  if (m.rag) return;
  m.root.updateMatrixWorld(true);
  S.attach(m.rider);
  const r = () => Math.random() - 0.5,
    p = CENM.clone().applyMatrix4(m.rider.matrixWorld);
  m.rag = {
    p,
    v: new T.Vector3(b.vx * 0.85 + r() * 3, 4.5 + b.v * 0.1, b.vz * 0.85 + r() * 3),
    w: new T.Vector3(5 + b.v * 0.18, r() * 5, r() * 5).applyAxisAngle(new T.Vector3(0, 1, 0), b.h),
    i: b.i,
    t: 0,
    bx: 0,
  };
};
export const montarM = (m) => {
  if (!m.rag) return;
  m.body.add(m.rider);
  m.rider.scale.set(1, 1, 1);
  m.rag = null;
};
export const rodarM = (m, b, dt) => {
  const g = m.rag;
  g.t += dt;
  g.v.y -= 15 * dt;
  g.p.addScaledVector(g.v, dt);
  const q = ground(g.p.x, g.p.z, g.i);
  g.i = q.i;
  if (g.p.y < q.y + 0.32) {
    g.p.y = q.y + 0.32;
    if (g.v.y < -2) puffP({ x: g.p.x, y: q.y, z: g.p.z, h: b.h, vx: g.v.x, vz: g.v.z }, 6, 1.2);
    g.v.y = abs(g.v.y) * 0.32;
    g.v.x *= 0.8;
    g.v.z *= 0.8;
    g.w.multiplyScalar(0.72);
  }
  const a = g.w.length() * dt;
  if (a > 1e-5) m.rider.quaternion.premultiply(rqM.setFromAxisAngle(tvM.copy(g.w).normalize(), a));
  m.rider.position.copy(g.p).sub(tvM.copy(CENM).applyQuaternion(m.rider.quaternion));
  const f = min(1, g.v.length() * 0.12);
  m.legs.forEach((l, i) => l.rotation.set(sin(g.t * 11 + i * 2) * 0.7 * f - 0.2, 0, (i ? 1 : -1) * 0.35));
};
