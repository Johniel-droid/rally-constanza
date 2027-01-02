import { pisoEn } from '../pistas/piso.js';
import * as T from 'three';
import { sfx } from '../audio/mezcla.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, cos, hypot, lerp, max, min, sin } from '../nucleo/mate.js';
import { ST, TH } from '../pistas/pista.js';
import { mix } from '../render/escena.js';
import { box, cyl, merge } from '../render/geometria.js';
import { DURA } from './mano.js';
import { BM } from './pintura.js';
import { PANES } from './rotura.js';

/* ═════════ PARABRISAS VIVO: gotas, tierra y limpiaparabrisas ═════════
   Lo que barren las plumillas queda limpio; las esquinas se quedan sucias, como en un rally de verdad. */
export const PV = { W: 640, H: 240, L: 0.785, xw: (v) => lerp(0.7, 0.585, v), pi: [0.44, -0.16], r0: 0.1, r1: 0.6 };
export function armarParabrisas(m) {
  const P = PANES[0],
    mk = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    },
    cv = mk(PV.W, PV.H),
    lo = mk(PV.W / 2, PV.H / 2),
    t = new T.CanvasTexture(cv);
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
        q = j / B2;
      p.push(
        ...[0, 1, 2].map(
          (k) => lerp(lerp(P.q[0][k], P.q[1][k], a), lerp(P.q[3][k], P.q[2][k], a), q) + [0, 0.012, 0.01][k],
        ),
      );
      u.push(a, q);
      if (i < A && j < B2) {
        const e = j * (A + 1) + i;
        ix.push(e, e + 1, e + A + 1, e + 1, e + A + 2, e + A + 1);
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
  o.renderOrder = 2;
  o.visible = false;
  m.In.add(o);
  // plumillas: giran sobre el plano del vidrio
  const br = PV.pi.map((x) => {
    const E = new T.Group();
    E.position.set(x, 0.968, 0.892);
    E.rotation.x = Math.atan2(-0.66, 0.425);
    const G = new T.Group();
    E.add(G);
    G.add(
      new T.Mesh(
        merge([
          { c: 0x101214, g: cyl([0, 0, 0], [0, 0.36, 0.012], 0.007, 0.005, 6) },
          { c: 0x1a1c1f, g: box(0.012, 0.5, 0.008, 0, 0.35, 0.004) },
          { c: 0x23272b, g: cyl([0, 0, -0.012], [0, 0, 0.014], 0.014, 0.014, 8) },
        ]),
        BM.c,
      ),
    );
    m.In.add(E);
    return G;
  });
  m.pb = {
    o,
    t,
    cv,
    g: cv.getContext('2d'),
    lo,
    lg: lo.getContext('2d'),
    br,
    D: [],
    s: 0,
    an: 0,
    ant: 0,
    ciclos: 0,
    mov: false,
    tT: 0,
    pol: 0,
  };
  limpiarParabrisas(m);
}
export function limpiarParabrisas(m) {
  const q = m.pb;
  if (!q) return;
  q.D = [];
  q.lg.clearRect(0, 0, q.lo.width, q.lo.height);
  q.s = 0;
  q.an = 0;
  q.ant = 0;
  q.ciclos = 0;
  q.pol = 0;
  q.sec = 0;
  q.muda = 1;
  q.br.forEach((G) => (G.rotation.z = -1.42));
}
export const gota = (q, u, v, r, k) => {
  if (q.D.length > 170) q.D.shift();
  q.D.push({ u, v, r, k, f: Math.random() * 0.5 + 0.6 });
};
/* salpicadura de barro o agua contra el vidrio */
export const manchar = (m, n, c, agua) => {
  const q = m.pb;
  if (!q) return;
  const g = q.lg,
    w = q.lo.width,
    h = q.lo.height,
    r = Math.random;
  q.muda = 1;
  if (agua) {
    for (let i = 0; i < n * 3; i++) gota(q, r(), r(), 1.6 + r() * r() * 7, 1);
    q.ciclos = max(q.ciclos, 3);
    return;
  }
  for (let i = 0; i < n; i++) {
    const x = r() * w,
      y = h * (1 - r() ** 1.4),
      s = 0.8 + r() * r() * 5.5;
    g.fillStyle = c;
    g.globalAlpha = 0.35 + r() * 0.5;
    g.beginPath();
    g.ellipse(x, y, s, s * (1 + r() * 1.6), (x / w - 0.5) * -1.2, 0, 7);
    g.fill();
    if (r() < 0.3) {
      g.lineWidth = s * 0.5;
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (x / w - 0.5) * 16, y - 6 - r() * 16);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  q.s = min(1, q.s + n * 0.006);
  if (q.s > 0.3) q.ciclos = max(q.ciclos, 2);
};
/* chorro de agua: ablanda lo pegado y las plumillas dan tres pasadas */
export const lavar = (m) => {
  const q = m && m.pb;
  if (!q || EST.state !== 'run' || q.lava > 0 || q.pide) return;
  q.pide = 1;
  q.espera = estira(m);
};
/* desde la cabina, el piloto lleva la mano a la palanquita, y el agua y las plumillas salen cuando la baja */
const LLEGA = 0.24;
const estira = (m) => {
  if (EST.camM !== 2 || !m.manos.length || m.rot.apag > 0) return 0;
  m.tA = DURA.agua;
  return LLEGA;
};
const ANG0 = -1.42;
const ANG1 = 0.42;
// posición de reposo y tope
export const moverParabrisas = (m, c, dt, ver) => {
  const q = m.pb;
  if (!q) return;
  const rt = m.rot.apag > 0,
    llu = !!TH.llu,
    nie = !llu && (ST.tema === 'escarcha' || TH.nev === 2),
    v = max(0, c.vel || 0),
    r = Math.random,
    run = EST.state === 'run' || EST.state === 'count';
  // lluvia, nieve y polvo
  if (run && !rt) {
    if (llu || nie) {
      let n = dt * (llu ? 34 + v * 4.2 : 5 + v * 1.1);
      while (n > r() && n > 0) {
        gota(q, r(), r(), llu ? 1.5 + r() * r() * 5.5 : 1.4 + r() * 2.2, llu ? 1 : 2);
        n--;
      }
      q.sec = 0.5;
    } else q.sec = max(0, q.sec - dt * 0.2);
    if (!llu && !pisoEn(EST.b.s, EST.b.d).asf && v > 6) {
      q.pol += dt * v * (nie ? 0.0006 : 0.0013);
      if (q.pol > 0.012) {
        const g = q.lg,
          w = q.lo.width,
          h = q.lo.height;
        g.fillStyle = q.col || (q.col = '#' + mix(TH.dust, 0xd8c0a0, 0.25).convertLinearToSRGB().getHexString());
        q.pol = 0;
        for (let i = 0; i < 26; i++) {
          g.globalAlpha = 0.09 + r() * 0.13;
          const s = 2 + r() * 13;
          g.beginPath();
          g.ellipse(r() * w, h * (1 - r() ** 1.2), s, s * 0.7, 0, 0, 7);
          g.fill();
        }
        for (let i = 0; i < 22; i++) {
          g.globalAlpha = 0.35 + r() * 0.4;
          g.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6);
        }
        g.globalAlpha = 1;
        q.s = min(1, q.s + 0.011);
        q.muda = 1;
        if (q.s > 0.42) q.ciclos = max(q.ciclos, 2);
      }
    }
  }
  if (q.pide && !(q.espera > 0)) {
    q.pide = 0;
    q.toco = 1;
    q.lava = 0.7;
    q.ciclos = max(q.ciclos, 3);
    sfx('agua', { v: 0.12, r: 2.2, eco: 0 });
  }
  // chorritos del lavaparabrisas: salen de abajo y suben en abanico
  if (q.lava > 0) {
    q.lava -= dt;
    for (let i = 0; i < 5; i++) {
      const x = i % 2 ? 0.27 : 0.68,
        a = (r() - 0.5) * 0.5;
      gota(q, x + a * 0.6, 0.25 + r() * 0.55, 1.5 + r() * 3.5, 1);
    }
    q.lg.globalCompositeOperation = 'destination-out';
    q.lg.fillStyle = 'rgba(0,0,0,' + min(1, dt * 1.6) + ')';
    q.lg.fillRect(0, 0, q.lo.width, q.lo.height);
    q.lg.globalCompositeOperation = 'source-over';
    q.muda = 1;
  }
  // plumillas. Cuando arrancan solas por el sucio o la lluvia, también las enciende el piloto
  const an0 = q.an,
    quiere = q.ciclos > 0 || (llu && run);
  if (!quiere && !q.mov) q.toco = 0;
  if (quiere && !q.mov && !q.toco) {
    q.toco = 1;
    if (!(q.espera > 0) && run) q.espera = estira(m);
  }
  if (q.espera > 0) q.espera -= dt;
  if (!rt && !(q.espera > 0) && (q.mov || q.ciclos > 0 || (llu && run))) {
    q.mov = true;
    q.fa = (q.fa || 0) + dt / (llu ? 1.25 : 1.05);
    if (q.fa >= 1) {
      q.fa = 0;
      q.ciclos = max(0, q.ciclos - 1);
      if (!llu && q.ciclos <= 0) q.mov = false;
      q.s *= 0.3;
    }
    q.an = 0.5 - 0.5 * cos(q.fa * 2 * PI);
    if ((ver && an0 < 0.04 && q.an >= 0.04) || (ver && an0 > 0.96 && q.an <= 0.96))
      sfx('goma', { v: 0.16, r: 0.9 + r() * 0.2, eco: 0.03 });
  }
  const a0 = lerp(ANG0, ANG1, an0),
    a1 = lerp(ANG0, ANG1, q.an);
  if (rt) q.br.forEach((G, i) => (G.rotation.z = lerp(G.rotation.z, i ? -0.35 : -0.9, min(1, dt * 3))));
  else q.br.forEach((G) => (G.rotation.z = a1));
  if (abs(a1 - a0) > 1e-4) {
    const lo = min(a0, a1) - 0.03,
      hi = max(a0, a1) + 0.03,
      g = q.lg,
      w = q.lo.width,
      h = q.lo.height;
    q.muda = 1;
    // en el plano del vidrio: x hacia la izquierda del piloto, y hacia arriba
    const pt2 = (x, a, R0) => {
      const X2 = x - sin(a) * R0,
        Y2 = cos(a) * R0,
        vv = Y2 / PV.L;
      return [((X2 / PV.xw(vv) + 1) / 2) * w, (1 - vv) * h];
    };
    g.globalCompositeOperation = 'destination-out';
    for (const x of PV.pi) {
      g.beginPath();
      for (let k = 0; k <= 3; k++) g[k ? 'lineTo' : 'moveTo'](...pt2(x, lerp(lo, hi, k / 3), PV.r1));
      for (let k = 3; k >= 0; k--) g.lineTo(...pt2(x, lerp(lo, hi, k / 3), PV.r0));
      g.closePath();
      g.fillStyle = 'rgba(0,0,0,.62)';
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    q.D = q.D.filter((d) => {
      const Y2 = d.v * PV.L,
        X2 = (d.u * 2 - 1) * PV.xw(d.v);
      return !PV.pi.some((x) => {
        const R0 = hypot(X2 - x, Y2),
          a = Math.atan2(-(X2 - x), Y2);
        return R0 < PV.r1 && R0 > PV.r0 && a > lo && a < hi;
      });
    });
  }
  if (!ver) {
    q.o.visible = false;
    return;
  }
  pintarPB(q, (v - 11) * 0.012, dt);
};
export const pintarPB = (q, em, dt) => {
  const lento = em < -0.07;
  // las gotas se juntan y corren: hacia abajo si vas lento, hacia arriba cuando el viento empuja
  for (const d of q.D) {
    if (d.k === 2) {
      d.r -= dt * 0.9;
      q.muda = 1;
      continue;
    }
    if (d.r > 1.9) {
      d.v += dt * (em * d.r * 0.45 - (lento ? 0.05 : 0)) * d.f;
      d.u += dt * (d.u - 0.5) * max(0, em) * d.r * 0.3;
      q.muda = 1;
    }
  }
  q.D = q.D.filter((d) => d.v < 1.02 && d.v > -0.02 && d.r > 0.4);
  if ((q.tT -= dt) > 0) return;
  q.tT = 1 / 30;
  q.o.visible = q.D.length > 0 || q.s > 0.004 || (q.muda === 1 && q.o.visible);
  if (!q.muda) return;
  q.muda = 0;
  const g = q.g,
    W = PV.W,
    H = q.cv.height,
    lz = TH.night ? 0.45 : 1;
  g.clearRect(0, 0, W, H);
  g.imageSmoothingEnabled = true;
  g.globalAlpha = TH.night ? 0.5 : 0.85;
  g.drawImage(q.lo, 0, 0, W, H);
  g.globalAlpha = 1;
  for (const d of q.D) {
    const x = d.u * W,
      y = (1 - d.v) * H,
      s = d.r;
    if (d.k === 2) {
      g.fillStyle = `rgba(${(225 * lz) | 0},${(236 * lz) | 0},${(248 * lz) | 0},.8)`;
      g.beginPath();
      g.arc(x, y, s, 0, 7);
      g.fill();
      continue;
    }
    const al = s * (1 + max(0, em) * 1.3);
    g.fillStyle = `rgba(${(120 * lz) | 0},${(142 * lz) | 0},${(148 * lz) | 0},.55)`;
    g.beginPath();
    g.ellipse(x, y, s, al, 0, 0, 7);
    g.fill();
    if (s > 1.3) {
      g.fillStyle = `rgba(${(240 * lz) | 0},${(248 * lz) | 0},${(250 * lz) | 0},.85)`;
      g.beginPath();
      g.ellipse(x - s * 0.25, y + al * 0.38, s * 0.42, s * 0.26, 0, 0, 7);
      g.fill();
      g.strokeStyle = 'rgba(16,24,26,.6)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(x, y, s, al, 0, PI * 1.05, PI * 1.95);
      g.stroke();
    }
  }
  q.t.needsUpdate = true;
};
/* cámara del choque por fuera: busca el lado despejado y gira despacio alrededor del carro */
