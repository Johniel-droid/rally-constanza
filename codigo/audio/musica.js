import { AB, B, G, ac, hora, listo } from './mezcla.js';
import { EST } from '../nucleo/estado.js';
import { floor } from '../nucleo/mate.js';

/* Merengue: güira, tambora, bajo, acordeón y metales. Las capas entran según la intensidad de la carrera. */
export const Mu = { t: 0, n: 0, on: false, int: 0 };
export const Qm = 60 / 152 / 4;
const ACO = [
  [45, [57, 60, 64]],
  [43, [55, 59, 62]],
  [41, [53, 57, 60]],
  [40, [52, 56, 59]],
  [45, [57, 60, 64]],
  [50, [53, 57, 62]],
  [52, [52, 56, 62]],
  [45, [57, 60, 64]],
];
const RIF = [
  [0, 76],
  [3, 76],
  [6, 74],
  [8, 72],
  [11, 74],
  [14, 76],
];
const RIF2 = [
  [0, 81],
  [2, 79],
  [4, 76],
  [8, 77],
  [10, 76],
  [12, 74],
  [14, 71],
];
const MON = [
  [0, 0],
  [2, 1],
  [3, 2],
  [6, 1],
  [8, 0],
  [10, 2],
  [11, 1],
  [14, 2],
];
const nm = (k, m, t, v, b = 60) => {
  const s = ac.createBufferSource();
  s.buffer = AB[k];
  s.playbackRate.value = 2 ** ((m - b) / 12);
  const g = G(v, B.mus);
  s.connect(g);
  s.start(t);
};
const hit = (k, t, v, r = 1) => {
  const s = ac.createBufferSource();
  s.buffer = AB[k];
  s.playbackRate.value = r;
  const g = G(v, B.mus);
  s.connect(g);
  s.start(t);
};
export const paso = (n, t) => {
  const i = n % 16,
    bar = floor(n / 16),
    br = bar % 8,
    sec = floor(bar / 8) % 4,
    I = Mu.int,
    [raiz, ac3] = ACO[br],
    llena = I > 0.25 && !(sec === 3 && br < 4),
    fin = br === 7;
  if (i % 4 === 0) hit('guiL', t, 0.6);
  else if (i % 4 > 1) hit('guiC', t, i % 4 === 2 ? 0.55 : 0.4);
  if (I < 0.12 && i % 8) return;
  if (llena) {
    if (i % 4 === 0) {
      hit('bombo', t, 0.4);
      const g = B.bomba.gain;
      g.setValueAtTime(0.62, t);
      g.linearRampToValueAtTime(1, t + Qm * 2.6);
    }
    for (const q of fin ? [0, 3, 6, 8, 10, 11, 12, 13, 14, 15] : [0, 6, 8, 11, 14])
      if (i === q)
        hit(q === 14 || q === 6 || (fin && q > 11) ? 'tam1' : 'tam2', t, 0.5, fin && q > 11 ? 1 + (15 - q) * 0.06 : 1);
    if (i === 3 || i === 13) hit('palo', t, 0.2);
    if (i % 8 === 4) hit('palma', t, 0.3);
  }
  for (const [q, d] of [
    [0, 0],
    [4, 7],
    [8, 0],
    [11, 7],
    [14, 12],
  ])
    if (i === q && (llena || q === 0)) nm('bajo', raiz + (d === 12 ? 0 : d) - (raiz + d > 52 ? 12 : 0), t, 0.27, 36);
  if (I > 0.15) for (const [q, k] of MON) if (i === q) nm('acor', ac3[k] + 12, t, 0.36 + (q % 8 === 0 ? 0.08 : 0));
  if (I > 0.5 && (sec === 1 || sec === 2 || I > 0.85)) {
    const R3 = sec === 2 ? RIF2 : RIF;
    if (br % 2 === 0 || sec === 2)
      for (const [q, m] of R3)
        if (i === q) {
          const mm = m + [0, -2, -3, -1, 0, 1, -1, 0][br];
          nm('metal', mm, t, 0.42);
          nm('metal', mm - (sec === 2 ? 5 : 4), t, 0.28);
        }
  }
  if (sec === 0 && I > 0.4 && i === 0 && br % 2 === 0) ac3.forEach((m) => nm('metal', m + 12, t, 0.2));
};
const compas = () => {
  if (!listo || !Mu.on || !EST.sound || ac.state !== 'running') return;
  const n = hora();
  if (Mu.t < n - 0.2 || Mu.t > n + 1) Mu.t = n + 0.06;
  while (Mu.t < n + 0.28) {
    paso(Mu.n++, Mu.t);
    Mu.t += Qm;
  }
};
setInterval(compas, 60);
