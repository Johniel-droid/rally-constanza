import { ESCUELA, EST } from './estado.js';

export const callado = () =>
  !ESCUELA.q.on &&
  EST.hoja !== 'sonido' &&
  (EST.state === 'menu' || EST.state === 'pause' || (EST.state === 'done' && !!EST.panel));
