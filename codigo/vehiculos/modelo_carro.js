import { comun } from '../render/recursos.js';
import * as T from 'three';
import { MOD, VID } from '../datos/vehiculos.js';
import { CGY, RU } from '../fisica/base.js';
import { EST } from '../nucleo/estado.js';
import { PI, cos, lerp, sin } from '../nucleo/mate.js';
import { col } from '../render/escena.js';
import { bola, box, cyl, merge, tex } from '../render/geometria.js';
import { accesorios, aleron, luzFoco, luzFreno } from './accesorios.js';
import { carroceria, lunas } from './carroceria.js';
import { luna } from './luna.js';
import { bulto, lisa, unida } from './malla.js';
import { pintar } from './pintado.js';
import { BM, GM, LUZ, pinta } from './pintura.js';

/* llanta de tacos: hombros redondos y dos filas de bloques */
const ruedaG = comun(
  (() => {
    const a = [],
      V = (r, x) => new T.Vector2(r, x),
      F = [V(0.2, -0.098), V(0.24, -0.115), V(0.298, -0.109), V(0.317, -0.082)];
    a.push({
      c: 0x1a1918,
      g: new T.LatheGeometry([...F, ...F.map((v) => V(v.x, -v.y)).reverse()], 24).rotateZ(PI / 2),
    });
    // cada taco: solo las caras que se ven, por fuera y a los lados
    const taco = (e) => {
      const g = box(0.09, 0.022, 0.044, e * 0.056, 0.32, 0, 0, e * 0.22).toNonIndexed(),
        q = new T.BufferGeometry();
      for (const [k, n] of [
        ['position', 3],
        ['normal', 3],
      ]) {
        const A = g.attributes[k].array; // orden de las caras: +x -x +y -y +z -z
        q.setAttribute(k, new T.Float32BufferAttribute([...A.slice(0, 18 * n), ...A.slice(24 * n)], n));
      }
      return q;
    };
    for (let i = 0; i < 22; i++)
      for (const e of [-1, 1]) a.push({ c: 0x121111, g: taco(e).rotateX(((i + (e > 0 ? 0.5 : 0)) / 22) * 2 * PI) });
    return [merge(a)];
  })(),
);
/* rines: cinco estilos, cualquier color. El plato queda hundido detrás del aro */
const RIN = {};
const rin = (est, c) =>
  RIN[est + '-' + c] ||
  (RIN[est + '-' + c] = comun(
    (() => {
      const b2 = [],
        gi = (g, a) => g.rotateX(a);
      for (const e of [-1, 1]) {
        const rayo = (l, an, gr, a, x = 0.07, d = 0) =>
          b2.push({ c, g: gi(bulto(gr, l / 2, an / 2, e * x, 0.045 + l / 2, d, 0.4, 6).rotateZ(-e * 0.13), a) });
        b2.push({
          c,
          g: new T.LatheGeometry(
            [
              [0.178, 0.02],
              [0.183, 0.08],
              [0.2, 0.108],
              [0.212, 0.113],
              [0.214, 0.104],
            ].map(([r, x]) => new T.Vector2(r, -e * x)),
            22,
          ).rotateZ(PI / 2),
        });
        if (est === 1) for (let i = 0; i < 5; i++) rayo(0.16, 0.085, 0.017, (i / 5) * 2 * PI);
        else if (est === 2) {
          b2.push({
            c,
            g: new T.CylinderGeometry(e > 0 ? 0.12 : 0.186, e > 0 ? 0.186 : 0.12, 0.03, 28)
              .rotateZ(PI / 2)
              .translate(e * 0.075, 0, 0),
          });
          for (let i = 0; i < 9; i++)
            b2.push({
              c: 0x15171a,
              g: gi(
                new T.CylinderGeometry(0.021, 0.021, 0.05, 10).rotateZ(PI / 2).translate(e * 0.07, 0.146, 0),
                (i / 9) * 2 * PI,
              ),
            });
        } else if (est === 3)
          for (let i = 0; i < 6; i++) for (const q of [-0.17, 0.17]) rayo(0.16, 0.024, 0.014, (i / 6) * 2 * PI + q);
        else if (est === 4) for (let i = 0; i < 3; i++) rayo(0.16, 0.14, 0.018, (i / 3) * 2 * PI);
        else if (est === 5) for (let i = 0; i < 10; i++) rayo(0.16, 0.026, 0.015, (i / 10) * 2 * PI);
        else for (let i = 0; i < 7; i++) rayo(0.16, 0.042, 0.016, (i / 7) * 2 * PI);
        b2.push(
          { c, g: new T.CylinderGeometry(0.06, 0.06, 0.03, 12).rotateZ(PI / 2).translate(e * 0.068, 0, 0) },
          { c: 0x2a2d30, g: new T.CylinderGeometry(0.03, 0.03, 0.04, 8).rotateZ(PI / 2).translate(e * 0.072, 0, 0) },
          {
            c: 0x17191b,
            g: new T.CylinderGeometry(0.182, 0.182, 0.006, 18).rotateZ(PI / 2).translate(e * 0.012, 0, 0),
          },
          { c: 0x858b90, g: new T.CylinderGeometry(0.15, 0.15, 0.02, 16).rotateZ(PI / 2).translate(e * 0.026, 0, 0) },
        );
      }
      return merge(b2);
    })(),
  ));
const embT = (k) =>
  tex(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.translate(128, 128);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const F = (c, f, o = 10) => {
        g.beginPath();
        f();
        if (o) {
          g.strokeStyle = '#fff3da';
          g.lineWidth = o * 2;
          g.stroke();
        }
        g.fillStyle = c;
        g.fill();
      },
      P = (...p) => {
        p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
        g.closePath();
      },
      c1 = '#ff7d1f',
      c2 = '#0b211d',
      c3 = '#d8321f',
      c4 = '#fff3da',
      c5 = '#1f8a7d';
    if (k === 1) {
      F(c5, () => {
        g.moveTo(-88, 30);
        g.quadraticCurveTo(-70, -20, -20, -44);
        P(
          [-20, -44],
          [-6, -78],
          [8, -46],
          [28, -74],
          [38, -38],
          [62, -56],
          [64, -20],
          [88, -28],
          [82, 30],
          [60, 70],
          [0, 62],
          [-40, 58],
          [-88, 44],
        );
      });
      F(c2, () => P([-88, 36], [-30, 34], [20, 44], [-30, 50], [-84, 46]), 0);
      F(c1, () => g.ellipse(-18, -6, 15, 13, 0, 0, 7), 0);
      F(c2, () => g.ellipse(-20, -6, 5, 12, 0.2, 0, 7), 0);
      F(c4, () => P([-66, 2], [-56, -26], [-46, -4]), 0);
    } else if (k === 2) {
      F(c1, () => {
        P([-60, -10], [-20, -34], [30, -30], [64, 20], [40, 88], [-20, 84], [-34, 30]);
      });
      F(c3, () => P([-30, -32], [-44, -74], [-18, -58], [-4, -92], [12, -56], [38, -78], [34, -28], [0, -20]));
      F('#f2c21c', () => P([-94, 4], [-48, -18], [-44, 14]), 6);
      F(c3, () => g.ellipse(-38, 34, 12, 24, 0.2, 0, 7), 6);
      F(c4, () => g.arc(-12, -2, 12, 0, 7), 0);
      F(c2, () => g.arc(-15, -2, 6, 0, 7), 0);
      F(c2, () => P([-30, -22], [4, -16], [-2, -8], [-26, -12]), 0);
    } else if (k === 3) {
      F(c3, () => P([-44, -30], [44, -30], [56, 8], [30, 70], [0, 88], [-30, 70], [-56, 8]));
      for (const e of [-1, 1])
        F(
          c4,
          () => {
            g.moveTo(e * 40, -24);
            g.quadraticCurveTo(e * 104, -22, e * 92, -84);
            g.quadraticCurveTo(e * 70, -52, e * 30, -46);
            g.closePath();
          },
          7,
        );
      F(c2, () => P([-22, 44], [22, 44], [14, 68], [-14, 68]), 0);
      for (const e of [-1, 1]) {
        F(c4, () => P([e * 14, 2], [e * 40, -10], [e * 34, 12]), 0);
        F(c1, () => g.arc(e * 8, 58, 5, 0, 7), 0);
      }
      F(c2, () => P([-34, -30], [0, -6], [34, -30], [0, -20]), 0);
    } else if (k === 4) F('#f2c21c', () => P([24, -96], [-52, 14], [-8, 14], [-28, 96], [56, -22], [8, -22]), 14);
    else if (k === 5) {
      F(
        '#7d5230',
        () => {
          g.moveTo(-10, 88);
          g.quadraticCurveTo(-4, 10, 14, -26);
          g.lineTo(28, -20);
          g.quadraticCurveTo(14, 20, 16, 88);
          g.closePath();
        },
        8,
      );
      for (const [a, l] of [
        [-2.9, 86],
        [-2.3, 84],
        [-1.6, 64],
        [-0.9, 80],
        [-0.2, 84],
        [0.35, 64],
        [2.75, 62],
      ])
        F(
          c5,
          () => {
            const x = 20 + cos(a) * l,
              y = -30 + sin(a) * l * 0.72 + 16;
            g.moveTo(20, -30);
            g.quadraticCurveTo(20 + cos(a) * l * 0.5 - 8, -30 + sin(a) * l * 0.7 - 22, x, y);
            g.quadraticCurveTo(20 + cos(a) * l * 0.4, -30 + sin(a) * l * 0.4 + 6, 20, -30);
            g.closePath();
          },
          4,
        );
    } else if (k === 6) {
      for (const q of [0, PI])
        F(c5, () => {
          g.save();
          g.rotate(q);
          g.moveTo(-46, 0);
          g.bezierCurveTo(-50, -60, 30, -98, 96, -46);
          g.bezierCurveTo(40, -66, 14, -40, 46, 0);
          g.closePath();
          g.restore();
        });
      F(c4, () => g.arc(0, 0, 40, 0, 7), 0);
      F(c3, () => g.arc(0, 0, 22, 0, 7), 0);
      F(c2, () => g.ellipse(0, 0, 6, 19, 0, 0, 7), 0);
    } else if (k === 7) {
      F(c4, () => {
        g.arc(0, -18, 66, PI * 0.86, PI * 0.14);
        g.lineTo(36, 36);
        g.lineTo(34, 76);
        g.lineTo(-34, 76);
        g.lineTo(-36, 36);
        g.closePath();
      });
      F(
        c1,
        () => {
          g.arc(0, -26, 72, PI, 0);
          g.lineTo(72, -20);
          g.lineTo(-72, -20);
          g.closePath();
        },
        0,
      );
      F(
        c2,
        () => {
          g.rect(-52, -20, 104, 30);
        },
        0,
      );
      F(c3, () => g.rect(-44, -14, 88, 16), 0);
      for (const x of [-18, 0, 18]) F(c2, () => g.rect(x - 3, 50, 6, 26), 0);
      F(c2, () => P([0, 22], [9, 40], [-9, 40]), 0);
    } else if (k === 8) {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const a = -PI / 2 + (i * PI) / 5,
          r = i % 2 ? 40 : 94;
        p.push([cos(a) * r, sin(a) * r]);
      }
      F(c3, () => P(...p));
      const p2 = p.map(([x, y]) => [x * 0.52, y * 0.52]);
      F(c4, () => P(...p2), 0);
    }
  });
export function hacerCarro({
  c1,
  c2,
  c3 = 0xf4efe2,
  n,
  ghost,
  cart = 0,
  mod = 0,
  dis = 0,
  ale = 1,
  rn = 0,
  rc = 0xd9a13a,
  vd = 0,
  emb = 0,
  nom = '',
  fino = 0,
}) {
  const Mo = MOD[mod] || MOD[0];
  const root = new T.Group(),
    caja = new T.Group();
  caja.position.y = -CGY;
  root.add(caja);
  const defs = [],
    piezas = {},
    osc = 0x1d2022,
    cre = 0xf4efe2,
    { S, M, PF, PT, O, K, V } = carroceria(mod, fino),
    eT = emb && !ghost ? embT(emb) : null,
    pin = ghost
      ? null
      : pinta(
          pintar({ mod, S, c1, c2, c3, dis, n, cart, emblema: eT && eT.image, fino, retro: mod === 1 || mod === 2 }),
          EST.env,
        );
  const mat = (k) => (ghost ? GM : k === 'g' ? pin.g : BM[k]),
    poner = (g, k, G = caja, def = true) => {
      const o = new T.Mesh(g, mat(k));
      o.castShadow = !ghost && k !== 'v';
      o.receiveShadow = !ghost;
      o.frustumCulled = false;
      G.add(o);
      if (def && !ghost) {
        g.userData.base = g.attributes.position.array.slice();
        defs.push(o);
      }
      return o;
    },
    /* junta por material una lista {k, c, g} */
    varias = (P, G = caja, def = true) => {
      for (const q of ['g', 'm', 'c']) {
        const l = P.filter((p) => (p.k || 'g') === q);
        if (l.length) poner(q === 'g' ? lisa(merge(l)) : merge(l), q, G, def);
      }
    },
    /* pieza que se puede soltar en un choque: `anc` es su centro y `hp` lo que aguanta */
    pieza = (id, P, anc, hp, chapa) => {
      const G = new T.Group();
      caja.add(G);
      const l = P.filter((p) => (p.k || 'g') === 'g');
      if (chapa) {
        poner(l.length ? unida(chapa.geo(), lisa(merge(l))) : chapa.geo(), 'g', G);
        varias(
          P.filter((p) => !l.includes(p)),
          G,
        );
      } else varias(P, G);
      piezas[id] = { G, anc: new T.Vector3(...anc), hp, hp0: hp, on: true };
      return G;
    };
  const AC = accesorios(S, mod, { c1, c2, c3 });
  const deG = AC.cue.filter((p) => p.k === 'g');
  const cuerpo = poner(unida(M.geo(), lisa(merge(deG))), 'g');
  poner(O.geo(0.62, col(0x101214)), 'c');
  const vid = poner(V.geo(0.62, col(VID[vd][1])), 'v');
  pieza('paraF', AC.fr, [0, 0.4, 2], 0.42, PF);
  pieza('paraT', AC.tr, [0, 0.4, -2], 0.42, PT);
  pieza('capo', AC.cap, [0, 0.88, 1.4], 0.5, K);
  if (ale) {
    const L = aleron(S, mod, ale, { c1, c2, c3 });
    pieza('aleron', L, [0, 1.25, mod === 1 && ale === 1 ? -1.45 : -1.8], 0.34);
  }
  for (const e of [1, -1]) pieza(e > 0 ? 'espI' : 'espD', AC.esp[e], [e * 0.88, 1.02, 0.6], 0.12);
  varias(AC.cue.filter((p) => !deG.includes(p)));
  const faros = [],
    stop = [];
  if (!ghost)
    for (const e of [1, -1]) {
      const f = new T.Mesh(merge(luzFoco(S, mod, e).map((g) => ({ c: 0xffffff, g }))), LUZ([1.05, 1, 0.86])),
        s = new T.Mesh(luzFreno(S, mod, e), LUZ([0.5, 0.02, 0.02]));
      for (const [o, l] of [
        [f, faros],
        [s, stop],
      ]) {
        caja.add(o);
        o.geometry.userData.base = o.geometry.attributes.position.array.slice();
        defs.push(o);
        l.push(o);
      }
    }
  // batería de luces para la noche
  const pod = new T.Group();
  if (!ghost) {
    const yp = AC.yp + 0.1,
      zp = S.zf + 0.1;
    pod.add(
      new T.Mesh(
        merge([
          { c: osc, g: box(1.05, 0.04, 0.06, 0, yp - 0.1, zp - 0.03) },
          ...[-0.39, -0.13, 0.13, 0.39].map((x) => ({
            c: osc,
            g: new T.CylinderGeometry(0.115, 0.08, 0.12, 18).rotateX(PI / 2).translate(x, yp, zp - 0.06),
          })),
        ]),
        BM.c,
      ),
    );
    for (const x of [-0.39, -0.13, 0.13, 0.39])
      pod.add(new T.Mesh(new T.CircleGeometry(0.1, 18).translate(x, yp, zp + 0.004), LUZ([3, 2.8, 2.1])));
    caja.add(pod);
  }
  // ── interior: tablero con instrumentos, jaula, volante, palancas y brazos del piloto
  /* piloto y copiloto sentados: casco con visera, cuello, hombros y brazos */
  const tripulante = (x, cas, mano) => {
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
    for (const e of [-1, 1]) q(0x15171a, box(0.045, 0.3, 0.012, x + e * 0.085, 0.8, z + 0.118, -0.12));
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
  const In = new T.Group(),
    casco = new T.Group(),
    vol = new T.Group(),
    pal = new T.Group(),
    manos = [],
    IM = fino ? BM.i : BM.c, // el interior propio tiene su material, con la luz que rebota adentro
    lunas3 = [];
  let tab = null;
  if (!ghost) {
    caja.add(In);
    const P = [],
      p = (c, g) => P.push({ c, g }),
      neg = fino ? 0x343a41 : 0x15171a,
      gri = fino ? 0x4d555d : 0x24282c,
      met = 0x5d646a;
    p(neg, box(1.36, 0.05, 2.3, 0, 0.42, -0.3));
    p(neg, box(1.42, 0.07, 0.42, 0, 0.915, 0.74, 0.1));
    p(gri, box(1.42, 0.2, 0.1, 0, 0.82, 0.6, -0.18));
    p(neg, box(0.24, 0.3, 0.95, 0, 0.5, 0.12));
    p(gri, box(0.3, 0.34, 0.1, 0, 0.74, 0.5, -0.3));
    p(neg, box(0.35, 0.03, 0.2, 0.36, 0.958, 0.56, 0.1));
    for (const e of [-1, 1]) p(neg, box(0.022, 0.14, 0.12, 0.36 + e * 0.16, 0.89, 0.55));
    p(gri, box(0.31, 0.14, 0.02, 0.36, 0.872, 0.545, -0.3));
    for (let i = 0; i < 4; i++) {
      p(met, cyl([0.09 - i * 0.06, 0.8, 0.445], [0.09 - i * 0.06, 0.815, 0.425], 0.009, 0.009, 6));
      p([0xd8321f, 0xf2c21c, 0x58c46a, 0xdfe4e6][i], box(0.028, 0.012, 0.012, 0.09 - i * 0.06, 0.765, 0.455));
    }
    for (const x of [-0.3, -0.5, 0.6])
      p(0x0b0c0d, new T.CylinderGeometry(0.045, 0.045, 0.03, 14).rotateX(PI / 2 - 0.18).translate(x, 0.83, 0.545));
    p(0x0b0c0d, box(0.2, 0.09, 0.05, -0.38, 0.965, 0.6, -0.25));
    p(0x9df07a, box(0.13, 0.03, 0.006, -0.38, 0.972, 0.571, -0.25));
    for (const x of [0.36, -0.36]) {
      p(0x8f2a22, box(0.44, 0.5, 0.1, x, 0.86, -0.52, -0.18));
      p(0x8f2a22, box(0.44, 0.12, 0.46, x, 0.56, -0.28));
      p(0x8f2a22, box(0.24, 0.14, 0.08, x, 1.13, -0.6, -0.12));
    }
    for (const e of [1, -1]) {
      p(met, cyl([e * 0.6, 0.4, -0.7], [e * 0.57, 1.34, -0.66], 0.02, 0.02, 8));
      p(met, cyl([e * 0.57, 1.34, -0.66], [e * 0.6, 1.345, 0.2], 0.018, 0.018, 8));
      p(met, cyl([e * 0.6, 1.345, 0.2], [e * 0.735, 0.93, 0.84], 0.016, 0.016, 8));
      p(met, cyl([e * 0.7, 0.62, -0.6], [e * 0.72, 0.72, 0.6], 0.018, 0.018, 8));
    }
    p(met, cyl([-0.57, 1.34, -0.66], [0.57, 1.34, -0.66], 0.02, 0.02, 8));
    p(met, cyl([-0.58, 0.5, -0.68], [0.57, 1.3, -0.66], 0.018, 0.018, 8));
    if (fino) {
      // tablero propio: antirreflejo, franja del color del carro, rejillas, guantera, extintor y forro de las puertas
      p(0x262a2e, box(1.4, 0.012, 0.34, 0, 0.957, 0.77, 0.1));
      p(c2, box(1.42, 0.02, 0.012, 0, 0.895, 0.527, 0.1));
      for (const x of [-0.18, -0.6, 0.65]) {
        p(0x0e1012, box(0.13, 0.055, 0.012, x, 0.885, 0.542, -0.18));
        for (const k of [-1, 0, 1]) p(0x565d64, box(0.12, 0.005, 0.016, x, 0.885 + k * 0.015, 0.538, -0.18));
      }
      p(0x0e1012, box(0.34, 0.09, 0.01, -0.4, 0.795, 0.548, -0.18));
      p(met, box(0.05, 0.012, 0.014, -0.4, 0.83, 0.538, -0.18));
      p(0xc4261c, cyl([-0.02, 0.48, -0.1], [-0.02, 0.48, 0.22], 0.05, 0.05, 12));
      for (const e of [1, -1]) {
        p(0x555d65, box(0.02, 0.3, 1.02, e * 0.735, 0.79, 0.1));
        p(c2, box(0.012, 0.045, 0.98, e * 0.722, 0.9, 0.1));
        p(met, box(0.03, 0.02, 0.13, e * 0.715, 0.82, 0.28));
      }
      // lunas de los retrovisores de las puertas: enseñan el lado que les toca
      const xe = S.wb(0.6) + 0.13,
        chico = mod === 1 || mod === 2;
      for (const e of [1, -1]) {
        const o = luna(0.166, chico ? 0.088 : 0.096, e > 0 ? 0.6 : 0, e > 0 ? 1 : 0.4, 0, 0.95, chico ? 0.5 : 0.7);
        o.position.set(e * xe, 1.03, 0.5315);
        In.add(o);
        lunas3.push([o, e > 0 ? 'espI' : 'espD']);
      }
    }
    // copiloto con libreta
    P.push(
      ...tripulante(-0.36, cre, [
        [-0.1, 0.84, -0.02],
        [0.1, 0.84, -0.02],
      ]),
    );
    In.add(new T.Mesh(merge(P), IM));
    casco.add(
      new T.Mesh(
        merge(
          tripulante(0.36, c1, [
            [-0.15, 0.93, 0.3],
            [0.15, 0.93, 0.3],
          ]),
        ),
        IM,
      ),
    );
    In.add(casco);
    // pantalla del tablero
    {
      const cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 104;
      const t = new T.CanvasTexture(cv);
      t.encoding = T.sRGBEncoding;
      const o = new T.Mesh(
        new T.PlaneGeometry(0.27, 0.11).rotateY(PI).rotateX(-0.3).translate(0.36, 0.872, 0.523),
        new T.MeshBasicMaterial({ map: t }),
      );
      In.add(o);
      tab = { g: cv.getContext('2d'), t, o };
    }
    // volante de competencia: aro fino, base recta y marca naranja arriba
    const V2 = [],
      R0 = 0.162;
    V2.push({ c: 0x131416, g: new T.TorusGeometry(R0, 0.0145, 10, 40, PI * 1.66).rotateZ(-PI * 0.33) });
    V2.push({
      c: 0x131416,
      g: cyl(
        [R0 * cos(-PI * 0.33), R0 * sin(-PI * 0.33), 0],
        [-R0 * cos(-PI * 0.33), R0 * sin(-PI * 0.33), 0],
        0.0145,
        0.0145,
        8,
      ),
    });
    V2.push({ c: 0xff7d1f, g: new T.TorusGeometry(R0, 0.0158, 10, 6, 0.2).rotateZ(PI / 2 - 0.1) });
    for (const a of [0.12, PI - 0.12, -PI / 2])
      V2.push({
        c: 0x4a5056,
        g: cyl(
          [cos(a) * 0.04, sin(a) * 0.04, 0.012],
          [cos(a) * (a === -PI / 2 ? 0.135 : 0.155), sin(a) * (a === -PI / 2 ? 0.135 : 0.155), 0],
          0.011,
          0.008,
          6,
        ),
      });
    V2.push(
      { c: 0x23272b, g: new T.CylinderGeometry(0.05, 0.05, 0.02, 20).rotateX(PI / 2) },
      { c: 0xf4efe2, g: new T.CylinderGeometry(0.021, 0.021, 0.024, 16).rotateX(PI / 2) },
    );
    for (const [x, k] of [
      [0.034, 0xd8321f],
      [-0.034, 0x58c46a],
    ])
      V2.push({ c: k, g: new T.CylinderGeometry(0.007, 0.007, 0.03, 10).rotateX(PI / 2).translate(x, 0.022, 0) });
    vol.add(new T.Mesh(merge(V2), IM));
    vol.position.set(0.36, 0.905, 0.33);
    vol.rotation.order = 'YXZ';
    vol.rotation.x = -0.36;
    In.add(vol);
    In.add(new T.Mesh(merge([{ c: gri, g: cyl([0.36, 0.9, 0.34], [0.36, 0.84, 0.6], 0.024, 0.03, 10) }]), IM));
    // palanca de cambios y freno de mano
    pal.add(
      new T.Mesh(
        merge([
          { c: 0x9aa1a6, g: cyl([0, 0, 0], [0, 0.2, 0], 0.009, 0.007, 8) },
          { c: 0x1a1c1f, g: bola(0.026, 0, 0.215, 0, 1, 1.15, 1) },
          { c: neg, g: cyl([0, -0.02, 0], [0, 0.05, 0], 0.05, 0.02, 10) },
        ]),
        IM,
      ),
    );
    pal.position.set(0.09, 0.66, 0.3);
    In.add(pal);
    In.add(
      new T.Mesh(
        merge([
          { c: 0x9aa1a6, g: cyl([-0.03, 0.62, 0.2], [-0.03, 0.9, 0.12], 0.009, 0.009, 8) },
          { c: 0xd8321f, g: cyl([-0.03, 0.86, 0.131], [-0.03, 0.98, 0.097], 0.016, 0.015, 10) },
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
            ...[-0.024, -0.008, 0.008, 0.024].map((y) => ({
              c: 0x26292d,
              g: bola(0.0125, -e * 0.012, y, 0.02, 1.5, 0.95, 1.1, 8),
            })),
            { c: gu, g: bola(0.014, -e * 0.03, 0.026, -0.008, 1.5, 0.9, 1, 8) },
            { c: 0xff7d1f, g: box(0.03, 0.012, 0.004, e * 0.004, 0.0, -0.037) },
          ]),
          IM,
        ),
      );
      const br = new T.Mesh(
        merge([
          { c: gu, g: cyl([0, 0, 0], [0, 0.1, 0], 0.029, 0.036, 10) },
          { c: c2, g: cyl([0, 0.08, 0], [0, 0.55, 0], 0.042, 0.058, 10) },
          { c: 0xf4efe2, g: cyl([0, 0.1, 0], [0, 0.115, 0], 0.0445, 0.0455, 10) },
        ]),
        IM,
      );
      In.add(G, br);
      manos.push({ G, br, e });
    }
  }
  // ── ruedas
  const rus = RU.map((r, i) => {
    const G = new T.Group(),
      Gi = new T.Group();
    [ruedaG[0], rin(rn, rc)].forEach((g, k) => {
      const o = new T.Mesh(g, ghost ? GM : k ? BM.m : BM.c);
      o.castShadow = !ghost;
      o.frustumCulled = false;
      Gi.add(o);
    });
    G.add(Gi);
    G.rotation.order = 'YXZ';
    caja.add(G);
    return { G, Gi };
  });
  // banda de sol en lo alto del parabrisas, con el nombre del piloto
  let banda = null;
  if (!ghost) {
    const L = lunas(S),
      p = [],
      u = [],
      ix = [],
      N = 12;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i <= N; i++) {
        const [x, y, z] = L.cara(lerp(-0.955, 0.955, i / N), j ? 0.975 : 0.79);
        p.push(x, y + 0.006, z + 0.006);
        u.push(i / N, j);
        if (!j && i < N) ix.push(i, i + 1, i + N + 2, i, i + N + 2, i + N + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const t = tex(fino ? 768 : 384, fino ? 72 : 36, (q, w, h) => {
      q.fillStyle = '#' + col(c2).convertLinearToSRGB().getHexString();
      q.fillRect(0, 0, w, h);
      const l = c2 & 0xff00 ? ((c2 >> 16) & 255) * 0.3 + ((c2 >> 8) & 255) * 0.59 + (c2 & 255) * 0.11 : 0;
      q.fillStyle = l > 140 ? '#14181b' : '#fff3da';
      q.font = `italic 900 ${h * 0.74}px Kanit,Arial`;
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.fillText(nom || 'RALLY CONSTANZA', w / 2, h * 0.56, w * 0.9);
    });
    banda = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: 0.4 }));
    caja.add(banda);
    g.userData.base = g.attributes.position.array.slice();
    defs.push(banda);
  }
  return {
    escape: AC.escape,
    rc,
    banda,
    Mo,
    root,
    caja,
    defs,
    piezas,
    faros,
    stop,
    pod,
    In,
    casco,
    vol,
    pal,
    manos,
    lunas: lunas3,
    tab,
    cuerpo,
    rus,
    vid,
    pin,
    S,
    ghost,
  };
}
