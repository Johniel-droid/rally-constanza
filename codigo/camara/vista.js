import { cineT } from './meta.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';

export const esPov = () =>
  EST.camM > 1 &&
  !EST.foto &&
  (EST.state === 'run' || EST.state === 'pause' || (EST.state === 'done' && cineT < 0)) &&
  !keys.back &&
  !(EST.fueraT > 2.9);
