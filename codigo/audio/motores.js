import { FS, ar, filtro, norm, rz } from './sintesis.js';
import { exp, max, min, sin } from '../nucleo/mate.js';

/* ═════════ UN MOTOR POR CARRO ═════════
   Lo que distingue un motor de otro no es si suena más agudo: es cuántos cilindros tiene, cada cuánto explota cada uno,
   por dónde sale el escape y qué se oye además de las explosiones. Aquí cada carro dice eso, en el orden de
   datos/vehiculos.js, y de ahí se calcula su sonido a varias vueltas, con gas y sin gas.
   F    momento de cada explosión dentro del ciclo (dos vueltas), de 0 a 1
   A    con qué fuerza llega cada una a la boca del escape
   k    a cuántas vueltas gira de verdad cuando el reloj marca 1
   D    largo del escape, en muestras de ida y vuelta: más largo, más grave
   res  por dónde resuena: [frecuencia, ancho, cuánto]
   dr   cuánto raspa a fondo · luz: hasta qué agudo llega, con gas y sin gas
   adm  rugido de la admisión · tac golpeteo de válvulas · golpe martilleo del diésel
   hp   dónde se cortan los graves · med, agu: cuerpo a 560 Hz y brillo · rui: cuánto soplido lleva cada explosión
   pops cuánto petardea al soltar, y a qué tono · caja cuánto canta la caja · soplo turbo */
const parejo = (n, o = []) => [...Array(n)].map((_, i) => i / n + (o[i] || 0));
export const MOTOR = [
  // Duarte: 1.6 turbo con ayuda eléctrica; seco, lleno a media vuelta, con el zumbido del híbrido encima
  {
    F: parejo(4, [0, 0.01, -0.006, 0.008]),
    A: [1, 0.78, 0.94, 0.72],
    k: 0.98,
    v: 1,
    D: 150,
    res: [
      [120, 1.3, 0.8],
      [330, 1.4, 1.7],
      [820, 1.4, 2],
      [2050, 1, 1.4],
    ],
    dr: 2.1,
    luz: [6400, 2100],
    adm: 0.3,
    tac: 0.04,
    pops: 1.1,
    tono: 1.05,
    caja: 2.4,
    soplo: 1,
    hp: 150,
    med: 1.5,
    agu: 1.3,
    rui: 0.8,
  },
  // Yaque: 1.6 turbo que nunca deja caer la presión: petardea sin parar al soltar
  {
    F: parejo(4, [0, 0.018, -0.01, 0.012]),
    A: [1, 0.66, 0.96, 0.6],
    k: 1.04,
    v: 1,
    D: 126,
    res: [
      [140, 1.2, 0.6],
      [400, 1.5, 1.5],
      [990, 1.5, 2.3],
      [2400, 1, 1.8],
    ],
    dr: 2.6,
    luz: [7600, 2600],
    adm: 0.35,
    tac: 0.04,
    pops: 1.9,
    tono: 1.1,
    caja: 1.5,
    soplo: 1.3,
    hp: 150,
    med: 1.0,
    agu: 1.1,
    rui: 0.95,
  },
  // Jánico: tres cilindros; palpita, ronca y canta la caja
  {
    F: parejo(3, [0, 0.006, -0.004]),
    A: [1, 0.84, 0.92],
    k: 1.12,
    v: 1,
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
    pops: 0.9,
    tono: 0.95,
    caja: 1.8,
    soplo: 1,
    hp: 140,
    med: 1.3,
    agu: 1.1,
    rui: 0.8,
  },
  // Guaraguao: bóxer moderno, caños parejos: grave y limpio, sin gorgoteo
  {
    F: parejo(4, [0, 0.006, 0, 0.006]),
    A: [1, 0.8, 0.97, 0.76],
    k: 0.88,
    v: 1.1,
    D: 176,
    res: [
      [98, 1.4, 1.1],
      [240, 1.6, 2],
      [640, 1.3, 1.5],
      [1650, 1, 1],
    ],
    dr: 2.3,
    luz: [5800, 1900],
    adm: 0.3,
    tac: 0.03,
    pops: 1.2,
    tono: 0.85,
    caja: 1.6,
    soplo: 1.2,
    hp: 95,
    med: 0.6,
    agu: 0.0,
    rui: 0.3,
  },
  // Cigua: bóxer de caños desparejos; de ahí el gorgoteo
  {
    F: parejo(4, [0, 0.022, 0, 0.022]),
    A: [1, 0.52, 0.94, 0.48],
    k: 0.86,
    v: 1.2,
    D: 200,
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
    hp: 95,
    med: 0.8,
    agu: 0.0,
    rui: 0.25,
  },
  // Macao: 1.6 turbo híbrido de escape largo; más ronco que su rival
  {
    F: parejo(4, [0, 0.014, -0.008, 0.01]),
    A: [1, 0.7, 0.9, 0.64],
    k: 0.9,
    v: 1,
    D: 184,
    res: [
      [104, 1.3, 1.1],
      [270, 1.5, 2],
      [660, 1.3, 1.6],
      [1700, 1, 1.1],
    ],
    dr: 2.2,
    luz: [5600, 1900],
    adm: 0.35,
    tac: 0.04,
    pops: 1.4,
    tono: 0.85,
    caja: 2.1,
    soplo: 1.1,
    hp: 135,
    med: 0.9,
    agu: 1.3,
    rui: 0.9,
  },
  // Camú: tres cilindros trabajador: ronco y abierto, con el medio marcado
  {
    F: parejo(3, [0, 0.01, -0.006]),
    A: [1, 0.74, 0.86],
    k: 0.94,
    v: 1.15,
    D: 206,
    res: [
      [110, 1.4, 0.9],
      [360, 1.8, 2.2],
      [760, 1.5, 2.1],
      [1500, 1, 0.9],
    ],
    dr: 1.5,
    luz: [4400, 1600],
    adm: 0.45,
    tac: 0.05,
    pops: 0.45,
    tono: 0.7,
    caja: 0.9,
    soplo: 0.9,
    hp: 190,
    med: 2.2,
    agu: 0.5,
    rui: 0.3,
  },
  // Tireo: bóxer bravo, turbo grande y una bancada mucho más fuerte que la otra
  {
    F: parejo(4, [0, 0.03, 0.004, 0.03]),
    A: [1, 0.4, 0.9, 0.36],
    k: 0.82,
    v: 1.2,
    D: 228,
    res: [
      [80, 1.5, 1.5],
      [185, 1.6, 2.1],
      [500, 1.3, 1.6],
      [1400, 1, 1.1],
    ],
    dr: 2.7,
    luz: [5400, 1600],
    adm: 0.4,
    tac: 0.05,
    pops: 1.6,
    tono: 0.7,
    caja: 1.2,
    soplo: 1.6,
    hp: 85,
    med: 0.3,
    agu: 0,
    rui: 0.45,
  },
  // Bonao: 1.6 que vive arriba; metálico y gritón
  {
    F: parejo(4, [0, 0.004, 0, 0.004]),
    A: [1, 0.9, 0.97, 0.86],
    k: 1.16,
    v: 1,
    D: 104,
    res: [
      [170, 1.2, 0.5],
      [520, 1.5, 1.3],
      [1320, 1.7, 2.4],
      [3100, 1.2, 1.9],
    ],
    dr: 2.2,
    luz: [8800, 2700],
    adm: 0.5,
    tac: 0.04,
    pops: 1.5,
    tono: 1.3,
    caja: 1.4,
    soplo: 1.2,
    hp: 160,
    med: 1.0,
    agu: 0.8,
    rui: 0.95,
  },
  // Moca: 1.6 turbo de clientes; parejo, contenido, con la admisión al frente
  {
    F: parejo(4, [0, 0.008, -0.004, 0.006]),
    A: [1, 0.86, 0.93, 0.82],
    k: 1.0,
    v: 1.05,
    D: 142,
    res: [
      [150, 1.2, 0.8],
      [430, 1.4, 1.5],
      [1080, 1.3, 1.6],
      [2600, 1, 0.9],
    ],
    dr: 1.6,
    luz: [6000, 2200],
    adm: 0.7,
    tac: 0.06,
    pops: 0.4,
    tono: 1.15,
    caja: 1.1,
    soplo: 0.7,
    hp: 150,
    med: 1.5,
    agu: 1.2,
    rui: 0.7,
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
        ru = (gas ? Q.rui : 0.18) * am;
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
    // por debajo de la explosión casi no hay nada: eso es lo que limpia el sonido a muchas vueltas
    fe = ((rpm * Q.k) / 120) * cil,
    hp = filtro('hp', max(44, min(Q.hp, fe * 0.72)), 0.8),
    hp2 = filtro('hp', max(40, min(Q.hp, fe * 0.66)), 0.8),
    md = filtro('bp', 560, 0.8),
    ag = filtro('hp', 2600),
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
      y += Q.med * md(y) + Q.agu * (gas ? 1 : 0.4) * ag(y);
      y = lo(hp2(hp(y)));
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
