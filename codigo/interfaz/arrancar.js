import { enSala } from '../juego/duelo.js';
import { sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';

/* dentro de Claude la página no puede abrir conexiones: ahí se manda a la persona a la página del juego */
export const AFUERA = /(^|\.)claude(usercontent)?\.(ai|com)$/.test(location.hostname) || !!window.claude;
/* el botón grande de «Correr» dice lo que va a pasar */
export const textoGo = () => {
  const s = sv.modo === 'amigo';
  if (!$('go').disabled)
    $('go').firstElementChild.textContent = !s ? 'Arrancar' : enSala() ? 'Usar esta pista' : 'Crear enlace';
  $('go').hidden = s && AFUERA;
};
