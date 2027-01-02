import { cajaDe } from '../juego/normas.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, coarse } from '../nucleo/mate.js';

export const CAJAS = {
  auto: ['Automático', 'El carro cambia solo.'],
  semi: ['Secuencial', 'Tú cambias con E y Q. El embrague es automático.'],
  manual: ['Manual', 'Tú cambias y pisas el embrague (C).'],
};
export const ponerCaja = (m) => {
  sv.caja = m;
  save();
  document.body.dataset.caja = cajaDe();
  if (EST.b && (EST.state === 'pause' || EST.abierto)) EST.b.modo = cajaDe();
  for (const k in CAJAS) $('cj-' + k).setAttribute('aria-pressed', k === m);
  $('cjd').textContent =
    coarse && m !== 'auto'
      ? m === 'semi'
        ? 'Tú cambias con los botones + y −. El embrague es automático.'
        : sv.plj
          ? 'El gas va solo. Arrastra la palanca a la marcha y suéltala cuando la aguja pase por lo verde.'
          : 'Tú cambias con + y −, con el embrague pisado.'
      : CAJAS[m][1];
};
for (const k in CAJAS) $('cj-' + k).onclick = () => ponerCaja(k);
ponerCaja(sv.caja);
