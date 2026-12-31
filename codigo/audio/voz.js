import { agachar } from './mezcla.js';
import { VOL } from '../datos/ajustes.js';
import { EST } from '../nucleo/estado.js';

let voz = null;
try {
  const v = () => {
    voz = speechSynthesis.getVoices().find((q) => /^es/i.test(q.lang)) || null;
  };
  v();
  speechSynthesis.onvoiceschanged = v;
} catch (e) {}
export const hablar = (x, cola) => {
  if (EST.alHablar) EST.alHablar(x);
  if (!EST.sound || !voz) return;
  try {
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
