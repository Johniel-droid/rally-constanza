import { MOD } from '../datos/vehiculos.js';
import { RUTAS } from '../datos/reglas.js';
import { ESC } from './escuela.js';
import { show } from './paneles.js';
import { AFUERA, textoGo } from './arrancar.js';
import { abrirSala } from './sala.js';
import { centrar } from './tramos.js';
import { listo, pasa, proxima } from '../juego/duelo.js';
import { amigo, finales } from '../juego/mesa.js';
import { pintaFin } from '../juego/duelo_fin.js';
import { campeonato, pendiente, ruta, seguirRally, siguiente } from '../juego/campeonato.js';
import { claveP } from '../juego/garaje.js';
import { cerrarSala, inicio, pause, resume } from '../juego/pausa.js';
import { start } from '../juego/salida.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, coarse, coma } from '../nucleo/mate.js';

/* menú por pasos: primero qué quieres hacer, luego modo y tramo */
const MODOS = {
  tt: ['Contrarreloj', 'Tú solo contra el reloj y el fantasma del oro.'],
  race: ['Carrera', 'Ocho a la vez, en pista ancha. Gana el primero en llegar.'],
  hab: [
    'Carnaval',
    'Pasa por las piñatas y usa lo que salga' +
      (coarse ? ' con el botón redondo' : ' con la tecla F') +
      '. Las franjas naranjas y los derrapes largos dan turbo. Los carros no se dañan.',
  ],
  amigo: [
    'Con amigos',
    AFUERA
      ? 'Aquí no se puede conectar con otra persona. Abre el juego en johniel-droid.github.io/rally-constanza'
      : 'Crea un enlace, mándaselo a tus amigos y corren hasta cuatro a la vez. Gana el primero en llegar.',
  ],
  champ: ['Rally completo', ''],
};
/* las tres rutas del rally: qué tramos trae la elegida y cuánto suman */
export const pintaRuta = () => {
  const [, L] = ruta();
  $('rut').replaceChildren(
    ...RUTAS.map(([n], i) => {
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
  const g = pendiente();
  $('rsig').hidden = !g;
  if (g) {
    const p = 1 + g.T.slice(1).filter((x) => x < g.T[0]).length;
    $('rsig').firstElementChild.textContent = `Seguir ${RUTAS[g.r][0]}: tramo ${g.i + 1} de ${RUTAS[g.r][1].length}`;
    $('mdd').textContent = `Dejaste un rally a medias y vas ${p}.º en la general. Puedes seguirlo o empezar otro.`;
  }
};
const ponerModo = (m) => {
  sv.modo = m;
  save();
  for (const k in MODOS) $('md-' + k).setAttribute('aria-pressed', k === m);
  $('mdt').textContent = MODOS[m][0];
  $('mdd').textContent = MODOS[m][1];
  $('stages').hidden = $('inf').hidden = m === 'champ';
  $('ruta').hidden = m !== 'champ';
  if (m === 'champ') pintaRuta();
  $('riv').hidden = m === 'tt' || m === 'amigo';
  $('cli').hidden = m === 'champ' || m === 'amigo';
  textoGo();
};
for (const k in MODOS)
  $('md-' + k).onclick = () => {
    ponerModo(k);
    show('tramo');
    centrar();
  };
if (!MODOS[sv.modo]) sv.modo = 'tt';
ponerModo(sv.modo);
$('aju').onclick = () => show('ajustes');
/* el carro que va a correr, abajo a la derecha; al tocarlo se abre el garaje */
EST.alMio = () => {
  const [, n, d] = [0, MOD[sv.mod].n, MOD[sv.mod].d];
  $('mio').querySelector('b').textContent = n;
  $('mio').querySelector('span').textContent = d.split(/[.:;]/)[0] + '.';
};
$('mio').onclick = () => $('gar').click();
$('go').onclick = () => {
  if (sv.modo === 'amigo') return abrirSala();
  cerrarSala();
  if (sv.modo === 'champ') {
    $('go').firstElementChild.textContent = 'Preparando…';
    campeonato();
    return;
  }
  EST.mode = sv.modo === 'hab' ? 'race' : sv.modo;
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
$('rsig').onclick = () => {
  cerrarSala();
  seguirRally();
};
EST.alInicio = () => ponerModo(sv.modo); // al volver de un rally a medias tiene que salir «Seguir»
$('again').onclick = () => {
  if (EST.state === 'pause' || EST.abierto) return resume();
  if (amigo()) {
    finales() && proxima() != null ? pasa() : listo();
    return pintaFin();
  }
  if (EST.cp) {
    return EST.cp.fin ? inicio() : siguiente();
  }
  start();
};
$('restart').onclick = () => start();
$('pause').onclick = pause;
$('esc').onclick = () => ESC.abrir(sv.les || 0);
