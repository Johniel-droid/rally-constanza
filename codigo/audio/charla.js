import { B, G, ac, audio, mezclar } from './mezcla.js';
import { esIOS, sesion } from './encender.js';
import { VOL } from '../datos/ajustes.js';
import { DU, nombre, presentes } from '../juego/mesa.js';
import { EST } from '../nucleo/estado.js';

/* ═════════ HABLAR CON LOS AMIGOS ═════════
   La voz va de un equipo al otro por la conexión directa, cifrada por el navegador: no pasa por ningún servidor ni se
   guarda. El micrófono empieza apagado, solo se enciende con un toque y al apagarlo se suelta del todo. */
export const CH = {
  on: false,
  pidiendo: false,
  nota: '', // qué pasó, si no se pudo
  yo: 0, // qué tan fuerte hablo ahora, de 0 a 1
  mudos: new Set(), // a quién no quiero oír
  cambia: () => {},
};
export const puedeHablar = () =>
  typeof RTCPeerConnection !== 'undefined' && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const GENTE = new Map(); // persona → lo que se necesita para oírla
let flujo = null,
  mia = null;
const buf = new Uint8Array(512);
const fuerza = (an) => {
  an.getByteTimeDomainData(buf);
  let s = 0;
  for (const v of buf) s += (v - 128) ** 2;
  return Math.min(1, Math.sqrt(s / buf.length) / 26);
};
const oidor = (s) => {
  const f = ac.createMediaStreamSource(s),
    an = ac.createAnalyser();
  an.fftSize = 512;
  f.connect(an);
  return { f, an, ac };
};
const suelta = (o) => {
  if (o)
    try {
      o.f.disconnect();
      if (o.g) o.g.disconnect();
    } catch (e) {}
};
/* le da mi micrófono (o nada) a cada conexión */
const reparte = () => {
  const t = flujo ? flujo.getAudioTracks()[0] : null;
  if (DU.sala) DU.sala.microfono(t);
};
const avisa = () => {
  if (DU.sala) DU.sala.empuja();
  CH.cambia();
};
export const callar = () => {
  if (flujo) flujo.getTracks().forEach((t) => t.stop());
  flujo = null;
  suelta(mia);
  mia = null;
  const era = CH.on;
  CH.on = false;
  EST.hablo = false;
  CH.yo = 0;
  reparte();
  sesion();
  if (era) avisa();
};
export const hablar = async () => {
  if (CH.on) return callar();
  if (CH.pidiendo || !DU.sala) return;
  CH.nota = '';
  if (!puedeHablar()) {
    CH.nota = 'Este navegador no deja usar el micrófono aquí.';
    return CH.cambia();
  }
  audio();
  CH.pidiendo = true;
  CH.cambia();
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    if (!DU.sala) return s.getTracks().forEach((t) => t.stop()); // salió de la sala mientras contestaba
    flujo = s;
    CH.on = true;
    EST.hablo = true;
    // si el sistema lo quita (una llamada, otra aplicación), queda apagado de verdad
    s.getAudioTracks()[0].onended = callar;
    sesion();
    reparte();
  } catch (e) {
    CH.nota =
      e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
        ? 'No diste permiso para el micrófono. Puedes cambiarlo en los ajustes de la página, en el navegador.'
        : e && e.name === 'NotFoundError'
          ? 'No encuentro ningún micrófono.'
          : 'No se pudo encender el micrófono. Quizás otra aplicación lo está usando.';
  } finally {
    CH.pidiendo = false;
  }
  avisa();
};
/* llega la voz de alguien. El iPhone la saca mejor por su propio reproductor; los demás, por la mezcla del juego */
DU.voz = (y, pista) => {
  quita(y);
  if (!pista) return;
  const s = new MediaStream([pista]),
    el = document.createElement('audio');
  el.autoplay = true;
  el.setAttribute('playsinline', '');
  el.srcObject = s;
  el.muted = !esIOS; // los otros navegadores necesitan el reproductor andando, aunque callado
  const p = el.play();
  if (p) p.catch(() => {});
  GENTE.set(y, { s, el, o: null, n: 0, habla: 0 });
};
const quita = (y) => {
  const q = GENTE.get(y);
  if (!q) return;
  suelta(q.o);
  q.el.srcObject = null;
  GENTE.delete(y);
};
export const mudo = (y) => {
  CH.mudos.has(y) ? CH.mudos.delete(y) : CH.mudos.add(y);
  CH.cambia();
};
export const habla = (y) => {
  const q = GENTE.get(y);
  return !!q && q.habla > 0 && !CH.mudos.has(y);
};
/* los que están hablando ahora, para mostrarlo */
export const hablando = () => [...GENTE.keys()].filter(habla).map(nombre);
/* con quién no hay camino directo: a esos no se les oye ni me oyen */
export const sinVoz = () => presentes().filter((q) => !q.p.dir.vivo);
let antes = '';
const late = () => {
  if (!DU.sala) {
    if (CH.on) callar();
    for (const y of [...GENTE.keys()]) quita(y);
    if (EST.hablan) {
      EST.hablan = false;
      mezclar();
    }
    return;
  }
  for (const y of [...GENTE.keys()]) if (!DU.sala.gente.has(y)) quita(y);
  if (!ac || ac.state === 'closed') return;
  if (CH.on && flujo) {
    if (!mia || mia.ac !== ac) mia = oidor(flujo);
    CH.yo = Math.max(fuerza(mia.an), CH.yo * 0.7);
  }
  for (const [y, q] of GENTE) {
    if (!q.o || q.o.ac !== ac) {
      // también cuando el sonido se tuvo que armar de nuevo
      q.o = oidor(q.s);
      if (!esIOS) {
        q.o.g = G(0, B.lim || ac.destination);
        q.o.f.connect(q.o.g);
      }
    }
    const v = CH.mudos.has(y) ? 0 : VOL.amigos;
    if (q.o.g) q.o.g.gain.setTargetAtTime(v ** 1.4 * 1.5, ac.currentTime, 0.05);
    else {
      q.el.muted = !v;
      q.el.volume = Math.min(1, v);
    }
    q.n = fuerza(q.o.an);
    q.habla = q.n > 0.07 ? 5 : Math.max(0, q.habla - 1);
  }
  // mientras alguien habla, el juego baja para que se le entienda
  const hay = [...GENTE.keys()].some(habla);
  if (hay !== !!EST.hablan) {
    EST.hablan = hay;
    mezclar();
  }
  const k = hablando().join() + (CH.on ? (CH.yo > 0.07 ? 2 : 1) : 0);
  if (k !== antes) {
    antes = k;
    CH.cambia();
  }
};
setInterval(late, 110);
