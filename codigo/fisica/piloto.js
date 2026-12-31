import { abs, atan2, clamp, cos, max, min, sin, sqrt, ss, sq } from '../nucleo/mate.js';
import { K, ST, at, bump, cre, place } from '../pistas/pista.js';
import { agarre, rinde } from '../pistas/piso.js';
import { PISTA } from '../pistas/trazador.js';

/* PILOTO AUTOMÁTICO: rivales y tiempos de medalla */
const PJ = {};
export const bot = (c, skill = 1, all) => {
  // si le pidieron paso se abre y levanta un poco el pie
  const cede = c.cede > 0;
  let lane = cede ? c.cedeL : c.lane || 0;
  if (all && !cede)
    for (const o of all)
      if (o !== c && o.s > c.s && o.s - c.s < 14 && abs(o.d - lane) < (c.moto ? 1.2 : 2))
        lane = o.d + (o.d > 0 ? -2.5 : 2.5);
  const v = max(0, c.v),
    lk = 5 + v * 0.52,
    kk = at(K, c.s + lk);
  lane = clamp(lane - clamp(kk * (ST.mx ? -22 : 34), -1.5, 1.5), -(PISTA.ancha ? 2.8 : 2.1), PISTA.ancha ? 2.8 : 2.1);
  const p = place(c.s + lk, lane);
  const vj = ss(5, 9, c.vel) * (c.v > 0 ? 0.75 : 0);
  let hh = c.vel > 1 ? atan2(c.vx, c.vz) - c.h : 0;
  hh = atan2(sin(hh), cos(hh));
  let e = atan2(p.x - c.x, p.z - c.z) - c.h - hh * vj;
  e = atan2(sin(e), cos(e));
  let lim = 99;
  let fre = 99; // lo peor que se puede frenar de aquí al punto que mira
  for (let j = 0; j < 90; j += 3) {
    const q = abs(at(K, c.s + j));
    agarre(c.s + j, 0, PJ);
    const k9 = 9.81 * rinde(c, PJ) * skill,
      ag = k9 * PJ.lat;
    fre = min(fre, k9 * PJ.lon * 1.12);
    if (q > 0.006) lim = min(lim, sqrt((ag * 0.57) / q + 2 * fre * 0.4 * j));
    const kc = at(cre, c.s + j);
    if (kc > 0.004 && !c.moto) lim = min(lim, sqrt((9.81 * 0.8) / kc + 2 * fre * 0.35 * j));
    const f = at(bump, c.s + j);
    if (f > 0.75) lim = min(lim, sqrt(sq(c.moto ? 16.2 : 22) + 2 * fre * 0.5 * j));
  }
  if (cede) lim *= 0.95;
  if (c.lejos || c.volc > 1.6 || (c.quieto > 3.2 && !c.air)) c.pide = true;
  return {
    steer: clamp(-e * 2.5, -1, 1),
    gas:
      c.v < lim - 0.4
        ? clamp((lim - c.v) * 0.6, 0.25, 1) * (abs(e) > 0.5 ? 0.5 : 1) * (abs(c.d) > 3 && abs(e) > 0.2 ? 0.25 : 1)
        : 0,
    brake: abs(c.d) > 4 && c.v > 13 && abs(e) > 0.3 ? 0.5 : c.v > lim + 0.6 ? clamp((c.v - lim) * 0.28, 0.2, 1) : 0,
    mano: 0,
  };
};
