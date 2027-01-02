import { FS, ar, filtro, norm, rz } from './sintesis.js';
import { exp, max, sin } from '../nucleo/mate.js';

/* ═════════ UN MOTOR POR CARRO ═════════
   Lo que distingue un motor de otro no es si suena más agudo: es cuántos cilindros tiene, cada cuánto explota cada uno,
   por dónde sale el escape y qué se oye además de las explosiones. Aquí cada carro dice eso, en el orden de
   datos/vehiculos.js, y de ahí se calcula su sonido a varias vueltas, con gas y sin gas.
   F    momento de cada explosión dentro del ciclo (dos vueltas), de 0 a 1
   A    con qué fuerza llega cada una a la boca del escape
   k    a cuántas vueltas gira de verdad cuando el reloj marca 1: el diésel y el V8 van más bajo
   D    largo del escape, en muestras de ida y vuelta: más largo, más grave
   res  por dónde resuena: [frecuencia, ancho, cuánto]
   dr   cuánto raspa a fondo · luz: hasta qué agudo llega, con gas y sin gas
   adm  rugido de la admisión · tac golpeteo de válvulas · golpe martilleo del diésel
   pops cuánto petardea al soltar, y a qué tono · caja cuánto canta la caja · soplo turbo */
const parejo = (n, o = []) => [...Array(n)].map((_, i) => i / n + (o[i] || 0));
export const MOTOR = [
  // Cordillera: cuatro opuestos con turbo; los caños son de distinto largo y por eso gorgotea
  {
    F: parejo(4, [0, 0.022, 0, 0.022]),
    A: [1, 0.52, 0.94, 0.48],
    k: 0.86,
    v: 1.2,
    D: 196,
    res: [
      [92, 1.3, 1],
      [215, 1.5, 1.7],
      [560, 1.2, 1.3],
      [1500, 1, 0.8],
    ],
    dr: 1.9,
    luz: [5200, 1700],
    adm: 0.25,
    tac: 0.03,
    pops: 0.8,
    tono: 0.85,
    caja: 0.8,
    soplo: 0.8,
  },
  // Jíbaro: dieciséis válvulas sin turbo; seco, rasposo y con la admisión al aire
  {
    F: parejo(4, [0, 0.01, -0.006, 0.008]),
    A: [1, 0.86, 0.95, 0.82],
    k: 1.02,
    D: 124,
    res: [
      [150, 1.2, 0.7],
      [430, 1.4, 1.5],
      [1080, 1.5, 2.2],
      [2600, 1, 1.5],
    ],
    dr: 2.3,
    luz: [7600, 2500],
    adm: 0.75,
    tac: 0.07,
    pops: 0.35,
    tono: 1.15,
    caja: 1,
    soplo: 0,
  },
  // Huracán: cinco en línea con un turbo enorme; el compás de cinco le da ese canto ronco
  {
    F: parejo(5, [0, 0.008, -0.01, 0.012, -0.006]),
    A: [1, 0.66, 0.9, 0.58, 0.8],
    k: 0.9,
    D: 158,
    res: [
      [128, 1.3, 0.9],
      [350, 1.6, 1.9],
      [880, 1.5, 2],
      [2050, 1, 1.3],
    ],
    dr: 2.5,
    luz: [7000, 2000],
    adm: 0.35,
    tac: 0.04,
    pops: 1.3,
    tono: 0.75,
    caja: 1.5,
    soplo: 1.5,
  },
  // Yaque: cuatro en línea con turbo, el sonido de siempre, con muchos petardos
  {
    F: parejo(4, [0, 0.014, -0.008, 0.01]),
    A: [1, 0.74, 0.93, 0.66],
    k: 0.95,
    D: 148,
    res: [
      [118, 1.2, 0.6],
      [310, 1.4, 1.5],
      [760, 1.3, 2.1],
      [1900, 1, 1.7],
    ],
    dr: 2.2,
    luz: [6200, 2100],
    adm: 0.3,
    tac: 0.04,
    pops: 1.5,
    tono: 1,
    caja: 1,
    soplo: 1,
  },
  // Cibao: cuatro cilindros que vive arriba; limpio, metálico y gritón
  {
    F: parejo(4),
    A: [1, 0.93, 0.98, 0.9],
    k: 1.16,
    D: 101,
    res: [
      [175, 1.2, 0.5],
      [540, 1.5, 1.2],
      [1380, 1.8, 2.4],
      [3300, 1.2, 1.9],
    ],
    dr: 1.7,
    luz: [9200, 2800],
    adm: 0.55,
    tac: 0.05,
    pops: 0.25,
    tono: 1.3,
    caja: 1.1,
    soplo: 0,
  },
  // Ciclón: tres cilindros modernos con turbo; palpita, y la caja de dientes rectos canta
  {
    F: parejo(3, [0, 0.006, -0.004]),
    A: [1, 0.84, 0.92],
    k: 1.12,
    D: 139,
    res: [
      [135, 1.4, 1],
      [390, 1.5, 1.8],
      [980, 1.4, 1.8],
      [2350, 1, 1.2],
    ],
    dr: 2,
    luz: [6600, 2000],
    adm: 0.3,
    tac: 0.03,
    pops: 1.7,
    tono: 0.95,
    caja: 2,
    soplo: 1.1,
  },
  // Colibrí: motorcito de los sesenta; pocas vueltas de verdad, zumbón, con las válvulas a la vista
  {
    F: parejo(4, [0, 0.016, 0.016, 0]),
    A: [1, 0.62, 0.66, 0.96],
    k: 1.08,
    D: 92,
    res: [
      [205, 1.6, 1.3],
      [520, 2, 1.9],
      [1250, 1.4, 1.2],
      [2900, 1.2, 0.5],
    ],
    dr: 1.3,
    luz: [4300, 1900],
    adm: 0.5,
    tac: 0.16,
    pops: 0.5,
    tono: 1.45,
    caja: 1.9,
    soplo: 0,
  },
  // Conuco: seis en línea diésel; grave, parejo, con el martilleo y el soplido del turbo
  {
    F: parejo(6, [0, 0.004, -0.003, 0.004, 0, -0.004]),
    A: [1, 0.92, 0.97, 0.9, 0.98, 0.93],
    k: 0.5,
    v: 1.2,
    D: 236,
    res: [
      [78, 1.4, 1.6],
      [180, 1.3, 1.5],
      [420, 1.2, 0.9],
      [1150, 1, 0.5],
    ],
    dr: 1.4,
    luz: [3600, 1900],
    adm: 0.35,
    tac: 0.05,
    golpe: 0.55,
    pops: 0.12,
    tono: 0.55,
    caja: 0.6,
    soplo: 1.6,
  },
  // Malecón: V8 de cigüeñal cruzado; las dos bancadas no se turnan parejo y de ahí sale el borboteo
  {
    F: parejo(8, [0, 0.012, 0.012, 0, 0.012, 0, 0, 0.012]),
    A: [1, 0.46, 0.5, 0.94, 0.48, 0.98, 0.9, 0.44],
    k: 0.66,
    v: 1.2,
    D: 252,
    res: [
      [72, 1.5, 1.9],
      [150, 1.5, 1.9],
      [390, 1.3, 1.4],
      [1050, 1, 0.8],
    ],
    dr: 2.1,
    luz: [4700, 1500],
    adm: 0.55,
    tac: 0.05,
    pops: 0.7,
    tono: 0.55,
    caja: 0.5,
    soplo: 0,
  },
  // Cometa: V6 de noventa grados detrás del asiento; explota por pares y aúlla
  {
    F: [0, 0.125, 0.333, 0.458, 0.667, 0.792],
    A: [1, 0.74, 0.96, 0.7, 0.98, 0.76],
    k: 0.84,
    D: 116,
    res: [
      [142, 1.3, 0.8],
      [440, 1.6, 1.8],
      [1180, 1.8, 2.3],
      [2750, 1.2, 1.5],
    ],
    dr: 2,
    luz: [7800, 2300],
    adm: 0.65,
    tac: 0.05,
    pops: 0.9,
    tono: 1.1,
    caja: 1.5,
    soplo: 0.9,
  },
];

/* vueltas a las que se graba cada motor; en vivo se mezclan las dos más cercanas */
export const RPM = [950, 1700, 2700, 3800, 5000, 6300, 7600];
export const lazoMotor = (t, rpm, gas) => {
  const Q = MOTOR[t],
    cil = Q.F.length,
    ci = (120 / (rpm * Q.k)) * FS, // muestras por ciclo
    n = max(5, Math.round((0.7 * FS) / ci)),
    L = Math.round(n * ci),
    o = new Float32Array(L),
    e = new Float32Array(L),
    sue = 4 / cil, // muchas explosiones más suaves, pocas más marcadas
    t1 = (gas ? 0.0008 : 0.0012) * (Q.k < 0.7 ? 1.5 : 1),
    t2 = (gas ? 0.0036 : 0.005) * (Q.k < 0.7 ? 1.35 : 1),
    dur = Math.round(0.02 * FS),
    P = new Float32Array(dur), // la explosión es siempre la misma: se calcula una vez
    R = new Float32Array(dur);
  for (let j = 0; j < dur; j++) {
    const s = j / FS;
    P[j] = (s / t1) * exp(1 - s / t1) - 0.42 * (s / t2) * exp(1 - s / t2);
    R[j] = exp(-s / 0.0034);
  }
  for (let c = 0; c < n; c++)
    for (let i = 0; i < cil; i++) {
      const am = Q.A[i] * (gas ? 1 + rz() * 0.08 : (ar() < 0.12 ? 0.4 : 0.72) + rz() * 0.18),
        p0 = Math.round((c + Q.F[i]) * ci + rz() * (ci / cil) * (gas ? 0.012 : 0.03)),
        ru = (gas ? 0.42 : 0.18) * am;
      for (let j = 0; j < dur; j++) e[(((p0 + j) % L) + L) % L] += am * P[j] + ru * rz() * R[j];
      // golpe seco del diésel: la mezcla prende de un tirón
      if (Q.golpe)
        for (let j = 0; j < 150; j++)
          e[(((p0 + 10 + j) % L) + L) % L] +=
            Q.golpe * (gas ? 1 : 0.8) * exp(-j / 26) * sin(j * 0.36) * (0.8 + 0.4 * ar());
      if (Q.tac)
        for (const m of [0.3, 0.72]) {
          const i0 = p0 + Math.round((ci / cil) * m);
          for (let j = 0; j < 44; j++)
            e[(((i0 + j) % L) + L) % L] += Q.tac * sue * exp(-j / 9) * sin(j * (0.95 + m * 0.5));
        }
    }
  const D = Q.D,
    ln = new Float32Array(D),
    D2 = max(23, Math.round(D * 0.36)),
    l2 = new Float32Array(D2),
    res = Q.res.map(([f, q]) => filtro('bp', f, q)),
    peso = Q.res.map(([, , a], i) => a * (gas ? 1 : [1, 0.8, 0.5, 0.25][i])),
    hp = filtro('hp', 44),
    pz = filtro('bp', 1250, 0.5),
    pq = filtro('hp', 300),
    ad = filtro('bp', 320 + 90 * cil * Q.k, 1.1),
    lo = filtro('lp', Q.luz[gas ? 0 : 1], 0.6),
    dr = gas ? Q.dr : 0.55 * Q.dr;
  let i1 = 0,
    i2 = 0,
    lp = 0,
    lp3 = 0,
    fa = 0;
  const paso = (cil / ci) * 2 * Math.PI;
  for (let v = 0; v < 2; v++)
    for (let i = 0; i < L; i++) {
      const r = ln[i1];
      lp += 0.48 * (r - lp);
      let x = e[i] * sue ** 0.5 - 0.62 * lp;
      ln[i1] = x;
      i1 = (i1 + 1) % D;
      const r2 = l2[i2];
      lp3 += 0.6 * (r2 - lp3);
      x += -0.34 * lp3;
      l2[i2] = x;
      i2 = (i2 + 1) % D2;
      let y = x * 0.3;
      for (let k = 0; k < 4; k++) y += res[k](x) * peso[k];
      y = Math.tanh(y * dr);
      y = y * 0.62 + pq(y) * 0.42 + pz(y) * (gas ? 0.7 : 0.35);
      // la admisión: aire que entra a golpes, uno por cilindro
      fa = (i + 0.5) * paso;
      if (gas && Q.adm) y += Q.adm * ad(rz()) * (0.35 + 0.65 * max(0, sin(fa))) * 1.6;
      y = lo(hp(y));
      if (v) o[i] = y;
    }
  // el lazo cierra solo: la segunda pasada empieza con la cola de la primera
  return norm(o, 0.2 * (Q.v || 1), 0.98);
};

/* ── qué motores están listos ── se calculan cuando hacen falta: el del jugador completo, los de los rivales con menos
   vueltas grabadas. `LISTOS` guarda las muestras y olvida los que llevan más tiempo sin usarse */
export const PASOS = { completo: [0, 1, 2, 3, 4, 5, 6], rival: [1, 3, 5] };
const LISTOS = new Map();
let pedidos = [];
const claves = (t, todo) =>
  todo ? PASOS.completo.flatMap((i) => [`g${i}_${t}`, `c${i}_${t}`]) : PASOS.rival.map((i) => `g${i}_${t}`);
const hacer = (k) => {
  const [a, t] = k.split('_');
  LISTOS.set(k, lazoMotor(+t, RPM[+a.slice(1)], a[0] === 'g'));
};
export const muestraMotor = (k) => LISTOS.get(k);
export const tieneMotor = (t, todo) => claves(t, todo).every((k) => LISTOS.has(k));
let corre = false;
const cocinar = () => {
  const t0 = performance.now();
  while (pedidos.length && performance.now() - t0 < 10) hacer(pedidos.shift());
  corre = !!pedidos.length;
  if (corre) setTimeout(cocinar, 18);
};
/* pide un motor; `ya` lo termina de una vez, `olvida` recibe lo que se borra */
export const pedirMotor = (t, todo, ya, olvida) => {
  const f = claves(t, todo).filter((k) => !LISTOS.has(k));
  if (ya) {
    f.forEach(hacer);
    pedidos = pedidos.filter((k) => !f.includes(k));
    return;
  }
  pedidos = [...f, ...pedidos.filter((k) => !f.includes(k))];
  // el orden del mapa es el de uso: los de este motor pasan al final y se quitan los más viejos
  for (const k of claves(t, todo))
    if (LISTOS.has(k)) {
      const v = LISTOS.get(k);
      LISTOS.delete(k);
      LISTOS.set(k, v);
    }
  while (LISTOS.size > 62) {
    const k = LISTOS.keys().next().value;
    LISTOS.delete(k);
    if (olvida) olvida(k);
  }
  if (!corre && pedidos.length) {
    corre = true;
    setTimeout(cocinar, 0);
  }
};
