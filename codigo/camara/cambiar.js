import { say } from '../interfaz/avisos.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';
import { cam } from '../render/escena.js';

const CNx = [
  ['Persecución', 'Panorámica', 'Cabina', 'Capó'],
  ['Persecución', 'Panorámica', 'Casco', 'Manubrio'],
];
export const CN = new Proxy([], { get: (_, k) => CNx[EST.VEH][k] });
export const camara = () => {
  EST.camM = sv.cam = (EST.camM + 1) % 4;
  save();
  $('cmo').firstElementChild.textContent = CN[EST.camM];
  say(CN[EST.camM], 0.9);
  EST.cR = 0;
  EST.camY = cam.position.y;
};
