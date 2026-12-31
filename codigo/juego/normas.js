import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';

/* EST.norma: las reglas de la sala en que estoy. EST.reg: las de la carrera en marcha, que ya no cambian aunque se toquen
   en la sala. Fuera de una carrera con un amigo las dos valen null y manda lo de Ajustes. */
export const cajaDe = () => (EST.reg && EST.reg.caja !== 'libre' ? EST.reg.caja : sv.caja);
/* clima pedido para la pista que se va a armar */
export const cieloDe = () => {
  const c =
    EST.mode === 'amigo' ? EST.norma && EST.norma.clima : EST.cp ? EST.cp.c[EST.cp.i] : EST.limpio ? '' : sv.clima;
  return c && c !== 'tramo' ? c : '';
};
/* detenido por una regla: salida con ventaja o castigo por volver a la pista */
export const parado = () => EST.state === 'run' && EST.t < (EST.b.para || 0);
/* al empezar y al recoger una carrera */
export const aplicaNormas = (r) => {
  EST.reg = r;
  EST.camM = r && r.cam === 'cabina' ? 2 : (sv.cam | 0) % 4;
  document.body.dataset.caja = cajaDe();
};
