import { CN } from '../camara/cambiar.js';
import { RUTAS } from '../datos/reglas.js';
import { ESC } from './escuela.js';
import { show } from './paneles.js';
import { AFUERA, textoGo } from './arrancar.js';
import { abrirSala } from './sala.js';
import { VT, pinV } from './selector.js';
import { amigo, listo } from '../juego/duelo.js';
import { pintaFin } from '../juego/duelo_fin.js';
import { campeonato, irTramo, ruta } from '../juego/campeonato.js';
import { claveP } from '../juego/garaje.js';
import { cerrarSala, inicio, pause, resume } from '../juego/pausa.js';
import { cambiar } from '../juego/preparar.js';
import { start } from '../juego/salida.js';
import { ponerVeh } from '../juego/vehiculo.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, coma } from '../nucleo/mate.js';

/* menú por pasos: primero qué quieres hacer, luego modo y tramo */
const elegirV = (v) => {
  if (v === EST.VEH) return;
  ponerVeh(v);
  pinV();
  $('cmo').firstElementChild.textContent = CN[EST.camM];
  if (sv.modo === 'champ') pintaRuta();
  if (EST.state === 'menu') {
    cambiar(sv.stage);
  }
};
setTimeout(() => {
  for (const p of VT) {
    $(p + 'c').onclick = () => elegirV(0);
    $(p + 'm').onclick = () => elegirV(1);
  }
  document.body.dataset.veh = EST.VEH ? 'moto' : 'carro';
  pinV();
});
const MODOS = {
  tt: ['Contrarreloj', 'Tú solo contra el reloj y el fantasma del oro.'],
  race: ['Carrera', 'Ocho a la vez, en pista ancha. Gana el primero en llegar.'],
  amigo: [
    'Con un amigo',
    AFUERA
      ? 'Aquí no se puede conectar con otra persona. Abre el juego en johniel-droid.github.io/rally-constanza'
      : 'Crea un enlace, mándaselo y corren los dos a la vez. Gana el primero en llegar.',
  ],
  champ: ['Rally completo', ''],
};
/* las tres rutas del rally: qué tramos trae la elegida y cuánto suman */
export const pintaRuta = () => {
  const [, L] = ruta();
  $('rut').replaceChildren(
    ...RUTAS[EST.VEH].map(([n], i) => {
      const q = document.createElement('button');
      q.textContent = n;
      q.setAttribute('aria-pressed', i === (sv.ruta | 0));
      q.onclick = () => {
        sv.ruta = i;
        save();
        ponerModo('champ');
      };
      return q;
    }),
  );
  const km = L.reduce((s, i) => s + EST.STAGES[i].km, 0);
  $('rul').textContent = L.map((i) => EST.STAGES[i].name).join(', ') + '. ' + coma(km) + ' km en total.';
  $('mdd').textContent = L.length + ' tramos seguidos. Gana la suma de tiempos y un abandono suma 60 s.';
};
const ponerModo = (m) => {
  sv.modo = m;
  save();
  for (const k in MODOS) $('md-' + k).setAttribute('aria-pressed', k === m);
  $('mdd').textContent = MODOS[m][1];
  $('stages').hidden = $('inf').hidden = m === 'champ';
  $('ruta').hidden = m !== 'champ';
  if (m === 'champ') pintaRuta();
  $('riv').hidden = m === 'tt' || m === 'amigo';
  textoGo();
};
for (const k in MODOS) $('md-' + k).onclick = () => ponerModo(k);
if (!MODOS[sv.modo]) sv.modo = 'tt';
ponerModo(sv.modo);
$('jugar').onclick = () => {
  textoGo();
  show('tramo');
};
$('aju').onclick = () => show('ajustes');
document.querySelectorAll('[data-aj]').forEach((q) => (q.onclick = () => show('ajustes')));
$('go').onclick = () => {
  if (sv.modo === 'amigo') return abrirSala();
  cerrarSala();
  if (sv.modo === 'champ') {
    $('go').firstElementChild.textContent = 'Preparando…';
    campeonato();
    return;
  }
  EST.mode = sv.modo;
  if (claveP() !== EST.pistaK) {
    $('go').firstElementChild.textContent = 'Preparando pista…';
    setTimeout(() => {
      start(sv.modo);
      textoGo();
    }, 40);
  } else start(sv.modo);
};
$('race').onclick = () => start('race');
$('champ').onclick = campeonato;
$('again').onclick = () => {
  if (EST.state === 'pause' || EST.abierto) return resume();
  if (amigo()) {
    listo();
    return pintaFin();
  }
  if (EST.cp) {
    if (EST.cp.i >= EST.cp.L.length - 1) return inicio();
    EST.cp.i++;
    return irTramo($('again'));
  }
  start();
};
$('restart').onclick = () => start();
$('pause').onclick = pause;
$('esc').onclick = () => ESC.abrir(sv.les || 0);
