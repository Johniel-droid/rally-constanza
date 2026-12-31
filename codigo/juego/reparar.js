import { sfx } from '../audio/mezcla.js';
import { placeCam } from '../camara/camara.js';
import { DT, recolocar } from '../fisica/base.js';
import { say } from '../interfaz/avisos.js';
import { limpiaNormas } from '../datos/normas.js';
import { apuntar } from './historial.js';
import { pintarDano } from './golpes.js';
import { parado } from './normas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, abs, coarse, max, rr } from '../nucleo/mate.js';
import { chispas, pt } from '../render/particulas.js';
import { limpiarRotura } from '../vehiculos/rotura.js';
import { reparar } from '../vehiculos/taller.js';

/* ═════════ REPARAR EN CARRERA ═════════
   Si se puede, cómo y cuántas veces lo dicen las reglas: las de la sala contra un amigo, las de Ajustes en lo demás.
   EST.rep es la reparación en marcha: { t, T, modo }. EST.repN, las que ya se usaron en esta carrera. */
const DURA = { parado: 6, marcha: 12 };
const regla = (k) => (EST.reg || limpiaNormas(sv.rep))[k];
export const quedan = () => {
  if (regla('repa') === 'no') return 0;
  const n = +regla('repn');
  return n ? max(0, n - EST.repN) : Infinity;
};
export const conDano = (c) => c.dn.tot > 0.05 || c.dn.motor > 0.03 || abs(c.dn.dir) > 0.015 || !!c.llanta;
/* fuera de carrera todavía se puede seguir, si las reglas lo permiten y queda una reparación */
export const puedeSeguir = () => !!EST.b.muerto && EST.state === 'run' && quedan() > 0 && regla('repf') === 'si';
const puede = () => EST.state === 'run' && (EST.b.muerto ? puedeSeguir() : quedan() > 0 && !parado() && conDano(EST.b));
const multa = (s) => {
  // donde manda el reloj, reparar al instante cuesta tiempo; donde manda quién llega primero, cuesta una de las veces
  if (EST.mode !== 'tt') return '';
  EST.t += s;
  EST.b.pen += s;
  return '  +' + s + ' s';
};
/* deja el carro sano: la mecánica, el marcador y la carrocería */
export const sanar = () => {
  const b = EST.b;
  b.dn = { motor: 0, dir: 0, tot: 0 };
  b.llanta = null;
  EST.zona = [0, 0, 0, 0];
  pintarDano();
  reparar(EST.me);
  limpiarRotura(EST.me);
  EST.me.fat = 0;
  EST.golpeT = 99;
  $('golpeV').style.opacity = 0;
};
const lista = (extra = '') => {
  sanar();
  EST.rep = null;
  EST.repN++;
  apuntar('rep');
  EST.gol.push({ t: EST.t * 10, k: -1, rep: 1 });
  const n = quedan();
  sfx('perfecto', { v: 0.7, r: 1.1 });
  say('Carro reparado' + extra + (n === Infinity ? '' : n ? '. Te quedan ' + n : '. Era la última'), 1.8);
};
export const pedirReparar = () => {
  if (EST.state !== 'run') return;
  if (EST.rep) {
    if (EST.rep.sigue) return; // volviendo de quedar fuera no hay nada que cancelar
    EST.rep = null;
    return say('Reparación cancelada', 1.2);
  }
  if (!puede()) {
    if (EST.b.muerto || parado()) return;
    return say(
      regla('repa') === 'no' ? 'Aquí no se repara' : !quedan() ? 'Ya no te quedan reparaciones' : 'El carro está bien',
      1.4,
    );
  }
  const modo = regla('repa'),
    b = EST.b;
  if (b.muerto) {
    // vuelve a la pista derecho, y ahí mismo lo arreglan
    b.muerto = null;
    b.crash = 0;
    recolocar(b);
    EST.fueraT = 0;
    EST.golpeT = 99;
    $('golpeV').style.opacity = 0;
    EST.rep = { t: 0, T: modo === 'ya' ? 3 : 8, modo: 'parado', sigue: 1, extra: modo === 'ya' ? multa(20) : '' };
    placeCam(1);
    return say('Te están reparando', 1.6);
  }
  if (modo === 'ya') return lista(multa(10));
  EST.rep = { t: 0, T: DURA[modo], modo };
  say(modo === 'parado' ? 'Frenando para reparar' : 'Reparando sin parar', 1.4);
};
/* en cada paso de la física: avanza el arreglo y dice qué puede hacer quien maneja mientras tanto */
export const enTaller = (inp) => {
  const r = EST.rep,
    b = EST.b;
  if (!r) return inp;
  if (b.muerto || b.s >= EST.FIN) {
    EST.rep = null;
    b.lim = 1;
    return inp;
  }
  if (r.modo === 'parado') {
    if (!r.t && b.vel > 1.2) return { ...inp, gas: 0, brake: b.v > 0 ? 0.95 : 0, mano: b.v <= 0 };
    r.t += DT;
    b.fant = 2; // parado en medio del camino: los demás le pasan sin chocar, y dos segundos más para arrancar
    inp = { ...inp, gas: 0, brake: 0, mano: false, quieto: true };
  } else {
    r.t += DT;
    b.lim = 0.55;
    const k = DT / r.T;
    b.dn.motor = max(0, b.dn.motor - k);
    b.dn.dir *= 1 - 2 * k;
  }
  const n = Math.floor(r.t / 0.85);
  if (n !== r.n) {
    r.n = n;
    sfx('palanca', { v: 0.5, r: 0.8 + Math.random() * 0.6, eco: 0.1 });
    if (r.modo === 'parado') chispas(pt(b, rr(0.8), 0.3, 1.6), b, 5);
  }
  if (r.t >= r.T) {
    b.lim = 1;
    lista(r.extra);
  }
  return inp;
};
/* el botón: sale cuando hay algo que arreglar y se puede; durante el arreglo dice cuánto va */
let ant = '';
export const pintaReparar = () => {
  const r = EST.rep,
    si = !EST.panel && (!!r || puede()),
    n = quedan(),
    sigue = si && !r && !!EST.b.muerto,
    x = !si
      ? ''
      : r
        ? Math.floor((r.t / r.T) * 100) + ' %'
        : sigue
          ? 'Reparar y seguir' + (coarse ? '' : ' (T)')
          : 'Reparar' + (n === Infinity ? '' : ' · ' + n);
  if (x + sigue === ant) return;
  ant = x + sigue;
  const b = $('repb');
  b.hidden = !si;
  b.classList.toggle('sigue', sigue);
  b.classList.toggle('va', !!r);
  b.lastElementChild.textContent = x;
  b.style.setProperty('--p', r ? (r.t / r.T).toFixed(2) : 0);
};
$('repb').onclick = pedirReparar;
