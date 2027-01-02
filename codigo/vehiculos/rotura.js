import * as T from 'three';
import { sfx } from '../audio/mezcla.js';
import { DANO } from '../fisica/base.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, calm, clamp, cos, floor, lerp, max, min, rr, sin, ss } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { col } from '../render/escena.js';
import { box, cyl, merge } from '../render/geometria.js';
import { BM } from './pintura.js';
import { luna } from './luna.js';

/* ═════════ EL CHOQUE VISTO DESDE ADENTRO ═════════
   Vidrios que se astillan, la cabeza que se va hacia adelante, el capó que se dobla, piezas sueltas y el tablero que se apaga. */
export const PANES = [
  {
    q: [
      [-0.7, 0.95, 0.905],
      [0.7, 0.95, 0.905],
      [0.585, 1.375, 0.245],
      [-0.585, 1.375, 0.245],
    ],
    n: [0, -0.03, -0.02],
    w: 1024,
    h: 384,
  },
  ...[1, -1].map((e) => ({
    e,
    q: [
      [e * 0.735, 0.97, 0.72],
      [e * 0.735, 0.97, -0.62],
      [e * 0.6, 1.33, -0.6],
      [e * 0.6, 1.33, 0.12],
    ],
    n: [-e * 0.012, 0, 0],
    w: 512,
    h: 192,
  })),
];
export const ESTR = 70;
const ESPEJO = [0.07, 1.345, 0.31];
export function armarRotura(m) {
  const V = {
    p: PANES.map((P) => {
      const cv = document.createElement('canvas');
      cv.width = P.w;
      cv.height = P.h;
      const t = new T.CanvasTexture(cv);
      t.encoding = T.sRGBEncoding;
      t.generateMipmaps = false;
      t.minFilter = T.LinearFilter;
      const p = [],
        u = [],
        ix = [],
        A = 8,
        B2 = 5;
      for (let j = 0; j <= B2; j++)
        for (let i = 0; i <= A; i++) {
          const a = i / A,
            b2 = j / B2;
          p.push(
            ...[0, 1, 2].map((k) => lerp(lerp(P.q[0][k], P.q[1][k], a), lerp(P.q[3][k], P.q[2][k], a), b2) + P.n[k]),
          );
          u.push(a, b2);
          if (i < A && j < B2) {
            const q = j * (A + 1) + i;
            ix.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1);
          }
        }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
      g.setIndex(ix);
      const o = new T.Mesh(
        g,
        new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }),
      );
      o.visible = false;
      o.renderOrder = 3;
      m.In.add(o);
      return { o, t, g: cv.getContext('2d'), w: P.w, h: P.h, E: [], vivo: 0 };
    }),
  };
  // esquirlas
  const tg = new T.BufferGeometry();
  tg.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.5, -0.4, 0, 0.55, -0.3, 0.05, 0.05, 0.6, 0, -0.5, -0.4, 0, 0.05, 0.6, 0, -0.1, 0, 0.16],
      3,
    ),
  );
  tg.computeVertexNormals();
  V.es = new T.InstancedMesh(
    tg,
    new T.MeshStandardMaterial({
      color: col(0xcfe6ea),
      roughness: 0.08,
      metalness: 0.25,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.85,
      envMap: EST.env,
      envMapIntensity: 1.6,
      flatShading: true,
    }),
    ESTR,
  );
  V.es.frustumCulled = false;
  V.es.visible = false;
  m.In.add(V.es);
  V.S = [];
  // espejo interior que se descuelga, libreta del copiloto que sale volando y testigos del tablero
  V.esp = new T.Group();
  {
    const caja = new T.Mesh(
        merge([
          { c: 0x1b1e21, g: box(0.214, 0.062, 0.022, 0, -0.045, 0.004, 0) },
          { c: 0x7d919c, g: box(0.2, 0.05, 0.004, 0, -0.045, -0.0085, 0) },
        ]),
        BM.i,
      ),
      vid = luna(0.2, 0.05, 0.22, 0.78, 0.08, 0.92),
      giro = new T.Group();
    vid.position.set(0, -0.045, -0.0125);
    giro.rotation.set(0.12, -0.42, 0, 'YXZ'); // vuelto hacia el piloto
    giro.add(caja, vid);
    V.esp.add(
      giro,
      new T.Mesh(merge([{ c: 0x1b1e21, g: cyl([0, -0.03, 0.01], [-0.02, 0.05, 0.03], 0.007, 0.007, 6) }]), BM.i),
    );
    m.lunas.push([vid, '']);
  }
  V.esp.position.set(...ESPEJO);
  m.In.add(V.esp);
  V.lib = new T.Group();
  V.lib.add(
    new T.Mesh(
      merge([
        { c: 0xf1ece0, g: box(0.2, 0.012, 0.26) },
        { c: 0xd8321f, g: box(0.2, 0.014, 0.03, 0, 0, 0.12) },
      ]),
      BM.c,
    ),
  );
  m.In.add(V.lib);
  V.te = [0xff2a14, 0xff8a14, 0xff2a14, 0xffc814].map((c, i) => {
    const o = new T.Mesh(
      new T.PlaneGeometry(0.026, 0.017)
        .rotateY(PI)
        .rotateX(-0.3)
        .translate(0.175 - i * 0.036, 0.905, 0.518),
      new T.MeshBasicMaterial({ color: col(c), fog: false }),
    );
    o.visible = false;
    m.In.add(o);
    return o;
  });
  m.rot = V;
  limpiarRotura(m);
}
export function limpiarRotura(m) {
  m.capoA = m.capoV = m.capoB = 0;
  const c = m.piezas.capo;
  if (c) {
    c.G.rotation.set(0, 0, 0);
    c.G.position.set(0, 0, 0);
  }
  const V = m.rot;
  if (!V) return;
  for (const p of V.p) {
    p.E = [];
    p.o.visible = false;
    p.vivo = 0;
    p.g.clearRect(0, 0, p.w, p.h);
    p.t.needsUpdate = true;
  }
  V.S = [];
  V.es.visible = false;
  V.falla = 0;
  V.apag = 0;
  V.susto = 0;
  V.hund = 0;
  V.eA = 0;
  V.eV = 0;
  V.eCae = 0;
  V.eT = 0;
  V.esp.visible = true;
  V.esp.position.set(...ESPEJO);
  V.esp.rotation.set(0, 0, 0);
  V.lib.position.set(-0.36, 0.83, -0.08);
  V.lib.rotation.set(0.5, 0, 0);
  V.lV = null;
  V.te.forEach((o) => (o.visible = false));
  m.In.position.set(0, 0, 0);
  m.In.rotation.set(0, 0, 0);
  m.vol.rotation.y = 0;
  CB.p.set(0, 0, 0);
  CB.v.set(0, 0, 0);
  CB.r.set(0, 0, 0);
  CB.w.set(0, 0, 0);
  CB.k = 0;
}
/* una estrella de grietas: rayos quebrados con ramas y anillos que los unen */
const estrella = (x, y, R0, fu) => {
  const L = [],
    n = 9 + floor(fu * 9),
    A = [],
    ry = [],
    r = Math.random;
  for (let i = 0; i < n; i++) {
    let a = ((i + (r() - 0.5) * 0.7) / n) * 2 * PI,
      d = R0 * (0.02 + 0.02 * r()),
      px = x + cos(a) * d,
      py = y + sin(a) * d;
    const mx = R0 * (0.45 + 0.75 * r()),
      P = [[px, py, d]];
    while (d < mx) {
      const s = R0 * (0.05 + 0.07 * r());
      a += (r() - 0.5) * 0.42;
      d += s;
      px += cos(a) * s;
      py += sin(a) * s;
      P.push([px, py, d]);
      if (r() < 0.2 + 0.25 * fu) {
        let b2 = a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7),
          qx = px,
          qy = py,
          e = d;
        const Q = [[qx, qy, e]];
        for (let k = 0; k < 2 + r() * 4; k++) {
          b2 += (r() - 0.5) * 0.5;
          const z = R0 * (0.03 + 0.06 * r());
          qx += cos(b2) * z;
          qy += sin(b2) * z;
          e += z;
          Q.push([qx, qy, e]);
        }
        L.push({ P: Q, w: 0.8 + r() * 0.7 });
      }
    }
    ry.push(P);
    L.push({ P, w: 1.1 + r() * 1.5 });
  }
  for (let k = 1; k < 3 + fu * 7; k++)
    for (let i = 0; i < n; i++) {
      const a = ry[i],
        b2 = ry[(i + 1) % n],
        j = k + (r() < 0.25 ? 1 : 0);
      if (a[k] && b2[j] && r() < 0.82) {
        const m = [
          (a[k][0] + b2[j][0]) / 2 + (r() - 0.5) * R0 * 0.03,
          (a[k][1] + b2[j][1]) / 2 + (r() - 0.5) * R0 * 0.03,
          a[k][2],
        ];
        L.push({ P: [a[k], m, b2[j]], w: 0.7 + r() });
        if (r() < 0.16 * fu) L.push({ P: [a[k], a[k - 1], b2[max(0, j - 1)], b2[j]], f: 0.05 + r() * 0.2 });
      }
    }
  return { x, y, R: R0, L, fu, t: 0 };
};
export const pintarVidrio = (p) => {
  const g = p.g,
    k = TH.night ? 0.45 : 1,
    s = p.w / 1024;
  g.clearRect(0, 0, p.w, p.h);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const e of p.E) {
    const lim = e.R * 1.6 * ss(0, 1, e.t / 0.16);
    for (const l of e.L) {
      if (l.P[0][2] > lim) continue;
      const Q = l.P.filter((q) => q[2] <= lim || l.f);
      if (Q.length < 2) continue;
      const tr = (dx, dy) => {
        g.beginPath();
        Q.forEach((q, i) => (i ? g.lineTo(q[0] + dx, q[1] + dy) : g.moveTo(q[0] + dx, q[1] + dy)));
      };
      if (l.f) {
        tr(0, 0);
        g.closePath();
        g.fillStyle = `rgba(${(225 * k) | 0},${(238 * k) | 0},${(240 * k) | 0},${l.f})`;
        g.fill();
        continue;
      }
      tr(1.3 * s, 1.6 * s);
      g.strokeStyle = 'rgba(10,18,20,.42)';
      g.lineWidth = (l.w + 1.2) * s;
      g.stroke();
      tr(0, 0);
      g.strokeStyle = `rgba(${(238 * k) | 0},${(248 * k) | 0},${(250 * k) | 0},.92)`;
      g.lineWidth = l.w * 1.25 * s;
      g.stroke();
    }
    const G = g.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.R * 0.16 * (0.5 + e.fu));
    G.addColorStop(0, `rgba(${(240 * k) | 0},${(248 * k) | 0},${(250 * k) | 0},${0.5 + 0.4 * e.fu})`);
    G.addColorStop(0.5, `rgba(${(225 * k) | 0},${(236 * k) | 0},${(240 * k) | 0},${0.35 * e.fu})`);
    G.addColorStop(1, 'rgba(230,240,242,0)');
    g.fillStyle = G;
    g.fillRect(e.x - e.R, e.y - e.R, e.R * 2, e.R * 2);
  }
  p.t.needsUpdate = true;
};
/* resorte de la cabeza: el cuello aguanta, se pasa y vuelve */
export const CB = { p: new T.Vector3(), v: new T.Vector3(), r: new T.Vector3(), w: new T.Vector3(), k: 0 };
export const cabeza = (dt, muerto) => {
  let n = max(1, Math.ceil(dt / 0.006)),
    h = dt / n;
  CB.k += dt;
  const cae = muerto ? ss(0.9, 2.6, CB.k) : 0,
    TX = 0.02 * cae,
    TY = -0.075 * cae,
    TZ = 0.05 * cae,
    RX = -0.05 * cae + 0.012 * sin(CB.k * 1.7) * cae,
    RZ = 0.11 * cae;
  while (n--) {
    const w2 = cae > 0.1 ? 34 : 95,
      z = cae > 0.1 ? 6 : 7.5;
    CB.v.x += (-(CB.p.x - TX) * w2 - CB.v.x * z) * h;
    CB.v.y += (-(CB.p.y - TY) * w2 - CB.v.y * z) * h;
    CB.v.z += (-(CB.p.z - TZ) * w2 - CB.v.z * z) * h;
    CB.p.addScaledVector(CB.v, h);
    CB.w.x += (-(CB.r.x - RX) * w2 - CB.w.x * z) * h;
    CB.w.y += (-CB.r.y * w2 - CB.w.y * z) * h;
    CB.w.z += (-(CB.r.z - RZ) * w2 - CB.w.z * z) * h;
    CB.r.addScaledVector(CB.w, h);
  }
  CB.p.set(clamp(CB.p.x, -0.17, 0.17), clamp(CB.p.y, -0.12, 0.07), clamp(CB.p.z, -0.13, 0.25));
  CB.r.set(clamp(CB.r.x, -0.27, 0.24), clamp(CB.r.y, -0.38, 0.38), clamp(CB.r.z, -0.3, 0.3));
};
/* reparte un golpe por la cabina; g.n apunta hacia adentro del carro, en ejes del carro */
export function romperCabina(m, g, c, fatal) {
  const V = m.rot;
  if (!V) return;
  const f = clamp((g.vi - 1.5) / 16, 0, 1),
    q = calm ? 0.25 : 1,
    r = Math.random,
    pa = g.tipo === 'paca' ? 0.55 : 1;
  CB.v.addScaledVector(g.n, -min(4.6, g.vi * 0.24) * q * pa);
  CB.v.y -= f * 0.5 * q;
  CB.w.x -= g.n.z < -0.3 ? f * 3.1 * q * pa : -(g.n.z > 0.3 ? f * 4 * q : 0);
  CB.w.y += clamp(g.n.x, -1, 1) * -f * 5.5 * q * pa;
  CB.w.z += ((r() - 0.5) * 2.4 + g.n.x * 4) * f * q * pa;
  if (fatal) CB.k = 0;
  if (pa < 1) return;
  V.susto = max(V.susto, 0.25 + f * 1.3);
  V.hund = max(V.hund, g.p.z > 0.5 ? f : f * 0.3);
  V.eV += (r() < 0.5 ? -1 : 1) * (3 + f * 16);
  if (f > 0.62 || fatal) V.eCae = 1;
  if (f > 0.16) {
    const lado = abs(g.p.x) > 0.62 && abs(g.p.z) < 1.35 ? (g.p.x > 0 ? 1 : 2) : 0,
      poner = (i, u, v, R0, fu) => {
        const p = V.p[i];
        if (p.E.length > 4) return;
        p.E.push(estrella(u * p.w, (1 - v) * p.h, R0 * p.w, fu));
        p.vivo = 0.24;
        p.o.visible = true;
      },
      u = clamp((g.p.x + 0.7) / 1.4, 0.08, 0.92);
    if (lado) poner(lado, clamp((0.72 - g.p.z) / 1.34, 0.12, 0.88), 0.3 + r() * 0.4, 0.2 + f * 0.5, f);
    if (!lado || f > 0.4)
      poner(
        0,
        lado ? (g.p.x > 0 ? 0.93 : 0.07) : clamp(u + (r() - 0.5) * 0.2, 0.08, 0.92),
        lado ? 0.5 : 0.12 + r() * 0.5,
        0.09 + f * 0.42,
        f,
      );
    if (fatal || (f > 0.55 && DANO.real)) {
      poner(0, 0.5 + (r() - 0.5) * 0.5, 0.25 + r() * 0.5, 0.24 + f * 0.3, f);
      poner(0, 0.62 + r() * 0.25, 0.45 + r() * 0.3, 0.16 + f * 0.24, min(1, f * 1.1));
      sfx('vidrio', { v: 0.9, r: 0.85, eco: 0.15 });
      sfx('vidrio', { v: 0.5, r: 1.35, t: 0.11, eco: 0.1 });
    } else sfx('vidrio', { v: 0.25 + f * 0.6, r: 1.3 - f * 0.3, eco: 0.08 });
    const n = floor(6 + f * 46);
    for (let i = 0; i < n && V.S.length < ESTR; i++) {
      const a = r(),
        b2 = r(),
        P = PANES[lado].q,
        p = new T.Vector3(...[0, 1, 2].map((k) => lerp(lerp(P[0][k], P[1][k], a), lerp(P[3][k], P[2][k], a), b2)));
      p.z -= 0.04;
      V.S.push({
        p,
        v: new T.Vector3(
          (r() - 0.5) * 1.6 - (lado ? (lado === 1 ? 1 : -1) * (1 + r() * 2) : 0),
          r() * 1.3,
          lado ? (r() - 0.5) * 2 : -(0.5 + r() * 3.2 * (0.4 + f)),
        ),
        q: new T.Quaternion().setFromEuler(new T.Euler(r() * 6, r() * 6, r() * 6)),
        w: new T.Vector3(rr(30), rr(30), rr(30)),
        k: 0.007 + r() * r() * 0.026,
        y: 0,
      });
    }
    V.es.visible = true;
  }
  if (f > 0.34 && !V.lV) {
    V.lV = new T.Vector3((r() - 0.5) * 1.2, 1.1 + f * 1.4, 1.2 + f * 2.6);
    V.lW = new T.Vector3(rr(14), rr(10), rr(14));
  }
  if (g.p.z > 0.7 && f > 0.2) {
    m.capoB = max(m.capoB, fatal ? 0.8 : 0.08 + f * 0.22);
    m.capoV -= 4 + f * 9;
  }
  if (f > 0.3) V.falla = max(V.falla, f);
  if (fatal) {
    V.falla = 1;
    V.apag = 0.001;
  }
}
/* pantalla del tablero con falla */
export const tabRoto = (m, x) => {
  const V = m.rot;
  if (!V || V.falla < 0.3) return;
  const r = Math.random;
  if (V.apag > 2.6 || (V.apag && r() < 0.22)) {
    x.fillStyle = '#030606';
    x.fillRect(0, 0, 256, 104);
    if (V.apag > 2.6) x.fillStyle = '#0b1513';
    for (let i = 0; i < 3; i++) x.fillRect(r() * 200, r() * 100, 50, 1);
  } else {
    if (r() < 0.5 * V.falla) {
      const y = r() * 80,
        h = 6 + r() * 18;
      const k = x.canvas.width / 256; // el lienzo puede ir al doble
      x.drawImage(x.canvas, 0, y * k, 256 * k, h * k, (r() - 0.5) * 46, y, 256, h);
    }
    if (((V.fT * 3) | 0) % 2) {
      x.fillStyle = '#d3260f';
      x.fillRect(58, 30, 140, 34);
      x.fillStyle = '#fff3da';
      x.textAlign = 'center';
      x.font = '900 25px Kanit,Arial';
      x.fillText(V.apag ? 'MOTOR' : 'REVISAR', 128, 56);
    }
  }
  x.strokeStyle = 'rgba(225,240,240,.75)';
  x.lineWidth = 1.4;
  x.beginPath();
  for (const [a, b2] of [
    [60, 0],
    [0, 42],
    [30, 104],
    [150, 104],
    [256, 70],
    [215, 0],
  ]) {
    x.moveTo(104, 46);
    x.lineTo((104 + a) / 2 + 6, (46 + b2) / 2 - 5);
    x.lineTo(a, b2);
  }
  x.stroke();
};
