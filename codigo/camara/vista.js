import { cineT } from './meta.js';
import { volando } from './piloto.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';

export const esPov = () =>
  EST.camM > 1 &&
  !EST.foto &&
  (EST.state === 'run' || EST.state === 'pause' || (EST.state === 'done' && cineT < 0)) &&
  !keys.back &&
  !(EST.fueraT > 2.9) &&
  !(EST.fueraT > 0.13 && volando()) &&
  !(EST.b.cae > 0);
