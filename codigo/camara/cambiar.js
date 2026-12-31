import { say } from '../interfaz/avisos.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';
import { cam } from '../render/escena.js';

export const CN = ['Persecución', 'Panorámica', 'Cabina', 'Capó'];
export const camara = () => {
  if (EST.reg && EST.reg.cam === 'cabina') return say('En esta sala se corre desde la cabina', 1.6);
  EST.camM = sv.cam = (EST.camM + 1) % 4;
  save();
  $('cmo').firstElementChild.textContent = CN[EST.camM];
  say(CN[EST.camM], 0.9);
  EST.cR = 0;
  EST.camY = cam.position.y;
};
