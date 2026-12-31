import { DT } from '../fisica/base.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { abs, clamp, lerp, max, ss } from '../nucleo/mate.js';

export const RAPIDEZ = () => lerp(7.5, 4.6, ss(8, 32, EST.b.vel || 0));
export const human = () => {
  const t = EST.tac.steer,
    p = EST.pad || {},
    an = p.steer || t,
    d = (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
    q = d || an || 0;
  EST.stS += clamp(
    q - EST.stS,
    -DT * (abs(q) < abs(EST.stS) ? 10 : RAPIDEZ()),
    DT * (abs(q) < abs(EST.stS) ? 10 : RAPIDEZ()),
  );
  EST.gaS += clamp((keys.gas ? 1 : 0) - EST.gaS, -DT * 7, DT * 5);
  EST.frS += clamp((keys.brake ? 1 : 0) - EST.frS, -DT * 9, DT * 5.5);
  return {
    steer: d ? EST.stS : an ? an : EST.stS,
    gas: max(EST.gaS, p.gas || 0),
    brake: max(EST.frS, p.brake || 0),
    mano: !!(keys.mano || p.mano),
    emb: max(keys.emb ? 1 : 0, p.emb || 0),
  };
};
