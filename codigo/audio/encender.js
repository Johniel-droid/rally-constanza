import { ac, audio, hora, rehacer } from './mezcla.js';
import { desbloquearVoz } from './voz.js';
import { EST } from '../nucleo/estado.js';
import { $ } from '../nucleo/mate.js';

/* ═════════ ENCENDER EL SONIDO ═════════
   Los navegadores solo dejan sonar después de un toque, y el iPhone tiene además sus reglas: el interruptor de silencio
   calla las páginas que no dicen que lo suyo es para oírse; solo vale levantar el dedo, no apoyarlo; y una llamada, una
   alarma u otra aplicación dejan el sonido «interrumpido» hasta que alguien lo pida de nuevo. Por eso se revisa en cada
   toque, también en plena carrera: cuando todo va bien no cuesta nada. */
export const esIOS =
  /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/* un segundo de silencio, para los iPhone anteriores a iOS 17 */
const silencio = () => {
  const n = 8000,
    b = new Uint8Array(44 + n).fill(128),
    d = new DataView(b.buffer),
    t = (i, s) => [...s].forEach((c, k) => (b[i + k] = c.charCodeAt(0)));
  t(0, 'RIFF');
  d.setUint32(4, 36 + n, true);
  t(8, 'WAVEfmt ');
  d.setUint32(16, 16, true);
  d.setUint16(20, 1, true);
  d.setUint16(22, 1, true);
  d.setUint32(24, 8000, true);
  d.setUint32(28, 8000, true);
  d.setUint16(32, 1, true);
  d.setUint16(34, 8, true);
  t(36, 'data');
  d.setUint32(40, n, true);
  let s = '';
  for (const q of b) s += String.fromCharCode(q);
  return 'data:audio/wav;base64,' + btoa(s);
};
let mudo = null;
/* que suene aunque el teléfono esté en silencio, como un video; con el sonido del juego apagado no se pide nada */
export const sesion = () => {
  const suena = EST.sound && !document.hidden;
  try {
    if (navigator.audioSession) {
      const t = EST.hablo ? 'play-and-record' : EST.sound ? 'playback' : 'ambient';
      if (navigator.audioSession.type !== t) navigator.audioSession.type = t;
      return;
    }
    if (!esIOS) return;
    if (!suena) return mudo && mudo.pause();
    if (!mudo) {
      mudo = document.createElement('audio');
      mudo.setAttribute('playsinline', '');
      mudo.setAttribute('x-webkit-airplay', 'deny');
      mudo.disableRemotePlayback = true;
      mudo.loop = true;
      mudo.src = silencio();
    }
    if (mudo.paused) {
      const p = mudo.play();
      if (p) p.catch(() => {});
    }
  } catch (e) {}
};

const sigue = () => {
  const p = ac && ac.state !== 'closed' && ac.resume();
  if (p) p.catch(() => {});
};
let visto = null, // el motor de sonido que ya se vigila
  fallos = 0,
  reloj = 0,
  muestra = null; // [hora del sonido, hora de verdad] en el último toque
const aviso = () => {
  const mal = EST.sound && !!ac && ac.state !== 'running';
  $('sonq').hidden = !mal;
};
const revisar = () => {
  if (document.hidden || !ac) return;
  fallos = ac.state === 'running' ? 0 : fallos + 1;
  aviso();
};
const toque = (e) => {
  if (e.type === 'keydown' && !ac) return;
  sesion();
  // ni pidiéndolo dos veces arranca: se cierra y se arma uno nuevo
  if (fallos > 1) {
    fallos = 0;
    rehacer();
  }
  audio();
  if (!ac) return;
  if (ac !== visto) {
    visto = ac;
    muestra = null;
    ac.onstatechange = () => {
      aviso();
      // terminó la llamada o la alarma
      if (ac === visto && ac.state === 'interrupted' && !document.hidden) setTimeout(sigue, 400);
    };
  }
  if (e.type === 'touchend' || e.type === 'click') desbloquearVoz();
  const ya = performance.now();
  if (ac.state === 'running') {
    // dice que suena, pero su reloj no camina: le pasa al iPhone al volver de otra aplicación
    if (muestra && ya - muestra[1] > 1000) {
      if (hora() - muestra[0] < 0.02) {
        ac.suspend().then(sigue, sigue);
        muestra = null;
        return;
      }
      muestra = null;
    }
    if (!muestra) muestra = [hora(), ya];
    return;
  }
  muestra = null;
  // un sonido vacío dentro del toque termina de abrirlo en los iPhone viejos
  try {
    const s = ac.createBufferSource();
    s.buffer = ac.createBuffer(1, 1, 22050);
    s.connect(ac.destination);
    s.start(0);
  } catch (x) {}
  clearTimeout(reloj);
  if (e.type !== 'pointerdown') reloj = setTimeout(revisar, 900);
};
for (const n of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  addEventListener(n, toque, { capture: true, passive: true });

export const ocultar = () => {
  muestra = null;
  // hablando con alguien se sigue oyendo aunque se cambie de pestaña
  if (ac && ac.state === 'running' && !EST.hablo) ac.suspend().catch(() => {});
  sesion();
};
export const mostrar = () => {
  sesion();
  sigue();
};
addEventListener('pageshow', (e) => e.persisted && mostrar());
