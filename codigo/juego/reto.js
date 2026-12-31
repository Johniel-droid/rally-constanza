import { aGrabacion, cifrar, descifrar } from './reto_datos.js';
import { enSala } from './duelo.js';
import { cieloDe } from './normas.js';
import { aparcar } from './pausa.js';
import { preparar } from './preparar.js';
import { start } from './salida.js';
import { STC, deHoy } from '../datos/tramos.js';
import { AFUERA } from '../interfaz/arrancar.js';
import { show } from '../interfaz/paneles.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, coarse, fmt } from '../nucleo/mate.js';
import { ST } from '../pistas/pista.js';

/* ═════════ RETAR CON TU FANTASMA ═════════
   Para cuando el amigo no está conectado: le mandas tu vuelta y él la corre cuando quiera contra tu fantasma. */
const CASA = 'https://johniel-droid.github.io/rally-constanza/';
const base = () => (/^https?:$/.test(location.protocol) && !AFUERA ? location.href.split(/[?#]/)[0] : CASA);
const texto = (b, t, luego) => {
  b.firstElementChild.textContent = t;
  if (luego) setTimeout(() => (b.firstElementChild.textContent = luego), 2200);
};
/* ── mandar ── */
export const sePuedeRetar = () =>
  EST.mode === 'tt' &&
  !cieloDe() &&
  !EST.cp &&
  !enSala() &&
  EST.state === 'done' &&
  !EST.b.muerto &&
  EST.rec.length > 30;
const RETAR = 'Retar a un amigo';
let preparado = null;
/* el enlace se arma al llegar a la meta: compartir solo funciona pegado al toque, sin esperas */
export const armarReto = async () => {
  const b = $('retar');
  $('retl').hidden = true;
  b.hidden = !sePuedeRetar();
  preparado = null;
  if (b.hidden) return;
  texto(b, RETAR);
  b.disabled = true;
  try {
    const k = await cifrar(
      {
        v: 2,
        ...(sv.stage ? { id: EST.STAGES[sv.stage].id } : { id: 'hoy', d: +ST.id.match(/\d{8}/)[0] }),
        t: +EST.t.toFixed(3),
        n: sv.nom || '',
      },
      EST.rec,
    );
    preparado = { url: base() + '#reto=' + k, txt: `Te reto: hice ${fmt(EST.t)} en ${ST.name}. A ver si me ganas.` };
    b.disabled = false;
  } catch (e) {
    console.warn(e);
    b.hidden = true;
  }
};
$('retar').onclick = async () => {
  if (!preparado) return;
  const b = $('retar');
  if (coarse && navigator.share && !AFUERA) {
    try {
      return await navigator.share({ title: 'Rally Constanza', text: preparado.txt, url: preparado.url });
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(preparado.txt + ' ' + preparado.url);
    texto(b, 'Enlace copiado', RETAR);
  } catch (e) {
    // sin permiso para copiar: se enseña para copiarlo a mano
    $('retl').hidden = false;
    $('retl').value = preparado.url;
    $('retl').focus();
    $('retl').select();
  }
};
/* ── recibir ── */
const donde = (r) => STC[r.tr].name;
let llegado = null;
export const recibirReto = async () => {
  const m = /#reto=([\w.-]+)/.exec(location.hash);
  if (!m) return;
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
  const r = await descifrar(m[1]);
  if (EST.state !== 'menu') aparcar();
  llegado = r;
  $('rea').hidden = !r;
  $('ret').textContent = r ? 'Te retaron' : 'Enlace incompleto';
  $('rep1').textContent = r
    ? `${r.n} hizo ${fmt(r.t)} en ${r.tr ? donde(r) : 'el tramo de hoy'}. Su fantasma corre contigo.`
    : 'Este reto llegó cortado o dañado. Pide que te lo manden otra vez.';
  show('reto');
};
$('rea').onclick = () => {
  const r = llegado;
  if (!r) return;
  texto($('rea'), 'Preparando la pista…');
  setTimeout(() => {
    try {
      if (!r.tr) STC[0] = deHoy(r.d);
      sv.stage = r.tr;
      EST.mode = sv.modo = 'tt';
      save();
      EST.limpio = true; // el fantasma corrió con el clima normal del tramo
      preparar(r.tr);
      EST.reto = { t: r.t, n: r.n, rec: aGrabacion(r.u), pista: ST.id, id: () => ST.id };
      start('tt');
    } catch (e) {
      console.error(e);
      EST.reto = null;
      show('home');
    }
    texto($('rea'), 'Aceptar el reto');
  }, 40);
};
EST.alCuadro = armarReto;
addEventListener('hashchange', recibirReto);
