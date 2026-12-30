import { audio } from '../audio/mezcla.js';
import { STC, STM, deHoy } from '../datos/tramos.js';
import { MOD, MOTOS } from '../datos/vehiculos.js';
import { AFUERA, textoGo } from './arrancar.js';
import { show } from './paneles.js';
import { pinV } from './selector.js';
import { DU, amigo, armada, enSala, entra, hayOtro, listo, nombre, revisaPista } from '../juego/duelo.js';
import { pintaFin } from '../juego/duelo_fin.js';
import { claveP } from '../juego/garaje.js';
import { aparcar } from '../juego/pausa.js';
import { preparar } from '../juego/preparar.js';
import { start } from '../juego/salida.js';
import { ponerVeh } from '../juego/vehiculo.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';
import { claveBuena, claveNueva } from '../red/sala.js';

/* ═════════ LA SALA EN PANTALLA ═════════ el enlace, quién está y el botón de «listo» */
const CASA = 'https://johniel-droid.github.io/rally-constanza/';
const base = () => (/^https?:$/.test(location.protocol) ? location.href.split('#')[0].split('?')[0] : CASA);
const enlace = () => base() + '#sala=' + DU.sala.clave;
const recuerda = (k) => {
  try {
    k ? sessionStorage.setItem('rally-sala', k) : sessionStorage.removeItem('rally-sala');
  } catch (e) {}
};
const deQuien = () => {
  try {
    return sessionStorage.getItem('rally-sala');
  } catch (e) {
    return null;
  }
};
let armando = false;
/* deja lista la pista de la sala antes de poder decir «listo» */
const armaPista = () => {
  if (!enSala() || armando || (EST.state !== 'menu' && EST.state !== 'done')) return;
  const h = DU.sala.anfitrion,
    g = h ? null : DU.otro && DU.otro.cfg;
  if (!h && !g) return;
  if (h && EST.panel !== 'sala' && EST.panel !== 'end') return; // todavía está eligiendo
  if (DU.px === DU.c) return;
  armando = true;
  pintaSala();
  setTimeout(() => {
    const c = DU.c;
    try {
      if (EST.state !== 'menu') {
        aparcar();
        show('sala');
      }
      if (g) {
        const L = g.veh ? STM : STC;
        L[0] = deHoy(g.veh, g.dia);
        if (g.veh !== EST.VEH) {
          ponerVeh(g.veh);
          pinV();
        }
        sv.stage = g.tr;
      }
      EST.mode = 'amigo';
      if (g || EST.pistaK !== claveP() || EST.pistaT !== sv.stage) preparar(sv.stage);
      armando = false;
      armada(c);
    } catch (e) {
      armando = false;
      console.error(e);
    }
    pintaSala();
    armaPista(); // por si cambió mientras tanto
  }, 40);
};
const vehiculo = (a) => (EST.VEH ? MOTOS[a.mm] : MOD[a.mod]).n;
const fila = (n, det, est, ok) => {
  const li = document.createElement('li'),
    b = document.createElement('b'),
    s = document.createElement('span'),
    e = document.createElement('i');
  b.textContent = n;
  s.textContent = det;
  e.textContent = est;
  if (ok) li.className = 'ya';
  li.append(b, s, e);
  return li;
};
let creada = 0;
export const pintaSala = () => {
  if (!enSala()) return;
  const s = DU.sala,
    h = s.anfitrion,
    hay = hayOtro(),
    q = DU.otro,
    k = DU.n + 1,
    yo = DU.lis === k,
    el = hay && q.lis === k && q.c === DU.c,
    corre = DU.sal && DU.sal.n === DU.n && EST.state === 'menu' && s.ahora() < DU.sal.T,
    st = h ? EST.STAGES[sv.stage] : q && q.cfg ? (q.cfg.veh ? STM : STC)[q.cfg.tr] : null,
    tarde = performance.now() - creada > 9000;
  document.body.dataset.sala = h ? 'casa' : 'visita';
  $('salk').value = enlace();
  $('saen').hidden = hay || !h;
  $('sapi').textContent = st
    ? (q && q.cfg && !h ? 'Tu amigo eligió ' : '') + st.name + (EST.VEH ? ', en moto.' : ', en carro.')
    : '';
  $('sacb').hidden = !h;
  $('saga').replaceChildren(
    fila(sv.nom || 'Tú', vehiculo(sv), yo ? 'Listo' : 'Falta decir listo', yo),
    ...(hay
      ? [fila(nombre(), vehiculo(q.as), el ? 'Listo' : q.px !== DU.c ? 'Preparando la pista' : 'Falta decir listo', el)]
      : []),
  );
  $('saga').hidden = !hay;
  const [a, b] = DU.mar;
  $('sama').textContent = a + b ? 'Marcador: ' + (h ? a : b) + ' a ' + (h ? b : a) + '.' : '';
  $('sama').hidden = !(a + b);
  $('saq').textContent = DU.llena
    ? 'Esta sala ya tiene dos personas. Pídele a tu amigo un enlace nuevo.'
    : corre
      ? '¡Arrancan ya!'
      : hay && !q.igual
        ? 'Tienen versiones distintas del juego. Recarguen la página los dos.'
        : hay
          ? armando || DU.px !== DU.c
            ? 'Preparando la pista…'
            : yo && !el
              ? 'Esperando que ' + nombre() + ' diga listo.'
              : 'Cuando los dos digan listo, arranca la cuenta.'
          : !s.enlinea
            ? tarde
              ? 'No hay conexión con la sala. Revisa tu internet; sigo intentando.'
              : 'Conectando…'
            : h
              ? 'Mándale este enlace a tu amigo y deja esta página abierta.'
              : tarde
                ? 'Tu amigo no aparece. Dile que abra la página donde creó la sala.'
                : 'Buscando a tu amigo…';
  const m = $('sali');
  m.hidden = !hay || !q.igual;
  m.disabled = !hay || armando || DU.px !== DU.c || corre;
  m.firstElementChild.textContent = yo ? 'Listo. Toca para cancelar' : 'Estoy listo';
  m.classList.toggle('main', !yo);
  if (EST.panel === 'end' && amigo() && !EST.abierto) pintaFin();
};
DU.avisa = () => {
  if (!enSala()) return;
  armaPista();
  if (EST.panel === 'sala' || EST.panel === 'end') pintaSala();
};
DU.larga = () => {
  if (EST.state === 'replay') $('rep').hidden = true;
  start('amigo');
};
const copiar = async (b) => {
  const ya = () => {
    b.firstElementChild.textContent = 'Copiado';
    setTimeout(() => (b.firstElementChild.textContent = 'Copiar'), 1800);
  };
  try {
    await navigator.clipboard.writeText($('salk').value);
    ya();
  } catch (e) {
    $('salk').focus();
    $('salk').select();
    try {
      if (document.execCommand('copy')) ya();
    } catch (e2) {}
  }
};
$('sacp').onclick = () => copiar($('sacp'));
$('salk').onfocus = () => $('salk').select();
$('sash').hidden = !navigator.share;
$('sash').onclick = () =>
  navigator.share({ title: 'Rally Constanza', text: 'Te reto a una carrera', url: $('salk').value }).catch(() => {});
$('sali').onclick = () => {
  audio(); // el sonido solo se puede encender con un toque
  listo();
};
$('sacb').onclick = () => {
  DU.lis = 0;
  textoGo();
  show('tramo');
};
$('saca').onclick = () => show('garage');
$('asala').onclick = () => {
  aparcar();
  show('sala');
  DU.avisa();
};
/* desde «Correr»: crea la sala, o vuelve a ella con la pista nueva */
export const abrirSala = () => {
  EST.mode = 'amigo';
  if (!enSala()) {
    const k = claveNueva();
    creada = performance.now();
    recuerda(k);
    entra(k, true);
    try {
      history.replaceState(null, '', '#sala=' + k);
    } catch (e) {}
  }
  revisaPista();
  show('sala');
  DU.avisa();
};
/* al salir de la sala se limpia la dirección, para que recargar no vuelva a entrar */
DU.alSalir = () => {
  recuerda(null);
  delete document.body.dataset.sala;
  try {
    if (/#sala=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
};
/* página abierta con un enlace */
const llega = () => {
  const m = /#sala=(\w+)/.exec(location.hash);
  if (!m || !claveBuena(m[1]) || (enSala() && DU.sala.clave === m[1])) return;
  if (EST.state !== 'menu') aparcar();
  const mia = deQuien() === m[1];
  creada = performance.now();
  EST.mode = 'amigo';
  entra(m[1], mia);
  show('sala');
  DU.avisa();
};
export const entrarPorEnlace = () => {
  if (AFUERA) return;
  addEventListener('hashchange', llega);
  setInterval(() => enSala() && (revisaPista(), DU.avisa()), 1000);
  llega();
};
document.addEventListener('visibilitychange', () => !document.hidden && enSala() && DU.sala.despierta());
addEventListener('online', () => enSala() && DU.sala.despierta());
