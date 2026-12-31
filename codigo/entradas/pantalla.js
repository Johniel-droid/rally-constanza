import { pedirInclinar } from './tactil.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, coarse } from '../nucleo/mate.js';

/* ═════════ EL CELULAR COMO CONSOLA ═════════ pantalla completa y acostada al arrancar, y sin apagarse en plena carrera.
   Nada de esto es imprescindible: donde el navegador no lo permite, el juego sigue igual. */
const completa = async () => {
  pedirInclinar();
  if (!coarse || !sv.pant) return;
  try {
    const d = document,
      e = d.documentElement;
    if (!d.fullscreenElement && e.requestFullscreen) await e.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape');
  } catch (e) {}
};
/* ── la pantalla no se mueve ── ni zoom con dos dedos, ni con doble toque, ni rebote al llegar al borde.
   iPhone no hace caso a `user-scalable=no`, así que hay que quitárselo gesto por gesto */
for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick'])
  document.addEventListener(n, (e) => e.preventDefault(), { passive: false });
addEventListener('wheel', (e) => e.ctrlKey && e.preventDefault(), { passive: false });
const fija = () => (scrollX || scrollY) && scrollTo(0, 0);
addEventListener('scroll', fija, { passive: true });
document.addEventListener('focusout', () => setTimeout(fija, 60)); // el teclado empuja la página al abrirse

for (const k of ['go', 'again', 'sali']) $(k).addEventListener('click', completa);

let luz = null;
let pidiendo = false;
/* se revisa de vez en cuando: el permiso se pierde solo al cambiar de aplicación */
setInterval(async () => {
  const corre = !document.hidden && (EST.state === 'run' || EST.state === 'count');
  if (!coarse || !navigator.wakeLock || pidiendo) return;
  pidiendo = true;
  try {
    if (corre && (!luz || luz.released)) luz = await navigator.wakeLock.request('screen');
    else if (!corre && luz && !luz.released) await luz.release();
  } catch (e) {}
  pidiendo = false;
}, 2000);
