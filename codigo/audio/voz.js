import { agachar } from './mezcla.js';
import { VOL } from '../datos/ajustes.js';
import { EST } from '../nucleo/estado.js';

let voz = null;
const buscar = () => {
  voz = speechSynthesis.getVoices().find((q) => /^es/i.test(q.lang)) || null;
};
try {
  buscar();
  speechSynthesis.onvoiceschanged = buscar;
} catch (e) {}
/* en el iPhone el copiloto no habla nunca si la primera frase no sale de un toque: se le da una muda */
let abierta = false;
export const desbloquearVoz = () => {
  if (abierta) return;
  abierta = true;
  try {
    // ahí la lista de voces también puede llegar tarde y sin avisar
    if (!voz) buscar();
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  } catch (e) {}
};
export const hablar = (x, cola) => {
  if (EST.alHablar) EST.alHablar(x);
  if (!EST.sound) return;
  try {
    if (!voz) buscar();
    if (!voz) return;
    if (!cola || speechSynthesis.pending) speechSynthesis.cancel();
    if (VOL.voz < 0.02) return;
    agachar(1.1);
    const u = new SpeechSynthesisUtterance(x);
    u.voice = voz;
    u.lang = voz.lang;
    u.rate = 1.32;
    u.volume = VOL.voz;
    speechSynthesis.speak(u);
  } catch (e) {}
};
