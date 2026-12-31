import { agua, alrededor, comarca } from './comarca.js';
import { soltar } from '../render/recursos.js';
import * as T from 'three';
import { O, band, far, inst } from './bandas.js';
import { arcen, mezcla } from '../pistas/piso.js';
import { AGI, campo, caserios, horq, orillas, senales } from './decorado.js';
import { CART, letrero, malla, rayas } from './letreros.js';
import { lugares } from './lugares.js';
import { VAR, bushG, flowG, parcela, rockG, treeGeo, tuftG } from './plantas.js';
import { EST } from '../nucleo/estado.js';
import {
  PI,
  abs,
  clamp,
  coarse,
  cos,
  exp,
  fbm,
  floor,
  hsh,
  hypot,
  lerp,
  max,
  min,
  rng,
  sin,
  ss,
  vn,
} from '../nucleo/mate.js';
import { SMX } from '../pistas/circuitos.js';
import {
  K,
  NV,
  RL,
  ST,
  START,
  TH,
  X,
  Y,
  Z,
  at,
  base,
  bosque,
  chop,
  hole,
  lad,
  lag,
  near,
  obstacles,
  pads,
  place,
  riel,
  rios,
  surf,
  terr,
} from '../pistas/pista.js';
import { R, S, cc, col, hemi, lamp, mix, sun } from '../render/escena.js';
import { box, cyl, jig, merge, pegar, std, tex } from '../render/geometria.js';
import { M, cieloC, landM, roadM } from '../render/materiales.js';

/* normales suaves de una malla de n filas por q columnas */
const normales = (P, O2, n, q, sg) => {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < q; j++) {
      const a = (min(n - 1, i + 1) * q + j) * 3,
        b = (max(0, i - 1) * q + j) * 3,
        c = (i * q + min(q - 1, j + 1)) * 3,
        d = (i * q + max(0, j - 1)) * 3,
        ax = P[a] - P[b],
        ay = P[a + 1] - P[b + 1],
        az = P[a + 2] - P[b + 2],
        bx = P[c] - P[d],
        by = P[c + 1] - P[d + 1],
        bz = P[c + 2] - P[d + 2];
      let x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx;
      const s = y < 0 ? -1 : 1,
        l = s / (hypot(x, y, z) || 1),
        k = (i * q + j) * 3;
      O2[k] = x * l;
      O2[k + 1] = y * l;
      O2[k + 2] = z * l;
    }
};
/* en un circuito solo se construye una vuelta; la segunda pasa por el mismo sitio */
export function mundo() {
  if (!ST.mx) {
    mundo1();
    return;
  }
  const g = [EST.N, EST.FIN, EST.notes, EST.lips, EST.curves];
  EST.FIN -= ST.L;
  EST.N = NV;
  const v = (q) => q.s < EST.N - 4;
  EST.notes = EST.notes.filter(v);
  EST.lips = EST.lips.filter(v);
  EST.curves = EST.curves.filter(v);
  try {
    mundo1();
  } finally {
    [EST.N, EST.FIN, EST.notes, EST.lips, EST.curves] = g;
  }
  for (const o of obstacles)
    if (o.s >= SMX - 8) {
      const b = max(0, floor((o.s + ST.L) / 8));
      (EST.obIdx[b] = EST.obIdx[b] || []).push(o);
    }
}
function mundo1() {
  soltar(EST.W);
  EST.W = new T.Group();
  S.add(EST.W);
  EST.bands = [];
  EST.montones = [];
  const r = rng(ST.seed + 99),
    th = TH,
    // colores del camino metro a metro: los del piso, con algo del suelo de la región
    RCo = [0, 1, 2, 3].map((k) => {
      const t = col(th.road[k]),
        c = (p) => (p.asf || p.n === 'grava' || p.n === 'escarcha' ? col(p.road[k]) : col(p.road[k]).lerp(t, 0.25));
      return ['r', 'g', 'b'].map((q) => mezcla((p) => c(p)[q]));
    }),
    TX = [0, 1, 2].map((k) => mezcla((p) => p.tex[k], 3)),
    HU = mezcla((p) => p.hum, 7),
    HO = mezcla((p) => p.hue, 6),
    AS = mezcla((p) => p.asf, 3),
    rc = [0, 1, 2, 3].map(() => new T.Color()),
    gc = th.g.map(col),
    bk = col(th.bank);
  R.toneMappingExposure = th.exp;
  S.fog.color = col(th.fog);
  S.fog.near = th.fogD[0];
  S.fog.far = th.fogD[1];
  S.background = col(th.fog);
  hemi.color = col(th.hemi[0]);
  hemi.groundColor = col(th.hemi[1]);
  hemi.intensity = th.hemi[2];
  sun.color = col(th.sunC);
  sun.intensity = th.sunI;
  lamp.intensity = th.night ? 6 : 0;
  {
    // camino: se calcula una malla completa con sus normales y luego se reparte en trozos
    const D0 = [
        0.45, 0.85, 1.25, 1.75, 2.3, 2.9, 3.4, 3.8, 4.2, 4.6, 5, 5.4, 5.9, 6.6, 7.5, 8.7, 10.3, 12.3, 14.4, 16.5,
      ],
      D = [
        ...D0.slice()
          .reverse()
          .map((v) => -v),
        0,
        ...D0,
      ],
      Q = D.length,
      P = new Float32Array(EST.N * Q * 3),
      C = new Float32Array(EST.N * Q * 3),
      NO = new Float32Array(EST.N * Q * 3),
      j5 = D.indexOf(-5),
      j6 = D.indexOf(5);
    const TZ = new Float32Array(EST.N * Q * 4),
      arc = arcen(),
      bkA = col(arc.road[0]).lerp(bk, 0.45);
    cieloC.value.copy(col(th.sky[2])).multiplyScalar(th.night ? 0.8 : 0.62);
    for (let i = 0; i < EST.N; i++)
      for (let j = 0; j < Q; j++) {
        if (!j) for (let k = 0; k < 4; k++) rc[k].setRGB(RCo[k][0][i], RCo[k][1][i], RCo[k][2][i]);
        const li = AS[i];
        let tapa = 0;
        let d = D[j],
          a = abs(d);
        {
          const kk = K[i];
          if (kk * d < 0 && a * abs(kk) > 0.8) d = (Math.sign(d) * 0.8) / abs(kk);
        }
        a = abs(d);
        const g0 = vn(i * 0.33, j * 3.7);
        if (a > 5.6 && a < 16) d += (g0 - 0.5) * 0.9 * Math.sign(d);
        a = abs(d);
        const w = place(i, d);
        let y = terr(w.x, w.z, { i, s: i, d });
        if (a > 5.5 && (RL || ST.mx)) {
          const g = near(w.x, w.z);
          if (abs(g.i - i) > 24 && abs(g.d) < a + 1) {
            y = min(y, terr(w.x, w.z, g)) - 1.4;
            tapa = 1;
          }
        }
        const rut = exp(-(((a - 0.85 - (vn(i * 0.06, 2) - 0.5) * 0.3) / 0.3) ** 2));
        y +=
          a < 5.2
            ? chop(i, d) * 0.75 +
              (1 - li) *
                ((vn(w.x * 0.9, w.z * 0.9) - 0.5) * 0.035 -
                  rut * HO[i] +
                  (0.02 + HO[i] * 0.7) * exp(-(((a - 3.5) / 0.4) ** 2)))
            : a < 16
              ? (vn(w.x * 0.6, w.z * 0.6) - 0.5) * (th.calle ? 0.03 : 0.3)
              : 0;
        if (j === 0 || j === Q - 1) y -= 1.6;
        const m = fbm(w.x * 0.09, w.z * 0.09),
          m2 = vn(w.x * 0.5 + 40, w.z * 0.5),
          borde = (vn(i * 0.19, d > 0 ? 3 : 9) - 0.5) * 0.8;
        cc.copy(rc[0])
          .lerp(rc[1], ss(0.48, 0.72, m) * 0.6)
          .lerp(rc[2], ss(0.46, 0.28, m) * 0.55)
          .multiplyScalar(0.95 + 0.1 * m2);
        cc.lerp(rc[3], rut * 0.3 * (1 - li));
        const e = ss(3.7 + 0.05 * li, 4.7 - 0.65 * li, a + borde * (1 - 0.75 * li));
        cc.lerp(bkA, e * (0.7 + 0.3 * m2)).lerp(bk, ss(4.8, 5.8, a) * 0.6);
        {
          const q = (i * Q + j) * 4;
          TZ[q] = lerp(TX[0][i], arc.tex[0], e);
          TZ[q + 1] = lerp(TX[1][i], arc.tex[1] + 0.12, e);
          TZ[q + 2] = TX[2][i] * (1 - e);
          TZ[q + 3] = HU[i] * (1 - 0.6 * e) * (0.75 + 0.25 * rut);
        }
        const l = lad[i] * (d > 0 ? 1 : -1),
          corte = ss(0.5, 1.3, l) * ss(5.1, 5.7, a) * (1 - ss(7.4, 8.6, a + (g0 - 0.5) * 1.6)),
          gr =
            ss(5, 6.7, a + borde * 1.7) *
            (0.55 + 0.45 * ss(0.3, 0.55, vn(w.x * 0.13, w.z * 0.13))) *
            (hole[i] > 0.5 ? 0.12 : 1) *
            (1 - corte * 0.92);
        if (gr) {
          const q = fbm(w.x * 0.08, w.z * 0.08),
            t = gc[0]
              .clone()
              .lerp(gc[1], ss(0.45, 0.7, q))
              .lerp(gc[2], ss(0.48, 0.3, q));
          cc.lerp(t, gr);
        }
        if (corte > 0.01) cc.multiplyScalar(1 - corte * 0.22 * vn(w.x * 0.8, y * 2.2));
        if (hole[i] > 0.5) cc.lerp(rc[3], 0.55);
        const k = (i * Q + j) * 3;
        P[k] = w.x;
        P[k + 1] = y;
        P[k + 2] = w.z;
        C[k] = cc.r;
        C[k + 1] = cc.g;
        C[k + 2] = cc.b;
      }
    normales(P, NO, EST.N, Q, 1);
    const TRAMO = 120; // metros por malla
    const tira = (lados, m, uv) => {
      for (let c0 = 0; c0 < EST.N - 1; c0 += TRAMO) {
        const end = min(EST.N - 1, c0 + TRAMO),
          fil = end - c0 + 1,
          nv = lados.reduce((t, [A, B2]) => t + fil * (B2 - A + 1), 0),
          p = new Float32Array(nv * 3),
          c = new Float32Array(nv * 3),
          n = new Float32Array(nv * 3),
          u = new Float32Array(nv * 2),
          z = uv ? new Float32Array(nv * 4) : null,
          ix = new (nv > 65535 ? Uint32Array : Uint16Array)(
            lados.reduce((t, [A, B2]) => t + (fil - 1) * (B2 - A) * 6, 0),
          );
        let v = 0,
          t = 0;
        for (const [A, B2] of lados) {
          const W2 = B2 - A + 1,
            v0 = v;
          for (let i = c0; i <= end; i++) {
            const k0 = (i * Q + A) * 3,
              k1 = (i * Q + B2 + 1) * 3;
            p.set(P.subarray(k0, k1), v * 3);
            c.set(C.subarray(k0, k1), v * 3);
            n.set(NO.subarray(k0, k1), v * 3);
            if (uv) z.set(TZ.subarray((i * Q + A) * 4, (i * Q + B2 + 1) * 4), v * 4);
            for (let j = A; j <= B2; j++, v++) {
              const k = (i * Q + j) * 3;
              u[v * 2] = uv ? D[j] / 10 + 0.5 : P[k] / 6;
              u[v * 2 + 1] = uv ? i / 10 : P[k + 2] / 6;
              if (i > c0 && j > A) {
                const q = v0 + (i - c0) * W2 + j - A,
                  par = (i + j) % 2;
                ix[t++] = q;
                ix[t++] = par ? q - 1 : q - W2 - 1;
                ix[t++] = q - W2;
                ix[t++] = par ? q - 1 : q;
                ix[t++] = par ? q - W2 - 1 : q - 1;
                ix[t++] = par ? q - W2 : q - W2 - 1;
              }
            }
          }
        }
        const o = malla(p, c, u, ix, m, n);
        if (uv) o.geometry.setAttribute('mz', new T.Float32BufferAttribute(z, 4));
        band(o, 0, 0);
      }
    };
    tira([[j5, j6]], roadM, true);
    tira(
      [
        [0, j5],
        [j6, Q - 1],
      ],
      landM,
    );
  }
  {
    // terreno
    const C = 6,
      TL = 22,
      x0 = min(...X) - 250,
      z0 = min(...Z) - 250,
      w = floor((max(...X) + 250 - x0) / C) + 1,
      h = floor((max(...Z) + 250 - z0) / C) + 1,
      P = new Float32Array(w * h * 3),
      K2 = new Float32Array(w * h * 3),
      NO = new Float32Array(w * h * 3),
      vale = new Uint8Array(Math.ceil(w / TL) * Math.ceil(h / TL)),
      tw = Math.ceil(w / TL),
      R1 = 250 + TL * C * 0.75;
    for (let j = 0; j < Math.ceil(h / TL); j++)
      for (let i = 0; i < tw; i++)
        vale[j * tw + i] =
          abs(
            hypot(
              ...((n) => [x0 + (i + 0.5) * TL * C - X[n.i], z0 + (j + 0.5) * TL * C - Z[n.i]])(
                near(x0 + (i + 0.5) * TL * C, z0 + (j + 0.5) * TL * C),
              ),
            ),
          ) < R1
            ? 1
            : 0;
    const usa = (i, j) => {
      const a = floor(i / TL),
        b = floor(j / TL);
      for (const u of [a, i % TL === 0 ? a - 1 : a])
        for (const v of [b, j % TL === 0 ? b - 1 : b]) if (u >= 0 && v >= 0 && vale[v * tw + u]) return true;
      return false;
    };
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 3,
          x = x0 + i * C + (hsh(i, j) - 0.5) * 3,
          z = z0 + j * C + (hsh(j, i + 9) - 0.5) * 3;
        P[k] = x;
        P[k + 2] = z;
        if (!usa(i, j) && !usa(min(w - 1, i + 1), j) && !usa(i, min(h - 1, j + 1))) continue;
        const n = near(x, z),
          a = abs(n.d),
          end = n.i === 0 || n.i === EST.N - 1;
        let y = terr(x, z, n) + (a > 16 ? (hsh(i + 3, j) - 0.5) * 0.5 : 0);
        const inn = !(end && hypot(x - X[n.i], z - Z[n.i]) > 12);
        if (a < 15 && inn && at(hole, n.s - 6) + at(hole, n.s) + at(hole, n.s + 6) > 0) y -= 4.4;
        else if (a < 11.5 && inn) y -= 4.8;
        const q = fbm(x * 0.08, z * 0.08);
        cc.copy(gc[0])
          .lerp(gc[1], ss(0.45, 0.7, q))
          .lerp(gc[2], ss(0.48, 0.3, q))
          .lerp(bk, ss(0.66, 0.8, vn(x * 0.06 + 9, z * 0.06)) * 0.5);
        if ((ST.real != null || ST.mx) && th.campos !== 0) parcela(x, z, a, cc);
        const s = 0.92 + 0.14 * hsh(i, j + 7);
        P[k + 1] = y;
        K2[k] = cc.r * s;
        K2[k + 1] = cc.g * s;
        K2[k + 2] = cc.b * s;
      }
    normales(P, NO, h, w, -1);
    // se calcula por baldosas y se dibuja de a cuatro (2 × 2), para gastar menos llamadas
    for (let B0 = 0; B0 < h - 1; B0 += TL * 2)
      for (let A0 = 0; A0 < w - 1; A0 += TL * 2) {
        const p = [],
          c = [],
          n = [],
          u = [],
          ix = [];
        for (const b0 of [B0, B0 + TL])
          for (const a0 of [A0, A0 + TL]) {
            if (b0 >= h - 1 || a0 >= w - 1 || !vale[floor(b0 / TL) * tw + floor(a0 / TL)]) continue;
            const e = min(h - 1, b0 + TL),
              f = min(w - 1, a0 + TL),
              q = f - a0 + 1,
              v0 = p.length / 3;
            for (let j = b0; j <= e; j++)
              for (let i = a0; i <= f; i++) {
                const k = (j * w + i) * 3;
                p.push(P[k], P[k + 1], P[k + 2]);
                c.push(K2[k], K2[k + 1], K2[k + 2]);
                n.push(NO[k], NO[k + 1], NO[k + 2]);
                u.push(P[k] / 6, P[k + 2] / 6);
                if (j > b0 && i > a0) {
                  const m = v0 + (j - b0) * q + i - a0;
                  (i + j) % 2
                    ? ix.push(m, m - q, m - 1, m - 1, m - q, m - q - 1)
                    : ix.push(m, m - q, m - q - 1, m, m - q - 1, m - 1);
                }
              }
          }
        if (ix.length) band(malla(p, c, u, ix, landM, n));
      }
  }
  // cielo y lomas lejanas
  while (far.children.length) soltar(far.children[0]);
  {
    const sk = tex(1024, 512, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h * 0.5),
        s = th.sky.map((v) => '#' + new T.Color(v).getHexString());
      q.addColorStop(0, s[0]);
      q.addColorStop(0.62, s[1]);
      q.addColorStop(1, s[2]);
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      if (th.night) {
        for (let i = 0; i < 420; i++) {
          g.fillStyle = `rgba(235,242,255,${0.2 + r() * 0.8})`;
          const v = r() < 0.08 ? 1.7 : 0.9;
          g.fillRect(r() * w, r() * h * 0.44, v, v);
        }
      }
      const cl = th.night ? '120,145,190' : '255,250,238',
        sh = th.night ? '20,30,55' : '150,160,172';
      for (let k = 0; k < 15; k++) {
        const x = r() * w,
          y = h * (0.22 + r() * 0.2),
          L = 60 + r() * 150;
        for (let i = 0; i < 26; i++) {
          const a = x + (r() - 0.5) * L,
            b = y + (r() - 0.5) * L * 0.1,
            R2 = 8 + r() * 20;
          for (const o of [-w, 0, w]) {
            const G = g.createRadialGradient(a + o, b, 0, a + o, b, R2);
            G.addColorStop(0, `rgba(${i < 9 ? sh : cl},${th.night ? 0.05 : 0.16})`);
            G.addColorStop(1, `rgba(${cl},0)`);
            g.fillStyle = G;
            g.fillRect(a + o - R2, b - R2, R2 * 2, R2 * 2);
          }
        }
      }
      if (!th.night) {
        g.filter = 'blur(4px)';
        g.drawImage(g.canvas, 0, 0);
        g.filter = 'none';
      }
    });
    const m = new T.Mesh(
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
    [
      [1250, 250, 0.58],
      [860, 150, 0.34],
      [600, 78, 0.14],
    ].forEach(([rr, hh, hz], L) => {
      const p = [],
        c = [],
        ix = [],
        Q = 110,
        V = 4,
        A = col(th.hill),
        F = col(th.sky[2]).lerp(col(th.fog), 0.5),
        MAR = col([0x5f9fb4, 0x3f8aa6, 0x2f7f9c][L]);
      for (let i = 0; i <= Q; i++)
        for (let j = 0; j <= V; j++) {
          const a = ((i % Q) / Q) * 2 * PI,
            k = j / V,
            n = fbm(cos(a) * 3.2 + L * 9 + 20, sin(a) * 3.2 + 20),
            n2 = hsh(i % Q, j + L * 9),
            R2 = rr + (1 - k) * -rr * 0.16 + (n2 - 0.5) * 50,
            mar = th.mar ? ss(0.2, 0.5, cos(a - (th.marA ?? 0.6))) : 0, // hacia ese lado se abre el mar
            alt = hh * (th.mont || 1) * (1 - mar),
            y =
              -40 +
              (alt * (0.35 + 1.25 * n) + 40 - mar * (14 - L * 4)) * k ** 0.8 * (j === V ? 1 : 0.95) +
              (n2 - 0.5) * alt * 0.1;
          p.push(cos(a + (n2 - 0.5) * 0.03) * R2, y, sin(a + (n2 - 0.5) * 0.03) * R2);
          cc.copy(A)
            .multiplyScalar(0.8 + 0.45 * n2)
            .lerp(F, clamp(hz + (1 - k) * 0.22, 0, 1));
          if (mar) cc.lerp(MAR, mar);
          c.push(cc.r, cc.g, cc.b);
          if (i && j) {
            const q = i * (V + 1) + j;
            ix.push(q, q - 1, q - V - 1, q - 1, q - V - 2, q - V - 1);
          }
        }
      const o = malla(
        p,
        c,
        null,
        ix,
        new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, fog: false }),
      );
      o.receiveShadow = false;
      far.add(o);
    });
  }
  lugares();
  const used = [],
    libre = (x, z, q) => {
      for (const u of used) if ((u.x - x) ** 2 + (u.z - z) ** 2 < (u.r + q) ** 2) return false;
      return true;
    };
  if (ST.real != null) {
    caserios(r, used);
    comarca(r, used, libre);
  } else if (ST.mx) alrededor(r, used, libre);
  const zonas = ST.mx
    ? [START + 6, EST.FIN - 4]
    : EST.notes
        .filter(
          (q) =>
            q.f === 'salto' || q.f === 'doble' || q.f === 'vado' || ((q.f === 'rampa' || q.f === 'mesa') && q.s % 2),
        )
        .map((q) => q.s + 20)
        .concat(ST.real != null ? horq() : [], [START + 6, EST.FIN - 4]);
  {
    // cinta que cuelga entre estacas, público, carpas, vallas
    const post = [],
      tp = [],
      tc = [],
      ti = [],
      shirts = [0xe9e6dd, 0xb5342a, 0x24426b, 0x2b2d30, 0x7f9fb8, 0xc9b48c, 0x4d6b4a, 0xd9d4c8];
    for (const z of zonas)
      for (const e of [-1, 1]) {
        let pr = null;
        for (let s = z - 26; s <= z + 26; s += 2.9) {
          if (s < 2 || s > EST.N - 3) continue;
          const hz = at(hole, s) > 0;
          const w = place(s, e * (6.9 + 0.3 * sin(s))),
            y = Y(w.x, w.z) - 0.05;
          if (!hz) post.push({ x: w.x, y: y + 0.42, z: w.z, rz: (r() - 0.5) * 0.14, rx: (r() - 0.5) * 0.14 });
          if (pr && !hz && !pr.hz)
            for (let k = 0; k <= 10; k++) {
              const t = k / 10,
                x = lerp(pr.x, w.x, t),
                zz = lerp(pr.z, w.z, t),
                yy = lerp(pr.y, y, t) + 0.82 - 0.2 * 4 * t * (1 - t);
              const b = tp.length / 3,
                q = k % 2 ? [0.72, 0.03, 0.02] : [0.9, 0.9, 0.86];
              tp.push(x, yy, zz, x, yy + 0.085, zz);
              tc.push(...q, ...q);
              if (k) ti.push(b - 2, b - 1, b, b, b - 1, b + 1);
            }
          pr = { x: w.x, y, z: w.z, hz };
        }
      }
    inst(merge([{ g: cyl([0, -0.5, 0], [0, 0.5, 0], 0.045, 0.038, 5), c: 0x6b4326 }]), M.world, post);
    const t = malla(tp, tc, null, ti, M.plain);
    t.castShadow = true;
    EST.W.add(t);
    zonas.forEach((z, i) => {
      const e = i % 2 ? 1 : -1,
        w = place(z + ((i % 3) - 1) * 9, e * 16);
      if (
        !libre(w.x, w.z, 4) ||
        (ST.mx && abs(near(w.x, w.z).d) < 12) ||
        (lag > 0 && (abs(z - lag) < 48 || hypot(w.x - X[lag], w.z - Z[lag]) < 40))
      )
        return;
      used.push({ x: w.x, z: w.z, r: 4.5 });
      for (const a of [-2, 2])
        for (const c of [-2, 2])
          obstacles.push({
            x: w.x + a * cos(w.h + 0.3) + c * sin(w.h + 0.3),
            z: w.z - a * sin(w.h + 0.3) + c * cos(w.h + 0.3),
            s: near(w.x, w.z).s,
            y: Y(w.x, w.z),
            alto: 2.4,
            rr: 0.4,
            k: 'poste',
          });
      const y = Y(w.x, w.z),
        a = [0xe9712a, 0xf3eee2, 0x1f8a7d][i % 3],
        P = [];
      for (const q of [-1, 1])
        for (const k of [-1, 1])
          P.push({ g: cyl([q * 2, -0.8, k * 2], [q * 2, 2.3, k * 2], 0.05, 0.05, 5), c: 0xd5d8da });
      P.push(
        { g: new T.ConeGeometry(3.15, 1.3, 4).rotateY(PI / 4).translate(0, 2.95, 0), c: a },
        { g: box(4.42, 0.36, 4.42, 0, 2.2, 0), c: a },
        { g: box(2.6, 0.9, 0.8, 0, 0.45, 0.6), c: 0x2a3138 },
      );
      const o = new T.Mesh(merge(P), M.plain);
      o.position.set(w.x, y, w.z);
      o.rotation.y = w.h + 0.3;
      o.castShadow = o.receiveShadow = true;
      band(o, w.z - 3, w.z + 3);
    });
    const vm = CART;
    zonas.forEach((z, i) => {
      for (const e of [-1, 1])
        for (let k = 0; k < 2; k++) {
          const s = z - 15 + k * 7 + (e > 0 ? 14 : 0),
            w = place(s, e * 6.5);
          if (at(hole, s) > 0 || s < 3 || s > EST.N - 4) continue;
          const o = new T.Mesh(new T.PlaneGeometry(6.4, 0.9), vm[(i + k + (e > 0 ? 2 : 0)) % 4]);
          if (TH.riel && riel[floor(s)] & (e > 0 ? 1 : 2)) continue;
          o.position.set(w.x, Y(w.x, w.z) + 0.55, w.z);
          o.rotation.y = w.h + (e > 0 ? PI / 2 : -PI / 2) - e * 0.12;
          o.castShadow = o.receiveShadow = true;
          band(o, w.z - 8, w.z + 8, 230);
          for (let q = -2; q <= 2; q++) {
            const v = place(s + q * 1.3, e * 6.55);
            obstacles.push({ x: v.x, z: v.z, s: s + q * 1.3, y: o.position.y, alto: 0.8, rr: 0.5, k: 'paca', o });
          }
        }
    });
  }
  {
    // flechas y pacas en las curvas
    const bale = [],
      fl = [],
      palos = [],
      at0 = tex(256, 256, (g) => {
        g.fillStyle = '#fff3da';
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#c9330f';
        g.beginPath();
        g.moveTo(52, 34);
        g.lineTo(120, 34);
        g.lineTo(206, 128);
        g.lineTo(120, 222);
        g.lineTo(52, 222);
        g.lineTo(138, 128);
        g.fill();
      }),
      fm = new T.MeshStandardMaterial({ map: at0, roughness: 0.7, side: T.DoubleSide });
    for (const k of EST.curves) {
      const e = k.a > 0 ? 1 : -1,
        rad = k.l / ((abs(k.a) * PI) / 180);
      for (let u = 0.15; u < 1; u += (rad < 30 ? 4.6 : 7) / k.l) {
        const s = k.s + u * k.l,
          w = place(s, e * (ST.mx ? 8.8 : 6.9)),
          y = Y(w.x, w.z);
        if (abs(near(w.x, w.z).d) < 6.2 || (ST.mx && ((u * k.l) | 0) % 2)) continue;
        if (!th.riel && rad < 30) {
          used.push({ x: w.x, z: w.z, r: 1.2 });
          bale.push({ x: w.x, y: y + 0.33, z: w.z, ry: w.h + PI / 2 + (r() - 0.5) * 0.2 });
          obstacles.push({ x: w.x, z: w.z, s, y: y + 0.33, alto: 0.55, rr: 0.62, k: 'paca', n: bale.length - 1 });
        }
        if (th.liso ? rad < 40 : rad < 24 && u > 0.4 && u < 0.62) {
          const g = new T.PlaneGeometry(1.15, 1.15),
            v = place(s - 20, 0),
            q = place(s, e * 8),
            yy = Y(q.x, q.z);
          if (e > 0) {
            const U = g.attributes.uv;
            for (let i = 0; i < 4; i++) U.setX(i, 1 - U.getX(i));
          }
          O.position.set(q.x, yy + 1.5, q.z);
          O.scale.set(1, 1, 1);
          O.lookAt(v.x, yy + 1.5, v.z);
          O.updateMatrix();
          fl.push(g.applyMatrix4(O.matrix));
          palos.push({ x: q.x, y: yy, z: q.z });
        }
      }
    }
    for (let i = 0; i < fl.length; i += 4) {
      const o = new T.Mesh(pegar(fl.slice(i, i + 4)), fm);
      o.castShadow = true;
      band(o, 0, 0);
    }
    inst(merge([{ g: cyl([0, -0.6, 0], [0, 1.2, 0], 0.05, 0.05, 5), c: 0x6b4326 }]), M.world, palos);
    {
      const g = merge([
        { g: jig(new T.BoxGeometry(1.7, 0.75, 0.85, 3, 1, 2), 0.09), c: 0xd2a544 },
        { g: box(0.05, 0.77, 0.87, 0.42), c: 0x8a6426 },
        { g: box(0.05, 0.77, 0.87, -0.42), c: 0x8a6426 },
      ]);
      EST.pacas = new T.InstancedMesh(g, M.world, max(1, bale.length));
      EST.pacas.count = bale.length;
      bale.forEach((o, i) => {
        O.position.set(o.x, o.y, o.z);
        O.rotation.set(0, o.ry, 0);
        O.scale.set(1, 1, 1);
        O.updateMatrix();
        EST.pacas.setMatrixAt(i, O.matrix);
        EST.pacas.setColorAt(i, cc.setRGB(1, 1, 1));
      });
      if (!bale.length) EST.pacas.setColorAt(0, cc.setRGB(1, 1, 1));
      EST.pacas.base = bale;
      EST.pacas.castShadow = EST.pacas.receiveShadow = true;
      EST.pacas.frustumCulled = false;
      EST.W.add(EST.pacas);
    }
  }
  {
    // árboles, matas, piedras, yerba
    const arboles = ST.arboles || th.trees,
      list = {},
      push = (k, v, o) => {
        const q = k + v;
        (list[q] = list[q] || { k, v, l: [] }).l.push(o);
      },
      n0 = ((coarse ? 1100 : 2100) * th.dens * EST.N) / 1700,
      open = ST.tema === 'arena';
    for (let i = 0; i < n0; i++) {
      const near1 = r() < 0.66,
        s0 = r() * EST.N,
        e0 = r() < 0.5 ? -1 : 1,
        w = place(s0, e0 * (near1 ? 7.3 + r() ** 1.4 * 8 : 12 + r() ** 1.2 * 135)),
        n = near(w.x, w.z),
        a = abs(n.d);
      if (a < (ST.mx ? 12.5 : 7.3) || (at(hole, n.s) > 0 && a < 34) || (ST.mx && a < 20 && r() > 0.16)) continue;
      if (
        a > 26 &&
        (ST.real != null || ST.mx) &&
        !open &&
        r() > 0.12 + 0.88 * ss(0.5, 0.57, vn(w.x * 0.0105 + 31, w.z * 0.0105 + 7))
      )
        continue;
      if (a < 24 && r() > 0.06 + 0.94 * bosque(n.s, n.d > 0 ? 1 : -1) * (open ? 0.35 : 1)) continue;
      if (vn(w.x * 0.035, w.z * 0.035) < (open ? 0.2 : 0.3) && a > 12 && (open || a < 26)) continue;
      const big = zonas.some((z) => abs(z - n.s) < 27);
      if (big && a < 14.5) continue;
      if (!libre(w.x, w.z, 1.5)) continue;
      used.push({ x: w.x, z: w.z, r: near1 ? 1 : 0.6 });
      const k = arboles[floor(r() * arboles.length)],
        y = terr(w.x, w.z, n),
        t = 0.82 + r() * 0.34;
      push(k, floor(r() * VAR), {
        x: w.x,
        y: y - 0.1,
        z: w.z,
        ry: r() * 6.3,
        k: 0.72 + r() * 0.5,
        rz: (r() - 0.5) * 0.07,
        c: th.night ? cc.setRGB(t * 0.75, t * 0.92, t).clone() : new T.Color(t, t, t * 0.92),
      });
      if (a < 34)
        obstacles.push({
          x: w.x,
          z: w.z,
          s: n.s,
          y,
          rr: k === 'cactus' ? 0.3 : k === 'dry' ? 0.22 : k === 'bambu' ? 0.8 : 0.33,
          k: 'arbol',
        });
    }
    for (const q in list) {
      const [a, h] = treeGeo[list[q].k][list[q].v];
      inst(a, M.tree, list[q].l, true, false, 320);
      if (h) inst(h, list[q].k === 'pine' ? M.pino : M.hoja, list[q].l, true, false, 320);
    }
    const rk = [[], [], []],
      bu = [[], []];
    const mato = (th.mato ?? 1) * clamp(EST.N / 3334, 0.45, 1.8); // en los tramos largos, más; en los cortos no se amontona
    for (let i = 0; i < 760 * mato; i++) {
      const w = place(r() * EST.N, (r() < 0.5 ? -1 : 1) * (6.1 + r() * r() * 38)),
        n = near(w.x, w.z),
        a = abs(n.d);
      if (a < (ST.mx ? 9.5 : 5.8) || !libre(w.x, w.z, 0.7) || at(hole, n.s) > 0) continue;
      const y = terr(w.x, w.z, n);
      if (i % 3 === 0) {
        const k = 0.14 + r() ** 3 * 1.25;
        rk[((i % 9) / 3) | 0].push({
          x: w.x,
          y: y + k * 0.2,
          z: w.z,
          k,
          ry: r() * 6,
          rx: r() * 0.5,
          c: mix(open ? 0xb59a72 : 0x8b8a86, th.road[1], r() * 0.4),
        });
        if (k > 0.45 && a < 30)
          obstacles.push({ x: w.x, z: w.z, s: n.s, y, alto: k * 0.75, rr: k * 0.85, k: 'piedra' });
      } else
        bu[i % 2].push({ x: w.x, y, z: w.z, k: 0.45 + r() * 0.75, ry: r() * 6, c: mix(th.g[2], th.tuft, r() * 0.8) });
    }
    rk.forEach((l, i) => inst(rockG[i], M.world, l, true, true, 150));
    bu.forEach((l, i) => inst(bushG[i], M.hoja, l, false, true, 140));
    const tf = [],
      fl = [];
    for (let i = 0; i < (coarse ? 5000 : 14000) * (open ? 0.25 : 1) * mato; i++) {
      const s = r() * EST.N,
        d = (r() < 0.5 ? -1 : 1) * (4.9 + r() ** 1.5 * 13);
      if (at(hole, s) > 0) continue;
      const w = place(s, d);
      if (vn(w.x * 0.22, w.z * 0.22) < 0.36) continue;
      const nn = near(w.x, w.z);
      if (abs(nn.d) < (ST.mx ? 6.6 : 4.75)) continue;
      const y = terr(w.x, w.z, nn) - 0.04,
        q = { x: w.x, y, z: w.z, ry: r() * 6, k: 0.7 + r() * 0.95 };
      if (i % 23 === 0 && !th.night && !open) fl.push({ ...q, c: [0xffffff, 0xffd43a, 0xf06a9a][floor(r() * 3)] });
      else tf.push({ ...q, c: mix(th.g[0], th.tuft, 0.3 + r() * 0.7) });
    }
    inst(tuftG, M.yerba, tf, false, true, 85, 40);
    inst(flowG, M.grass, fl, false, true, 60, 40);
    // troncos apilados
    const lg = [];
    if (!open && th.mato == null)
      for (let i = 0; i < 9; i++) {
        const w = place(120 + r() * (EST.N - 240), (i % 2 ? 1 : -1) * 12.5),
          n = near(w.x, w.z);
        if (abs(n.d) < 11 || !libre(w.x, w.z, 2.4) || at(hole, n.s - 8) + at(hole, n.s + 8) > 0) continue;
        const y = terr(w.x, w.z, n);
        [
          [0, 0],
          [0.62, 0],
          [-0.62, 0],
          [0.31, 0.52],
          [-0.31, 0.52],
          [0, 1.04],
        ].forEach(([q, v]) => lg.push({ x: w.x - cos(w.h) * q, y: y + 0.3 + v, z: w.z + sin(w.h) * q, ry: w.h }));
        for (const q of [-1.3, 0, 1.3])
          obstacles.push({
            x: w.x + sin(w.h) * q,
            z: w.z + cos(w.h) * q,
            s: n.s + q,
            y,
            alto: 1.5,
            rr: 0.95,
            k: 'tronco',
          });
      }
    inst(
      merge([
        { g: cyl([0, 0, -1.9], [0, 0, 1.9], 0.3, 0.28, 9), c: 0x6b452b },
        { g: cyl([0, 0, -1.93], [0, 0, 1.93], 0.23, 0.22, 9), c: 0xd9ad72 },
      ]),
      M.world,
      lg,
      true,
      true,
    );
  }
  {
    // arcos de salida y meta: torres de andamio
    const arco = (s, txt, bg, fg) => {
      // el arco abarca el ancho real del camino en ese punto
      const an = hypot(place(s, 5.9).x - place(s, 0).x, place(s, 5.9).z - place(s, 0).z),
        ta = min(10.4, an * 1.76);
      for (const e of [-5.9, 5.9]) {
        const v = place(s, e);
        obstacles.push({ x: v.x, z: v.z, s, y: surf(s, e), rr: 0.75, k: 'torre' });
      }
      const w = place(s, 0),
        y = surf(s, 0),
        P = [],
        m = 0xcfd4d6;
      for (const e of [-1, 1]) {
        const x = e * an;
        for (const a of [-0.35, 0.35])
          for (const b of [-0.35, 0.35]) P.push({ g: cyl([x + a, -1, b], [x + a, 6.6, b], 0.05, 0.05, 6), c: m });
        for (let k = 0; k < 8; k++) {
          const a = k * 0.85 - 0.4,
            q = k % 2 ? 1 : -1;
          for (const b of [-0.35, 0.35])
            P.push({ g: cyl([x - 0.35 * q, a, b], [x + 0.35 * q, a + 0.85, b], 0.028, 0.028, 4), c: m });
          P.push({ g: cyl([x + 0.35 * q, a, -0.35], [x + 0.35 * q, a + 0.85, 0.35], 0.028, 0.028, 4), c: m });
        }
        P.push({ g: box(1.7, 0.5, 1.7, x, 0.1, 0), c: 0x2a3138 });
      }
      for (const a of [5, 6.6])
        for (const b of [-0.35, 0.35]) P.push({ g: cyl([-an, a, b], [an, a, b], 0.05, 0.05, 6), c: m });
      const o = new T.Mesh(merge(P), std({ roughness: 0.45, metalness: 0.55, envMapIntensity: 0.8, envMap: EST.env }));
      o.castShadow = o.receiveShadow = true;
      const g = new T.Group();
      g.add(o);
      const mt = new T.MeshStandardMaterial({ map: letrero(ta, 1.7, txt, bg, fg, 192), roughness: 0.75 });
      const b = new T.Mesh(new T.BoxGeometry(ta, 1.7, 0.78), [M0(bg), mt]);
      b.geometry.clearGroups();
      b.geometry.addGroup(0, 24, 0);
      b.geometry.addGroup(24, 12, 1);
      b.position.y = 5.8;
      b.castShadow = true;
      g.add(b);
      g.position.set(w.x, y, w.z);
      g.rotation.y = w.h;
      band(g, w.z - 4, w.z + 4);
    };
    const M0 = (c) => new T.MeshStandardMaterial({ color: col(c), roughness: 0.8 });
    arco(START + 8, (ST.hoy ? 'Tramo de hoy' : ST.name).toUpperCase(), '#0b211d', '#fff3da');
    arco(EST.FIN, 'META', '#ff7d1f', '#0b211d');
    for (const s of [START + 6.5, EST.FIN - 1.5]) {
      const p = [],
        c = [],
        ix = [];
      let k = 0;
      for (let q = 0; q < 2; q++)
        for (let i = -6; i < 6; i++) {
          const v = (q + i + 6) % 2 ? 0.82 : 0.02;
          for (const [a, b] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ]) {
            const d = (i + a) * 0.63,
              w = place(s + (q + b) * 0.8, d);
            p.push(w.x, surf(s + (q + b) * 0.8, d) + 0.06, w.z);
            c.push(v, v, v);
          }
          ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
          k += 4;
        }
      band(malla(p, c, null, ix, M.plain), place(s, 0).z - 3, place(s, 0).z + 3);
    }
  }
  if (rios.length) {
    const m = new T.MeshStandardMaterial({
      color: col(ST.tema === 'arena' ? 0x2f9c9a : th.night ? 0x1c3450 : ST.tema === 'lodo' ? 0x3f5a42 : 0x2f625f),
      roughness: 0.12,
      metalness: 0.1,
      envMap: EST.env,
      envMapIntensity: 0.55,
      flatShading: true,
      transparent: true,
      opacity: 0.68,
      side: T.DoubleSide,
    });
    // el agua no se dibuja dentro de la cabina
    m.onBeforeCompile = (s) => {
      s.uniforms.ci = AGI;
      s.vertexShader =
        'uniform mat4 ci;varying vec3 vL;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvL=(ci*modelMatrix*vec4(position,1.)).xyz;',
        );
      s.fragmentShader =
        'varying vec3 vL;\n' +
        s.fragmentShader.replace(
          'void main() {',
          'void main(){if(abs(vL.x)<.86&&abs(vL.z)<2.02&&vL.y>-.6&&vL.y<1.)discard;',
        );
    };
    m.customProgramCacheKey = () => 'agua';
    agua(m);
  }
  if (ST.real != null && !th.calle) campo(r, used, libre);
  rayas();
  senales();
  orillas(r);
  {
    const pt = tex(
      128,
      256,
      (g, w, h) => {
        g.fillStyle = '#0b211d';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ff7d1f';
        for (let i = -1; i < 4; i++) {
          const y = i * 64 + 10;
          g.beginPath();
          g.moveTo(10, y + 44);
          g.lineTo(64, y);
          g.lineTo(118, y + 44);
          g.lineTo(118, y + 64);
          g.lineTo(64, y + 20);
          g.lineTo(10, y + 64);
          g.fill();
        }
      },
      true,
    );
    pads.tex = pt;
    const pm = new T.MeshStandardMaterial({
      map: pt,
      emissiveMap: pt,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      roughness: 0.7,
      side: T.DoubleSide,
    });
    for (const o of pads) {
      const p = [],
        u = [],
        ix = [];
      for (let i = 0; i <= 5; i++)
        for (let j = 0; j < 2; j++) {
          const d = o.d + (j ? 1.5 : -1.5),
            q = place(o.s + i, d);
          p.push(q.x, surf(o.s + i, d) + 0.07, q.z);
          u.push(j, i / 5);
          if (i && j) {
            const k = i * 2 + 1;
            ix.push(k - 3, k - 2, k - 1, k - 1, k - 2, k);
          }
        }
      band(malla(p, null, u, ix, pm), place(o.s, 0).z - 4, place(o.s, 0).z + 8);
    }
  }
  EST.obIdx = [];
  for (const o of obstacles) {
    const b = max(0, floor(o.s / 8));
    (EST.obIdx[b] = EST.obIdx[b] || []).push(o);
  }
}
let pm = new T.PMREMGenerator(R);
let lienzo = null;
export function reflejos() {
  const s = new T.Scene(),
    g = new T.SphereGeometry(20, 24, 16),
    P = g.attributes.position,
    c = [],
    a = TH.sky.map(col),
    b = col(TH.g[2]).multiplyScalar(0.5);
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i) / 20;
    y < 0
      ? cc.copy(a[2]).lerp(b, ss(0, -0.15, y))
      : cc
          .copy(a[2])
          .lerp(a[1], ss(0, 0.3, y))
          .lerp(a[0], ss(0.25, 1, y));
    c.push(cc.r, cc.g, cc.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const l = new T.Mesh(
    new T.SphereGeometry(2.6, 12, 8),
    new T.MeshBasicMaterial({ color: new T.Color(9, 8, 6.5).multiplyScalar(TH.night ? 0.25 : 1) }),
  );
  l.position
    .set(...TH.sun)
    .normalize()
    .multiplyScalar(17);
  s.add(l);
  // hay que soltar el lienzo entero: soltar solo su textura dejaba un lienzo perdido por tramo
  if (lienzo) lienzo.dispose();
  lienzo = pm.fromScene(s, 0.03);
  const antes = EST.env;
  EST.env = lienzo.texture;
  if (antes)
    S.traverse((o) => {
      if (o.material) for (const m of [].concat(o.material)) if (m.envMap === antes) m.envMap = EST.env;
    });
  s.children.slice().forEach(soltar);
}
