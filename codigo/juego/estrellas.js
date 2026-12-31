import { STC, STM } from '../datos/tramos.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';

/* ═════════ ESTRELLAS ═════════
   Cada tramo fijo tiene tres retos, en carro y en moto. Con ellas se abren acabados de pintura,
   que solo cambian cómo se ve el vehículo, nunca cómo corre. El tramo de hoy cambia a diario y no cuenta. */
export const RETOS = [
  'Medalla de oro en contrarreloj',
  'Ganar la carrera, con rivales Normal o Duro',
  'Llegar a la meta sin golpes',
];
export const RETOS_M = [RETOS[0], RETOS[1], 'Llegar a la meta sin caerte'];
/* nombre, estrellas que pide, aspereza, metal, reflejo */
export const ACABADOS = [
  ['Brillante', 0, 0.24, 0.06, 0.7],
  ['Mate', 3, 0.85, 0, 0.35],
  ['Metalizado', 8, 0.3, 0.55, 1.15],
  ['Perlado', 15, 0.14, 0.32, 1.5],
  ['Cromado', 24, 0.05, 0.95, 1.9],
];
const cuenta = (b) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1);
export const estrellasDe = (id) => (sv.es && sv.es[id]) || 0;
export const total = () => [...STC, ...STM].reduce((s, t) => s + (t.hoy ? 0 : cuenta(estrellasDe(t.id))), 0);
export const dibujaEstrellas = (id) => {
  const b = estrellasDe(id);
  return [0, 1, 2].map((i) => (b & (1 << i) ? '★' : '☆')).join('');
};
export const TOPE = [...STC, ...STM].filter((t) => !t.hoy).length * 3;
export const abierto = (i) => total() >= ACABADOS[i][1];
export const acabado = () => (abierto(sv.aca | 0) ? sv.aca | 0 : 0);
/* al llegar a la meta: apunta lo conseguido y devuelve lo nuevo en palabras */
export const premiar = (tt) => {
  const st = EST.STAGES[sv.stage];
  if (st.hoy || !isFinite(tt) || EST.mode === 'amigo') return [];
  const antes = estrellasDe(st.id),
    n0 = total(),
    limpio = EST.VEH ? !EST.b.caidas : EST.b.dn.tot < 0.05,
    si = [EST.mode === 'tt' && tt <= EST.oro, EST.mode === 'race' && EST.order === 1 && sv.level > 0, limpio],
    ya = si.reduce((b, v, i) => b | (v ? 1 << i : 0), antes);
  if (ya === antes) return [];
  sv.es = { ...sv.es, [st.id]: ya };
  const L = EST.VEH ? RETOS_M : RETOS,
    o = L.filter((_, i) => ya & ~antes & (1 << i)).map((x) => ['★ Reto cumplido', x]),
    n1 = total();
  for (const [n, p] of ACABADOS) if (p > n0 && p <= n1) o.push(['Acabado nuevo en el garaje', n]);
  return o;
};
