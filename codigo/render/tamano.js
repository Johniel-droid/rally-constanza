import { EST } from '../nucleo/estado.js';
import { R, cam } from './escena.js';

export const size = () => {
  const w = innerWidth,
    h = innerHeight;
  R.setPixelRatio(EST.prB * EST.esc);
  R.setSize(w, h, false);
  cam.aspect = w / h;
  if (EST.FX) EST.FX.size(R.domElement.width, R.domElement.height);
};
addEventListener('resize', size);
size();
