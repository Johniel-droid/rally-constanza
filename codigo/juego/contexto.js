import { reflejos } from '../mundo/mundo.js';
import { pause } from './pausa.js';
import { EST } from '../nucleo/estado.js';
import { cal, calidad, peor, precalentar } from '../render/calidad.js';
import { R } from '../render/escena.js';

/* ═════════ LA GRÁFICA SE CAE Y VUELVE ═════════
   Pasa al suspender el equipo, al actualizarse el controlador o si falta memoria. Al perderla: pausa y aviso.
   Al volver, Three.js sube de nuevo mallas, texturas y programas; aquí se rehace lo que solo vivía en la
   gráfica (los reflejos). Si no vuelve sola en unos segundos, se ofrece recargar. */
const lienzo = R.domElement;
let veces = 0,
  reloj = 0;
lienzo.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  EST.sinGL = true;
  veces++;
  pause();
  arranque.mostrar('Se cortó la imagen', 'Recuperando la gráfica. Tu carrera quedó en pausa.', false);
  clearTimeout(reloj);
  reloj = setTimeout(
    () =>
      arranque.mostrar(
        'La gráfica no volvió',
        'Vuelve a cargar la página para seguir. Tus tiempos y tu garaje están guardados.',
        true,
      ),
    8000,
  );
});
lienzo.addEventListener('webglcontextrestored', () => {
  clearTimeout(reloj);
  try {
    EST.sinGL = false;
    reflejos();
    if (veces > 1 && cal < 4) calidad(peor()); // si se cae más de una vez, se le pide menos
    precalentar();
    arranque.quitar();
  } catch (e) {
    console.error(e);
    EST.sinGL = true;
    arranque.mostrar(
      'La gráfica no volvió',
      'Vuelve a cargar la página para seguir. Tus tiempos están guardados.',
      true,
    );
  }
});
