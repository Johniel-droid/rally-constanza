import { EST } from '../nucleo/estado.js';
import { coarse } from '../nucleo/mate.js';

export const vibrar = (f, ms) => {
  try {
    if (coarse && navigator.vibrate) navigator.vibrate(ms * f * 0.4);
    const g = EST.pad && EST.pad.g;
    if (g && g.vibrationActuator)
      g.vibrationActuator
        .playEffect('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f * 0.6 })
        .catch(() => {});
  } catch (e) {}
};
