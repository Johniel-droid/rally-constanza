import { EST } from '../nucleo/estado.js';
import { max, min, ss } from '../nucleo/mate.js';
import { ST, TH } from '../pistas/pista.js';
import { CAL, cal } from './calidad.js';
import { S } from './escena.js';

/* la neblina entra y sale por sectores. Nunca deja menos de 120 m de vista: tapa el fondo, no la próxima curva */
let k = 1;
export const niebla = (dt) => {
  const f = EST.b.s / EST.N;
  let q = 1;
  for (const [a, b, v] of ST.niebla || [])
    q = min(q, 1 - (1 - v) * ss(a - 0.03, a + 0.03, f) * (1 - ss(b - 0.03, b + 0.03, f)));
  k += (q - k) * min(1, dt * 0.8);
  const c = CAL[max(0, cal)].far;
  S.fog.far = max(120, TH.fogD[1] * c * k);
  S.fog.near = TH.fogD[0] * c * k * k;
};
