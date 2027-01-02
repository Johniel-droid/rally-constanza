import { pedirInclinar, remedir, soltarTodo } from './tactil.js';
import { show } from '../interfaz/paneles.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';

/* ═════════ BOTONES DEL CELULAR ═════════ el panel donde se escoge cómo se dobla y cómo quedan los botones.
   Se abre desde Ajustes y desde la pausa, y vuelve a donde estaba. */
const MODOS = {
  botones: 'Dos flechas grandes. Puedes pasar de una a otra sin levantar el dedo.',
  lados: 'Toca la mitad izquierda o derecha de la pantalla. Las dos a la vez frenan. El gas va solo.',
  palanca: 'Una palanca fija: mientras más la mueves, más dobla.',
  timon: 'Un volante que se gira con el dedo.',
  volante: 'Pon el dedo donde quieras y deslízalo a los lados.',
  inclina: 'Inclina el celular como si fuera el volante.',
};
const TAM = ['Chicos', 'Normales', 'Grandes'];
const SEN = ['Suave', 'Normal', 'Rápida'];
const pon = (id, t) => ($(id).firstElementChild.textContent = t);
const pinta = (aviso) => {
  for (const k in MODOS) $('tc-' + k).setAttribute('aria-pressed', k === sv.tac);
  $('tcd').textContent = aviso || MODOS[sv.tac];
  pon('gsa', sv.gasa || sv.tac === 'lados' ? 'Sí' : 'No');
  $('gsa').disabled = sv.tac === 'lados';
  pon('pljb', sv.plj ? 'Palanca' : 'Pedales');
  pon('pco', sv.pant ? 'Sí' : 'No');
  pon('tam', TAM[sv.tam]);
  pon('sen', SEN[sv.sens]);
  pon('zur', sv.zur ? 'Derecha' : 'Izquierda');
  const d = document.body.dataset;
  d.tac = sv.tac;
  d.gasa = sv.gasa || sv.tac === 'lados' ? 1 : 0;
  d.zur = sv.zur ? 1 : 0;
  remedir();
};
for (const k in MODOS)
  $('tc-' + k).onclick = async () => {
    const antes = sv.tac;
    sv.tac = k;
    EST.tac.steer = 0;
    keys.gas = false;
    soltarTodo();
    let av = '';
    if (!(await pedirInclinar())) {
      sv.tac = antes === 'inclina' ? 'botones' : antes;
      av = 'Este celular no dio permiso para leer la inclinación.';
    }
    save();
    pinta(av);
  };
const cambia = (id, f) =>
  ($(id).onclick = () => {
    f();
    keys.gas = false;
    save();
    pinta();
  });
cambia('pljb', () => (sv.plj = !sv.plj));
cambia('gsa', () => (sv.gasa = !sv.gasa));
cambia('pco', () => (sv.pant = !sv.pant));
cambia('tam', () => (sv.tam = (sv.tam + 1) % 3));
cambia('sen', () => (sv.sens = (sv.sens + 1) % 3));
cambia('zur', () => (sv.zur = !sv.zur));
let desde = 'ajustes';
const abre = () => {
  desde = EST.panel;
  show('mandos');
};
$('bma').onclick = $('bmp').onclick = abre;
$('mav').onclick = $('mal').onclick = () => show(desde);
pinta();
