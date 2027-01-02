import { FORMAS } from '../datos/formas.js';
import { PI, abs, clamp, cos, lerp, max, min, sin, sqrt, ss } from '../nucleo/mate.js';
import { ARR, COL, DER, FRE, IZQ, LISO, Malla, curva } from './malla.js';

/* ═════════ CARROCERÍA ═════════
   Un anillo rodea el carro en planta: frente, esquina, costado, esquina y cola. Cada punto del anillo sube del borde de
   abajo al hombro siguiendo el perfil de su cara, y de ahí la chapa cruza hasta el centro. La cabina es otro anillo,
   entre la base de los vidrios y el techo. Así capó, guardabarros, parachoques y techo son una superficie continua. */
export const ZR = [1.27, -1.23]; // centro de las ruedas
const YR = 0.33;
const pot = (v, e) => Math.sign(v) * abs(v) ** e;

/* anillo en planta (x ≥ 0), del centro del frente al centro de la cola */
const anillo = (E, w, [nf, nc, ns], cortes) => {
  const L = [],
    pon = (x, z, s, a) => L.push({ x, z, s, a }),
    zf = E.zF - E.bf - E.rf,
    zr = E.zR + E.br + E.rr,
    wf = w(zf),
    wr = w(zr);
  for (let i = 0; i < nf; i++) pon(E.x0 * (i / nf), E.zF - E.bf * ((E.x0 * i) / nf / wf) ** 2, 0, i / nf);
  for (let i = 0; i < nc; i++) {
    const f = ((i / nc) * PI) / 2,
      x = E.x0 + (wf - E.x0) * pot(sin(f), 2 / E.mf);
    pon(x, E.zF - E.bf * (x / wf) ** 2 - E.rf * (1 - pot(cos(f), 2 / E.mf)), 1, i / nc);
  }
  let Z = [];
  if (cortes) {
    Z = [zf, ...cortes.filter((z) => z < zf - 0.012 && z > zr + 0.012), zr].sort((a, b) => b - a);
    const M = [Z[0]];
    for (let i = 1; i < Z.length; i++) {
      const h = M[M.length - 1] - Z[i];
      if (h < 0.004) continue;
      const k = Math.ceil(h / ns);
      for (let j = 1; j <= k; j++) M.push(M[M.length - 1] - (j === 1 ? h / k : h / k));
    }
    Z = M;
  } else for (let i = 0; i <= ns; i++) Z.push(lerp(zf, zr, i / ns));
  Z.forEach((z, i) => pon(w(z), z, 2, i / (Z.length - 1)));
  for (let i = nc - 1; i >= 0; i--) {
    const f = ((i / nc) * PI) / 2,
      x = E.x1 + (wr - E.x1) * pot(sin(f), 2 / E.mr);
    pon(x, E.zR + E.br * (x / wr) ** 2 + E.rr * (1 - pot(cos(f), 2 / E.mr)), 3, 1 - i / nc);
  }
  for (let i = nf - 1; i >= 0; i--) pon(E.x1 * (i / nf), E.zR + E.br * ((E.x1 * i) / nf / wr) ** 2, 4, 1 - i / nf);
  // normal hacia afuera
  L.forEach((p, i) => {
    const a = L[max(0, i - 1)],
      b = L[min(L.length - 1, i + 1)];
    let nx = a.z - b.z,
      nz = b.x - a.x;
    if (i === 0) ((nx = 0), (nz = 1));
    else if (i === L.length - 1) ((nx = 0), (nz = -1));
    const l = sqrt(nx * nx + nz * nz) || 1;
    p.nx = nx / l;
    p.nz = nz / l;
  });
  return L;
};
/* todo lo que hay que saber de una silueta: superficies como funciones, para colocar encima luces, tomas y calcomanías */
export const silueta = (mod) => {
  const E = FORMAS[mod] || FORMAS[0],
    w = curva(E.w),
    ys = curva(E.ys),
    yc = curva(E.yc),
    yb = curva(E.yb),
    fr = curva(E.frente),
    co = curva(E.cola),
    yr = curva(E.cab.yr),
    zf = E.zF - E.bf - E.rf,
    zr = E.zR + E.br + E.rr,
    C = E.cab,
    A = E.ala;
  const med = (z) => w(clamp(z, zr, zf)) - E.rT;
  /* nervios del capó: dos lomos que se abren hacia el parabrisas, con el centro apenas hundido */
  const nervio = (x, z) => {
    const q = ss(0.98, 1.12, z) * (1 - ss(zf - 0.2, zf - 0.02, z));
    if (!q) return 0;
    const u = abs(x) - lerp(0.33, 0.5, ss(1.9, 1, z));
    return q * (0.02 * Math.exp(-((u / 0.055) ** 2)) - 0.009 * (1 - ss(0.1, 0.34, abs(x))));
  };
  const h = (x, z) => ys(z) + (yc(z) - ys(z)) * (1 - min(1, abs(x) / med(z)) ** 2.3) + nervio(x, z);
  /* guardabarros: 1 en el borde del arco, 0 lejos */
  const flor = (z, y) => {
    let f = 0;
    for (const zw of ZR) {
      const dz = abs(z - zw),
        dy = y - YR,
        c = A.caja || 0;
      if (dz > 1) continue;
      const r = lerp(sqrt(dz * dz + dy * dy), (dz ** 5 + abs(dy) ** 5) ** 0.2, c),
        a = A.R + 0.075 * c;
      f = max(f, 1 - ss(a, a + A.fa, r));
    }
    return f;
  };
  const lado = (y) => E.bar * ((y - 0.56) / 0.36) ** 2 + (y > E.lin[0] ? E.lin[1] : 0) + 0.05 * ss(0.33, 0.2, y);
  const base = (z) => {
    let y = yb(z);
    for (const zw of ZR) {
      const d = abs(z - zw);
      if (d <= A.R) y = max(y, YR + sqrt(max(0, A.R * A.R - d * d)));
    }
    return y;
  };
  const entra = (p, y) => {
    const q = p.nx * p.nx,
      f = p.nz > 0 ? fr(y) : co(y);
    /* la puerta se hunde bajo la línea de cintura y vuelve a salir en el zócalo */
    const cen = ss(ZR[0] - A.R - 0.02, ZR[0] - A.R - 0.24, p.z) * ss(ZR[1] + A.R + 0.02, ZR[1] + A.R + 0.24, p.z),
      onda = 0.034 * cen * ss(E.lin[0] - 0.015, E.lin[0] - 0.05, y) * ss(0.33, 0.5, y);
    return q * (lado(y) + onda) + (1 - q) * f - A.fl * flor(p.z, y) * q ** 2;
  };
  /* z de la cara del frente (o de la cola) en x, y */
  const cara = (x, y, atras) => {
    x = abs(x);
    const [z0, b, x0, r, m, W, f] = atras
        ? [E.zR, -E.br, E.x1, -E.rr, E.mr, w(zr), co]
        : [E.zF, E.bf, E.x0, E.rf, E.mf, w(zf), fr],
      i = f(y);
    let z = z0 - b * (x / W) ** 2;
    const X = x + i * 0.35;
    if (X > x0) {
      const s = min(1, (X - x0) / (W - x0)) ** m;
      z -= r * (1 - max(0, 1 - s) ** (1 / m));
    }
    return z + (atras ? i : -i);
  };
  /* cabina: anillo de abajo y anillo del techo */
  const an = (o) => ({ mf: 2.4, mr: 2.4, ...o }),
    bas = an({ zF: C.zA, bf: C.bA, x0: C.xA - 0.1, rf: 0.07, zR: C.zD, br: C.bD, x1: C.xD - 0.12, rr: 0.09 }),
    tec = an({ zF: C.zB, bf: C.bB, x0: C.xB - 0.09, rf: 0.06, zR: C.zC, br: C.bC, x1: C.xC - 0.1, rr: 0.075 }),
    wb = curva([
      [C.zD, C.xD],
      [lerp(C.zD, C.zA, 0.5), max(C.xA, C.xD) + 0.004],
      [C.zA, C.xA],
    ]),
    wt = curva([
      [C.zC, C.xC],
      [lerp(C.zC, C.zB, 0.55), max(C.xB, C.xC) + 0.006],
      [C.zB, C.xB],
    ]);
  return { E, w, ys, yc, yb, h, med, base, entra, cara, zf, zr, C, bas, tec, wb, wt, yr, flor, YR };
};
/* punto de la pared de la cabina entre dos puntos del anillo */
const pared = (S, a, b, v) => {
  const y0 = S.h(a.x, a.z) - 0.028,
    rf = S.C.rf,
    y1 = S.yr(b.z) - rf * 0.9,
    c = 0.022 * 4 * v * (1 - v),
    nx = lerp(a.nx, b.nx, v),
    nz = lerp(a.nz, b.nz, v);
  return [lerp(a.x, b.x, v) + nx * c, lerp(y0, y1, v), lerp(a.z, b.z, v) + nz * c];
};
/* ventanas: puntos del costado (t: 0 adelante, 1 atrás) y del parabrisas o la luneta (u: -1 a 1), a la altura v */
export const lunas = (S) => {
  const pt = (E, w, z) => ({ x: w(z), z, nx: 1, nz: 0 }),
    zz = (E) => [E.zF - E.bf - E.rf, E.zR + E.br + E.rr],
    [b0, b1] = zz(S.bas),
    [t0, t1] = zz(S.tec);
  return {
    lado: (t, v) => {
      const p = pared(S, pt(S.bas, S.wb, lerp(b0, b1, t)), pt(S.tec, S.wt, lerp(t0, t1, t)), v);
      return [p[2], p[1]];
    },
    cara: (u, v, atras) => {
      const f = (E, w, z0) => {
          const x = abs(u) * w(z0);
          return { x, z: atras ? E.zR + E.br * u * u : E.zF - E.bf * u * u, nx: 0, nz: atras ? -1 : 1 };
        },
        p = pared(S, f(S.bas, S.wb, atras ? b1 : b0), f(S.tec, S.wt, atras ? t1 : t0), v);
      return [p[0] * Math.sign(u), p[1], p[2]];
    },
  };
};
/* la esquina: dónde deja de pintarse desde el costado y empieza el frente (o la cola), a la altura y */
export const NX = 0.72;
export const esquina = (S, atras) => {
  const L = anillo(S.E, S.w, [4, 24, 4]),
    l = L.filter((p) => (atras ? p.nz < 0 : p.nz > 0)),
    p = l.reduce((a, b) => (abs(b.nx - NX) < abs(a.nx - NX) ? b : a));
  return (y) => {
    const e = S.entra(p, y);
    return [p.x - p.nx * e, p.z - p.nz * e];
  };
};
export const carroceria = (mod, fino) => {
  const S = silueta(mod),
    { E, C } = S,
    A = E.ala,
    na = fino ? 13 : 7,
    zh1 = 1.0,
    zh0 = S.zf - 0.02,
    cortes = [zh1 + 0.006, zh1, 0.86, C.zD, C.zD - 0.06, zh0];
  for (const zw of ZR) {
    for (let i = 0; i <= na; i++) cortes.push(zw + A.R * cos((i / na) * PI));
    for (const e of [-1, 1])
      for (const d of A.caja ? [0.004, 0.05, 0.08, 0.1, 0.13] : [0.004, 0.07, 0.15, 0.23])
        cortes.push(zw + e * (A.R + d));
  }
  const L = anillo(E, S.w, fino ? [6, 12, 0.09] : [3, 6, 0.18], cortes),
    M = Malla(), // chapa
    PF = Malla(),
    PT = Malla(), // parachoques, que se pueden soltar
    O = Malla(); // lo oscuro: pasarruedas, bajos y hueco del motor
  const nm = fino ? 6 : 3,
    nm2 = fino ? 7 : 4,
    nt = fino ? 4 : 2,
    reg = (p, e) => (p.nx > NX ? (e > 0 ? IZQ : DER) : p.nz > 0 ? FRE : COL);
  // ancho de la cabina a la altura z, para abrir el hueco
  const Bs = anillo(S.bas, S.wb, [6, 6, 8]),
    hueco = (z) => {
      let x = 0;
      for (let i = 1; i < Bs.length; i++) {
        const a = Bs[i - 1],
          b = Bs[i];
        if ((a.z - z) * (b.z - z) <= 0 && a.z !== b.z) x = max(x, lerp(a.x, b.x, (z - a.z) / (b.z - a.z)));
      }
      return x;
    };
  const filas = L.map((p) => {
    // hombro: dónde termina el costado y empieza la chapa de arriba
    let y1 = S.ys(p.z);
    const k = E.rT;
    for (let i = 0; i < 3; i++) {
      const e = S.entra(p, y1 - k * 0.5) + k;
      y1 = S.h(p.x - p.nx * e, p.z - p.nz * e);
    }
    const y0 = min(S.base(p.z), y1 - k - 0.06),
      yP = clamp(p.nz > 0 ? E.yP : E.yQ, y0 + 0.02, y1 - k - 0.02),
      ys = [];
    for (let j = 0; j <= nm; j++) ys.push(lerp(y0, yP, j / nm));
    for (let j = 1; j <= nm2; j++) ys.push(lerp(yP, y1 - k, j / nm2));
    const l = ys.map((y) => [y, S.entra(p, y)]),
      e1 = S.entra(p, y1 - k);
    for (let j = 1; j <= nt; j++) {
      const f = ((j / nt) * PI) / 2;
      l.push([y1 - k + k * sin(f), e1 + k * (1 - cos(f))]);
    }
    const pts = l.map(([y, e]) => [p.x - p.nx * e, y, p.z - p.nz * e]);
    // chapa de arriba
    const u = pts[pts.length - 1],
      X = u[0],
      z = u[2],
      capo = z < zh0 + 1e-4 && z > zh1 + 0.003,
      cab = z <= 0.861 && z > C.zD + 1e-4,
      xm = cab ? min(X, hueco(z) - 0.025) : min(X, E.xh * min(1, X / S.med(z)));
    const y = (x) => (x === X ? u[1] : S.h(x, z)),
      top = [];
    for (let j = 1; j <= 3; j++) {
      const x = lerp(X, xm, j / 3);
      top.push([x, lerp(u[1], y(x), min(1, j / 1.5)), z]);
    }
    for (let j = 0; j <= 4; j++) {
      const x = cab ? xm : xm * (1 - j / 4);
      top.push([x, S.h(x, z) - (capo ? 0.05 : 0), z]);
    }
    return { p, pts, top, capo, cab, y0 };
  });
  for (const e of [1, -1]) {
    const em = (m, q) => m.p(q[0] * e, q[1], q[2]),
      cua = (m, a, b, c, d, r) => {
        const v = [a, b, c, d].map((q) => em(m, q));
        e > 0 ? m.q(v[0], v[1], v[2], v[3], r) : m.q(v[3], v[2], v[1], v[0], r);
      };
    for (let i = 0; i < filas.length - 1; i++) {
      const a = filas[i],
        b = filas[i + 1],
        pm = a.p,
        z = (a.p.z + b.p.z) / 2,
        n = { nx: (a.p.nx + b.p.nx) / 2, nz: (a.p.nz + b.p.nz) / 2 },
        r = reg(n, e),
        dentro = ZR.some((zw) => abs(z - zw) < A.R),
        par = z > ZR[0] + A.R ? PF : z < ZR[1] - A.R ? PT : null;
      for (let j = 0; j < a.pts.length - 1; j++)
        cua(par && j < nm ? par : M, a.pts[j], b.pts[j], b.pts[j + 1], a.pts[j + 1], r);
      const T = [a.pts[a.pts.length - 1], ...a.top],
        U = [b.pts[b.pts.length - 1], ...b.top];
      for (let j = 0; j < T.length - 1; j++) {
        if (a.cab && b.cab && j >= 3) continue;
        const osc = j >= 3 && (a.capo || b.capo);
        cua(osc ? O : M, T[j], U[j], U[j + 1], T[j + 1], osc ? LISO : ARR);
      }
      // borde vuelto hacia adentro, pasarrueda y bajos
      const g = (q, d) => [max(0, q[0] - pm.nx * d), q[1] + (dentro ? 0.004 : 0), q[2] - pm.nz * d];
      cua(O, g(b.pts[0], 0), g(a.pts[0], 0), g(a.pts[0], 0.03), g(b.pts[0], 0.03), LISO);
      if (dentro) cua(O, g(b.pts[0], 0.03), g(a.pts[0], 0.03), g(a.pts[0], 0.34), g(b.pts[0], 0.34), LISO);
    }
    // pared interior de cada pasarrueda y piso
    for (const zw of ZR)
      for (let i = 0; i < na; i++) {
        const f = (k) => (k / na) * PI,
          P = (k) => [0.5, YR + A.R * sin(f(k)), zw + A.R * cos(f(k))];
        cua(
          O,
          P(i),
          [0.5, YR - 0.08, zw + A.R * cos(f(i))],
          [0.5, YR - 0.08, zw + A.R * cos(f(i + 1))],
          P(i + 1),
          LISO,
        );
      }
    const zs = [S.zf, ZR[0] + A.R, ZR[0] - A.R, ZR[1] + A.R, ZR[1] - A.R, S.zr];
    for (let i = 0; i < 5; i++) {
      const x = (z) => (i % 2 ? 0.5 : S.w(z) - 0.08),
        y = i % 2 ? 0.27 : 0.255;
      cua(O, [0, y, zs[i + 1]], [x(zs[i + 1]), y, zs[i + 1]], [x(zs[i]), y, zs[i]], [0, y, zs[i]], LISO);
    }
    // detrás de los parachoques: el alma negra que se ve si se caen
    for (const [at, y0, y1] of [
      [0, 0.3, E.yP + 0.02],
      [1, 0.36, E.yQ + 0.02],
    ])
      for (let i = 0; i < 4; i++) {
        const q = (k, y) => [k * 0.175, y, S.cara(k * 0.175, y, at) + (at ? 0.05 : -0.05)];
        at
          ? cua(O, q(i + 1, y0), q(i, y0), q(i, y1), q(i + 1, y1), LISO)
          : cua(O, q(i, y0), q(i + 1, y0), q(i + 1, y1), q(i, y1), LISO);
      }
  }
  // ── capó: la misma superficie, en su propia pieza
  const K = Malla(),
    nz = fino ? 14 : 8,
    nx = fino ? 12 : 8,
    G = [];
  for (let i = 0; i <= nz; i++) {
    const z = lerp(zh1 + 0.008, zh0 - 0.008, i / nz),
      x = E.xh * min(1, (S.med(z) - 0) / S.med(z)) - 0.006;
    G.push(
      Array.from({ length: nx + 1 }, (_, j) => {
        const q = (j / nx) * 2 - 1;
        return K.p(q * x, S.h(q * x, z) + 0.003, z);
      }),
    );
  }
  for (let i = 0; i < nz; i++)
    for (let j = 0; j < nx; j++) K.q(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], ARR);
  // canto del capó
  for (let i = 0; i < nz; i++)
    for (const [j, s] of [
      [0, 1],
      [nx, -1],
    ]) {
      const z = [i, i + 1].map((k) => lerp(zh1 + 0.008, zh0 - 0.008, k / nz)),
        x = (j ? 1 : -1) * (E.xh - 0.006),
        d = z.map((q) => K.p(x, S.h(x, q) - 0.035, q));
      s > 0 ? K.q(G[i + 1][j], G[i][j], d[0], d[1], ARR) : K.q(G[i][j], G[i + 1][j], d[1], d[0], ARR);
    }
  // ── cabina
  const Nc = fino ? [7, 6, 14] : [3, 4, 6],
    a0 = anillo(S.bas, S.wb, Nc),
    b0 = anillo(S.tec, S.wt, Nc),
    vs = fino ? [0, 0.1, 0.25, 0.42, 0.6, 0.78, 0.9, 1] : [0, 0.12, 0.4, 0.7, 0.9, 1],
    V = Malla(),
    rf = C.rf;
  const col = a0.map((p, i) => {
    const q = b0[i],
      l = vs.map((v) => pared(S, p, q, v)),
      y1 = S.yr(q.z);
    for (let j = 1; j <= 3; j++) {
      const f = ((j / 3) * PI) / 2;
      l.push([q.x - q.nx * rf * (1 - cos(f)), y1 - rf * 0.9 * (1 - sin(f)), q.z - q.nz * rf * (1 - cos(f))]);
    }
    const u = l[l.length - 1];
    for (let j = 1; j <= 4; j++) {
      const x = u[0] * (1 - j / 4);
      l.push([x, u[1] + 0.022 * (1 - (x / (u[0] || 1)) ** 2) * ss(0, 0.25, u[0]), u[2]]);
    }
    return l;
  });
  for (const e of [1, -1]) {
    const em = (m, q) => m.p(q[0] * e, q[1], q[2]),
      cua = (m, a, b, c, d, r) => {
        const v = [a, b, c, d].map((q) => em(m, q));
        e > 0 ? m.q(v[0], v[1], v[2], v[3], r) : m.q(v[3], v[2], v[1], v[0], r);
      };
    for (let i = 0; i < col.length - 1; i++) {
      const n = { nx: (a0[i].nx + a0[i + 1].nx) / 2, nz: (a0[i].nz + a0[i + 1].nz) / 2 },
        r = n.nx > 0.62 ? (e > 0 ? IZQ : DER) : n.nz > 0 ? FRE : COL;
      for (let j = 0; j < col[i].length - 1; j++)
        cua(M, col[i][j], col[i + 1][j], col[i + 1][j + 1], col[i][j + 1], j < vs.length + 1 ? r : ARR);
      for (let j = 0; j < vs.length - 1; j++) {
        const g = (q, p) => [max(0, q[0] - p.nx * 0.008), q[1] - 0.003, q[2] - p.nz * 0.008];
        cua(
          V,
          g(col[i][j], a0[i]),
          g(col[i + 1][j], a0[i + 1]),
          g(col[i + 1][j + 1], a0[i + 1]),
          g(col[i][j + 1], a0[i]),
          LISO,
        );
      }
    }
  }
  return { S, M, PF, PT, O, K, V };
};
/* trozo de la cara del frente o de la cola, un poco por fuera: focos y luces de freno */
export const parche = (S, pts, atras, fuera = 0.008, n = 5) => {
  const M = Malla(),
    [a, b, c, d] = pts, // x, y: esquinas en orden
    G = [];
  for (let i = 0; i <= n; i++) {
    G.push([]);
    for (let j = 0; j <= 2; j++) {
      const u = i / n,
        v = j / 2,
        x = lerp(lerp(a[0], b[0], u), lerp(d[0], c[0], u), v),
        y = lerp(lerp(a[1], b[1], u), lerp(d[1], c[1], u), v);
      G[i].push(M.p(x, y, S.cara(x, y, atras) + (atras ? -fuera : fuera)));
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) M.q(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], LISO);
  return M.geo();
};
