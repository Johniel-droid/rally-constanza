import { CAJA, RPS, RR } from '../fisica/base.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { PLA, conPalanca } from '../entradas/palanca.js';
import { coarse, sqrt } from '../nucleo/mate.js';
import { dato } from '../pistas/piso.js';

/* consejos de cambio durante la carrera */
export const marchaPara = (v) => {
  const f = (EST.b && EST.b.rel) || 1;
  for (let g = 5; g > 1; g--) if ((v / RR) * CAJA[g + 1] * RPS * f > 3300) return g;
  return 1;
};
const O1 = (g) => g + '.ª';
const tU = () => (conPalanca() ? 'palanca' : coarse ? '+' : 'E');
const tD = () => (conPalanca() ? 'palanca' : coarse ? '−' : 'Q');
export const tE = () => (coarse ? 'el embrague' : 'el embrague (C)');
export const consejo = () => {
  if (EST.b.modo === 'auto' || PLA.on || !sv.coach || EST.state !== 'run') return '';
  const g = EST.b.m.g,
    r = EST.b.rpm;
  if (!EST.b.m.on) return 'Se caló. Pisa ' + tE() + ' y espera a que arranque.';
  if (g === 0 && conPalanca()) return '';
  if (g === 0) return EST.b.modo === 'manual' ? (EST.b.emb > 0.6 ? 'Mete 1.ª con ' + tU() : 'Pisa ' + tE()) : '';
  if (g < 0) return '';
  if (EST.b.modo === 'manual' && EST.b.vel < 3 && g === 1 && EST.b.emb > 0.6)
    return 'Da gas y suelta el embrague poco a poco';
  const n = EST.notes.find((q) => q.a && q.s > EST.b.s - 2);
  if (n) {
    const vc = sqrt(9.81 * dato('lat', n.s) * 0.8 * n.r),
      ds = n.s - EST.b.s,
      gr = marchaPara(vc);
    if (ds < 18 + EST.b.v * 1.5 && EST.b.v > vc * 1.2) return g > gr ? `Frena y baja a ${O1(gr)}` : 'Frena';
  }
  if (r > 6200 && g < 5 && EST.b.gasE > 0.3 && EST.b.slip < 3) return `Sube a ${O1(g + 1)} (${tU()})`;
  if (r < 2300 && g > 1 && EST.b.gasE > 0.3) return `Baja a ${O1(g - 1)} (${tD()})`;
  return '';
};
