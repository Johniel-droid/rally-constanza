import { sfx } from '../audio/mezcla.js';
import { NOMB } from '../datos/reglas.js';
import { say } from '../interfaz/avisos.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, abs, clamp, cos, hypot, sin } from '../nucleo/mate.js';

/* ═════════ BOCINA Y CAMBIO DE LUCES ═════════
   Sirve para pedir paso: el rival que llevas pegado adelante se abre hacia el lado contrario, si te oye y le da la gana
   (en Duro, menos). Y al revés: si le estorbas a uno que viene más rápido, te la toca él. */
/* la de cada carro: [cuál, a qué tono] */
const CUAL = [
  ['bocina', 1.04],
  ['bocinaP', 1.1],
  ['bocinaP', 0.94],
  ['bocina', 0.86],
  ['bocina', 0.95],
  ['bocinaA', 1],
  ['bocinaM', 1.06],
  ['bocina', 0.78],
  ['bocinaP', 1.24],
  ['bocina', 1.16],
];
export const bocinaDe = (mod) => CUAL[mod] || CUAL[0];
export const PASO = 26; // metros hasta donde te oyen
let espera = 0;
let pide = 0; // segundos que lleva alguien pegado atrás sin poder pasar
let calla = 0;
const corre = () => (EST.state === 'run' || EST.state === 'count') && !EST.b.muerto;
export const tocar = () => {
  if (!corre() || espera > 0) return;
  espera = 0.4;
  EST.boc = 0.62; // la mano va al centro del volante, las luces destellan y el amigo la oye
  const [k, r] = bocinaDe(sv.mod);
  // desde la cabina, suena cuando la mano llega
  sfx(k, { v: 0.55, r, eco: 0.3, t: EST.camM === 2 ? 0.09 : 0 });
  if (EST.state !== 'run') return;
  for (const q of EST.riv) {
    const ds = q.s - EST.b.s;
    if (q.red || q.muerto || ds < 0.5 || ds > PASO || abs(q.d - EST.b.d) > 4 || q.sordo > 0) continue;
    q.sordo = 7; // aunque insistas, no vuelve a hacer caso hasta un rato después
    if (Math.random() > [0.95, 0.8, 0.55, 0.4][sv.level]) continue;
    q.cede = 2.2;
    // se abre hacia donde ya está; en el centro, hacia el lado donde tú no vas
    q.cedeL = (abs(q.d) > 0.8 ? Math.sign(q.d) : EST.b.d > q.d ? -1 : 1) * 9;
  }
};
/* desde dónde se oye al otro */
const lado = (q) => {
  const dx = q.x - EST.b.x,
    dz = q.z - EST.b.z;
  return clamp(-(dx * cos(EST.b.h) - dz * sin(EST.b.h)) / 8, -0.9, 0.9);
};
export const oir = (q, mod = 0) => {
  const d = hypot(q.x - EST.b.x, q.z - EST.b.z);
  const [k, r] = bocinaDe(mod);
  if (d < 90) sfx(k, { v: 0.5 / (1 + d * 0.07), r, pan: lado(q), eco: 0.4 });
};
export const bocinas = (dt) => {
  espera -= dt;
  calla -= dt;
  EST.boc = Math.max(0, (EST.boc || 0) - dt);
  if (EST.state !== 'run' || EST.b.muerto) return (pide = 0);
  let atras = null;
  EST.riv.forEach((q, i) => {
    if (q.sordo > 0) q.sordo -= dt;
    if (q.red || q.muerto) return;
    const ds = EST.b.s - q.s;
    if (ds > 1 && ds < 11 && abs(q.d - EST.b.d) < 2 && q.v > 6 && (!atras || ds < atras.ds)) atras = { q, i, ds };
  });
  // viene pegado y tú vas bastante más lento de lo que la pista permite
  pide = atras && EST.b.v < atras.q.v + 0.6 ? pide + dt : 0;
  if (pide > 2.2 && calla <= 0) {
    calla = 14;
    pide = 0;
    oir(atras.q, EST.rm[atras.i] && EST.rm[atras.i].mod);
    say(NOMB[atras.i] + ' pide paso', 1.4);
  }
};
$('boc').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  tocar();
});
