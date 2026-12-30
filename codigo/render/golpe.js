import { esPov } from '../camara/vista.js';
import { EST } from '../nucleo/estado.js';
import { $, calm, ss } from '../nucleo/mate.js';

export const vista = (dt) => {
  const e = $('golpeV'),
    pv = esPov();
  if (EST.golpeT > 90) {
    return;
  }
  EST.golpeT += dt;
  let o = 0,
    bl = 0;
  if (EST.golpeT < 8) {
    o =
      0.32 * (1 - ss(0.05, 0.3, EST.golpeT)) +
      0.96 * ss(0.62, 0.78, EST.golpeT) * (1 - ss(0.86, 1.35, EST.golpeT)) +
      0.7 * ss(1.75, 1.86, EST.golpeT) * (1 - ss(1.9, 2.3, EST.golpeT)) +
      0.2 * ss(1, 2.6, EST.golpeT);
    bl = EST.golpeT < 0.05 ? 1 : 0;
    if (!pv) o *= 0.45;
  } else {
    o = 0.5 * (1 - ss(0, 0.5, EST.golpeT - 8.9 + 0.6)) * (pv ? 1 : 0.4);
    if (EST.golpeT > 9.8) {
      EST.golpeT = 99;
    }
  }
  if (calm) {
    bl = 0;
    o *= 0.5;
  }
  e.style.opacity = o.toFixed(3);
  e.style.background = bl ? '#fff' : '';
  if (bl) e.style.opacity = 0.55;
  if (EST.state === 'menu' || EST.state === 'count' || EST.state === 'replay') {
    EST.golpeT = 99;
    e.style.opacity = 0;
  }
};
