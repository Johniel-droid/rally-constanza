import { DT } from '../fisica/base.js';
import { PLA, palancaA } from './palanca.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { abs, clamp, coarse, lerp, max, ss } from '../nucleo/mate.js';

export const RAPIDEZ = () => lerp(7.5, 4.6, ss(8, 32, EST.b.vel || 0));
export const human = () => {
  const t = EST.tac.steer,
    p = EST.pad || {},
    d = (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
    q = d || p.steer || t || 0,
    // con el dedo ya se gira en proporción: solo se le quitan los saltos
    r = DT * (abs(q) < abs(EST.stS) ? 10 : t && !d ? 13 : RAPIDEZ() * (coarse ? [0.75, 1, 1.35][sv.sens] : 1));
  EST.stS += clamp(q - EST.stS, -r, r);
  EST.gaS += clamp((keys.gas ? 1 : 0) - EST.gaS, -DT * 7, DT * 5);
  EST.frS += clamp((keys.brake || (PLA.on && PLA.frena) ? 1 : 0) - EST.frS, -DT * 9, DT * 5.5);
  return {
    steer: !d && p.steer ? p.steer : EST.stS,
    gas: max(EST.gaS, p.gas || 0),
    brake: max(EST.frS, p.brake || 0),
    mano: !!(keys.mano || p.mano),
    emb: max(keys.emb ? 1 : 0, p.emb || 0),
    pal: palancaA(),
  };
};
