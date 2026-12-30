import { pisoEn } from '../pistas/piso.js';
import { sfx } from '../audio/mezcla.js';
import { say } from '../interfaz/avisos.js';
import { CHA } from '../mundo/decorado.js';
import { EST } from '../nucleo/estado.js';
import { abs, ang, atan2, floor, max, min } from '../nucleo/mate.js';
import { ANG, ST, TH, at, hole } from '../pistas/pista.js';
import { col } from '../render/escena.js';
import { puff, roost, splash } from '../render/particulas.js';
import { manchar } from '../vehiculos/parabrisas.js';
import { MUGRE } from '../vehiculos/pintura.js';

/* charcos: salpican y frenan un instante el agarre visual del polvo */
/* derrape: humo y tierra de las ruedas de atrás, y un aviso cuando sale uno bueno */
let drT = 0;
let drM = 0;
export const derrape = (q, dt) => {
  const be = q.vel > 4 ? abs(ang(atan2(q.vx, q.vz) - q.h)) : 0,
    mn = q.mn || 0;
  if (!q.air && mn > 0.25 && q.vel > 4) {
    if (Math.random() < dt * 46) puff(q, 1, 1.5);
    if (Math.random() < dt * 50) roost(q, 2);
  }
  if (be > 0.38 && !q.air && q.vel > 5) {
    drT += dt;
    drM = max(drM, be);
  } else if (be < 0.2 || q.vel < 3) {
    if (drT > 0.7 && drM > 0.5 && !q.muerto && EST.state === 'run')
      say('Derrape de ' + Math.round(drM * 57.3) + '°', 1.2);
    drT = drM = 0;
  }
};
let chT = 0;
export const charco = (q, dt) => {
  chT -= dt;
  if (chT > 0 || q.air || q.vel < 5) return;
  const L = CHA[floor(q.s / 3)];
  if (!L) return;
  for (const c of L)
    if (
      abs(c.s - q.s) < c.l + 0.6 &&
      (abs(q.d * ANG(q.s) - 0.76 - c.d) < 0.6 || abs(q.d * ANG(q.s) + 0.76 - c.d) < 0.6)
    ) {
      chT = 0.16;
      splash(q, ST.tema === 'lodo' ? 16 : 11);
      manchar(
        EST.me,
        ST.tema === 'lodo' ? 9 : 6,
        '#' + col(pisoEn(q.s).road[0]).multiplyScalar(0.7).convertLinearToSRGB().getHexString(),
      );
      sfx('agua', { v: 0.25 + min(0.35, q.vel / 80), r: 1.25 + Math.random() * 0.3, eco: 0.1 });
      MUGRE.value = min(1, MUGRE.value + 0.012);
      return;
    }
};
export const polvo = (q, dt) => {
  if (q.air || q.vel < 3 || q.P.y > 9e8) return;
  const s = q.slip || 0,
    ag = at(hole, q.s) > 0.25;
  if (ag) {
    if (Math.random() < dt * 40) splash(q, 6);
    return;
  }
  const p = pisoEn(q.s, q.d);
  if (p.asf) {
    if (p.hum ? q.vel > 9 && Math.random() < dt * q.vel * 1.3 : s > 1.6 && Math.random() < dt * 46)
      p.hum ? splash(q, 1) : puff(q, 1, 0.7);
    return;
  }
  // lo mojado salpica en vez de levantar polvo
  if (p.hum > 0.4 && p.pol < 0.3 && q.vel > 7 && Math.random() < dt * q.vel * 0.5 * p.hum) splash(q, 1);
  const k = p.pol * (8 + min(34, q.vel * 0.9) + s * 9);
  if (Math.random() < dt * k) puff(q, 1, s > 2 ? 1.6 : 1);
  if ((s > 1.4 || (q.gasE > 0.7 && q.vel < 14)) && Math.random() < dt * 40 * p.pie) roost(q, 2);
};
