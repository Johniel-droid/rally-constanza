import { audio } from '../audio/mezcla.js';
import { CH, habla, hablando, hablar, mudo, puedeHablar, sinVoz } from '../audio/charla.js';
import { ESTILOS, GRUPOS, resumen } from '../datos/normas.js';
import { STC, deHoy } from '../datos/tramos.js';
import { MOD } from '../datos/vehiculos.js';
import { AFUERA, textoGo } from './arrancar.js';
import { show } from './paneles.js';
import {
  FRASES,
  armada,
  di,
  empuja,
  entra,
  listo,
  listos,
  ponRegla,
  reglas,
  revisaPista,
  sinEsperar,
} from '../juego/duelo.js';
import { DU, amigo, campeon, enSala, hayOtro, nombre, porPuntos, presentes, tabla, vivo, yo } from '../juego/mesa.js';
import { CAJAS } from './caja.js';
import { filaRegla, marcaReglas } from './opciones.js';
import { pintaFin } from '../juego/duelo_fin.js';
import { claveP } from '../juego/garaje.js';
import { aparcar } from '../juego/pausa.js';
import { preparar } from '../juego/preparar.js';
import { start } from '../juego/salida.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, coarse } from '../nucleo/mate.js';
import { MAXIMO, claveBuena, claveNueva } from '../red/sala.js';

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
    g = h ? null : DU.cfg;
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
        const h0 = deHoy(g.dia);
        if (STC[0].id !== h0.id) {
          STC[0] = h0;
          if (!g.tr) EST.pistaT = -1;
        }
        sv.stage = g.tr;
      }
      EST.mode = 'amigo';
      // si solo cambió una regla que no toca el camino, no se arma de nuevo
      if (EST.pistaK !== claveP() || EST.pistaT !== sv.stage) preparar(sv.stage);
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
const vehiculo = (a) => MOD[a.mod].n + ', ' + CAJAS[cajaSala(a)][0].toLowerCase();
/* la caja con que va a correr cada uno: la de la sala o la suya */
const cajaSala = (a) => (EST.norma && EST.norma.caja !== 'libre' ? EST.norma.caja : a.caja);
/* las reglas en palabras cortas; las que acaban de cambiar salen marcadas */
const pintaReglas = () => {
  const r = EST.norma,
    h = DU.sala.anfitrion,
    otros = DU.otros.length > 1 ? 'Los demás' : h ? (hayOtro() ? nombre(DU.otros[0].yo) : 'Tu amigo') : sv.nom || 'Tú',
    l = r ? resumen(r, [h ? sv.nom || 'Tú' : nombre(DU.sala.jefe), otros]) : [];
  $('sare').hidden = !l.length;
  const v = JSON.stringify([l, DU.nuevas]);
  if ($('sare').dataset.v === v) return;
  $('sare').dataset.v = v;
  $('sare').replaceChildren(
    ...l.map(([k, t]) => {
      const li = document.createElement('li');
      li.textContent = t;
      if (k.split(' ').some((q) => DU.nuevas.includes(q))) li.className = 'nueva';
      return li;
    }),
  );
};
const nodo = (t, x, c) => {
  const e = document.createElement(t);
  if (x != null) e.textContent = x;
  if (c) e.className = c;
  return e;
};
/* una línea por persona: nombre, carro (o lo que acaba de decir) y si está lista. Quien manda puede sacar a alguien */
let sacar = 0; // a quién se le tocó «sacar» una vez; hace falta tocar dos
const dicho = {};
const fila = ({ y, n, det, est, ok, manda, saca, mi, ha }) => {
  const li = nodo('li', null, (ok ? 'ya' : '') + (ha ? ' habla' : '')),
    b = nodo('b', n);
  if (manda) b.append(nodo('small', 'Manda'));
  if (mi) b.append(nodo('small', 'Micrófono', 'mic'));
  li.append(b, nodo('span', dicho[y] || det, dicho[y] ? 'dice' : ''), nodo('i', est));
  if (saca) {
    const x = nodo('button', sacar === y ? 'Sacar' : '✕', sacar === y ? 'seguro' : '');
    x.setAttribute('aria-label', 'Sacar de la sala a ' + n);
    x.onclick = () => {
      if (sacar === y) {
        sacar = 0;
        DU.sala.echa(y);
      } else {
        sacar = y;
        setTimeout(() => {
          if (sacar === y) sacar = 0;
          pintaSala();
        }, 3000);
      }
      pintaSala();
    };
    li.append(x);
  }
  if (mi && y !== yo()) {
    const x = nodo('button', CH.mudos.has(y) ? 'Oír' : 'Callar', 'voz');
    x.setAttribute('aria-label', (CH.mudos.has(y) ? 'Volver a oír a ' : 'Dejar de oír a ') + n);
    x.onclick = () => mudo(y);
    li.append(x);
  }
  return li;
};
const pintaGente = (l) => {
  const v = JSON.stringify([l, l.map((q) => dicho[q.y]), sacar, [...CH.mudos]]);
  if ($('saga').dataset.v === v) return; // no se rehace si no cambió: se perdería un toque a medias
  $('saga').dataset.v = v;
  $('saga').replaceChildren(...l.map(fila));
};
const lista = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);
const pintaMarcador = () => {
  const t = tabla(),
    c = campeon(),
    p = porPuntos();
  $('sama').hidden = !DU.mar.k;
  $('sama').textContent =
    (c ? (c === yo() ? 'Ganaste la serie. ' : nombre(c) + ' ganó la serie. ') : p ? 'Puntos: ' : 'Ganadas: ') +
    t.map(([y, g, x]) => (y === yo() ? 'tú' : nombre(y)) + ' ' + (p ? x : g)).join(', ') +
    '.';
};
/* el micrófono: un botón aquí y otro en la pista. Lo que dice al lado es lo que está pasando de verdad */
const pintaVoz = (hay) => {
  const si = hay && puedeHablar(),
    l = si && CH.on ? sinVoz().map((q) => nombre(q.yo)) : [];
  $('savo').hidden = !si;
  $('charla').hidden = !si || EST.panel === 'sala' || EST.panel === 'reglas' || !$('cine').hidden;
  for (const k of ['mic', 'samic']) $(k).setAttribute('aria-pressed', CH.on);
  $('mic').setAttribute('aria-label', CH.on ? 'Apagar el micrófono' : 'Encender el micrófono');
  $('samic').querySelector('span').textContent = CH.pidiendo ? 'Espera…' : CH.on ? 'Apagar micrófono' : 'Hablar';
  $('savn').textContent =
    CH.nota ||
    (l.length
      ? `Con ${lista(l)} no hay conexión directa todavía, y sin ella no se oye la voz. Pasa en algunas redes de celular.`
      : CH.on
        ? 'Te están oyendo. En carrera se apaga con el botón del micrófono' + (coarse ? '.' : ' o con la tecla M.')
        : 'Tu micrófono está apagado.');
};
const pintaHabla = () => {
  $('mic').style.setProperty('--n', CH.on ? CH.yo.toFixed(2) : 0);
  const t = CH.nota && EST.panel !== 'sala' ? CH.nota : hablando().join(', ');
  if ($('quien').textContent !== t) $('quien').textContent = t;
};
CH.cambia = () => {
  if (!enSala()) return ($('charla').hidden = true);
  if (EST.panel === 'sala') pintaSala();
  else pintaVoz(hayOtro());
  pintaHabla();
};
setInterval(() => {
  if (enSala()) (pintaVoz(hayOtro()), pintaHabla());
  else if (!$('charla').hidden) $('charla').hidden = true;
}, 400);
for (const k of ['mic', 'samic']) $(k).onclick = () => hablar();
let creada = 0,
  invita = false;
export const pintaSala = () => {
  if (!enSala()) return;
  const s = DU.sala,
    h = s.anfitrion,
    gente = presentes(),
    hay = gente.length > 0,
    k = DU.n + 1,
    listoYo = DU.lis === k,
    { van, faltan } = listos(),
    corre = DU.sal && DU.sal.n === DU.n && DU.cor === DU.n && EST.state === 'menu' && s.ahora() < DU.sal.T,
    otra = DU.sal && gente.some((q) => q.cor === DU.n && DU.sal.q.includes(q.yo) && !DU.fines[q.yo] && DU.n > 0),
    st = h ? EST.STAGES[sv.stage] : DU.cfg ? STC[DU.cfg.tr] : null,
    igual = gente.some((q) => q.igual),
    tarde = performance.now() - creada > 9000,
    nj = nombre(s.jefe);
  document.body.dataset.sala = h ? 'casa' : 'visita';
  $('salk').value = enlace();
  $('saen').hidden = hay ? !invita || DU.otros.length >= MAXIMO - 1 : !h;
  $('sainv').hidden = !hay || DU.otros.length >= MAXIMO - 1;
  $('sainv').setAttribute('aria-expanded', invita);
  $('sapi').textContent = st ? (h ? '' : nj + ' eligió ') + st.name + '.' : '';
  pintaReglas();
  $('sacb').hidden = $('sarb').hidden = !h;
  pintaGente([
    {
      y: yo(),
      n: sv.nom || 'Tú',
      det: vehiculo(sv),
      est: listoYo ? 'Listo' : 'Falta',
      ok: listoYo,
      manda: h && hay,
      mi: CH.on,
      ha: CH.on && CH.yo > 0.07,
    },
    ...DU.otros.map((q) => ({
      y: q.yo,
      n: nombre(q.yo),
      det: vehiculo(q.as),
      est: !vivo(q)
        ? 'Sin señal'
        : !q.igual
          ? 'Otra versión'
          : van.includes(q)
            ? 'Listo'
            : q.cor === DU.n && DU.n && !DU.fines[q.yo] && DU.sal && DU.sal.q.includes(q.yo)
              ? 'En pista'
              : q.px !== DU.c
                ? 'Preparando la pista'
                : 'Falta',
      ok: van.includes(q),
      manda: q.yo === s.jefe,
      saca: h,
      mi: q.mi,
      ha: habla(q.yo),
    })),
  ]);
  $('saga').hidden = !DU.otros.length;
  if (EST.panel === 'sala' && !sv.nom) $('sanl').hidden = false;
  pintaMarcador();
  pintaVoz(hay);
  $('safr').hidden = !hay;
  $('saq').textContent = DU.echado
    ? 'Te sacaron de esta sala.'
    : DU.llena
      ? `Esta sala ya tiene ${MAXIMO} personas. Pide un enlace nuevo.`
      : corre
        ? '¡Arrancan ya!'
        : hay && !igual
          ? 'Tienen versiones distintas del juego. Recarguen la página todos.'
          : hay
            ? armando || DU.px !== DU.c
              ? 'Preparando la pista…'
              : otra
                ? 'Hay una carrera en marcha. Tú entras en la próxima.'
                : listoYo && faltan.length
                  ? 'Falta que ' +
                    lista(faltan.map((q) => nombre(q.yo))) +
                    (faltan.length > 1 ? ' digan' : ' diga') +
                    ' listo.'
                  : DU.nuevas.length
                    ? nj + ' cambió las reglas. Míralas y di listo.'
                    : 'Cuando todos digan listo, arranca la cuenta.'
            : !s.enlinea
              ? tarde
                ? 'No hay conexión con la sala. Revisa tu internet; sigo intentando.'
                : 'Conectando…'
              : h
                ? `Mándales este enlace a tus amigos, hasta ${MAXIMO - 1}, y deja esta página abierta.`
                : tarde
                  ? 'Tu amigo no aparece. Dile que abra la página donde creó la sala.'
                  : 'Buscando a tu amigo…';
  const m = $('sali');
  m.hidden = !hay || !igual || DU.echado;
  m.disabled = !hay || armando || DU.px !== DU.c || corre;
  m.firstElementChild.textContent = listoYo ? 'Listo. Toca para cancelar' : 'Estoy listo';
  m.classList.toggle('main', !listoYo);
  // quien manda puede salir con los que ya están, sin esperar a quien no contesta
  $('saya').hidden = !(h && listoYo && van.length && faltan.length) || corre;
  $('saya').firstElementChild.textContent =
    'Arrancar sin ' + (faltan.length === 1 ? nombre(faltan[0].yo) : 'los que faltan');
  if (EST.panel === 'end' && amigo() && !EST.abierto) pintaFin();
};
$('saya').onclick = sinEsperar;
/* sin nombre nadie sabe quién es quién: se pide ahí mismo, una sola vez */
$('sanm').onchange = () => {
  $('nom').value = $('sanm').value;
  $('nom').dispatchEvent(new Event('input'));
  $('nom').dispatchEvent(new Event('change'));
  $('sanl').hidden = !!sv.nom;
  empuja();
  pintaSala();
};
$('sainv').onclick = () => {
  invita = !invita;
  pintaSala();
};
/* ── frases rápidas ── */
let avT = 0;
const asoma = (t) => {
  $('dicho').textContent = t;
  $('dicho').hidden = false;
  clearTimeout(avT);
  avT = setTimeout(() => ($('dicho').hidden = true), 3200);
};
const suena = (y, t) => {
  dicho[y] = t;
  setTimeout(() => {
    if (dicho[y] !== t) return;
    delete dicho[y];
    if (EST.panel === 'sala') pintaSala();
  }, 5000);
  if (EST.panel === 'sala') pintaSala();
};
DU.dicen = (y, t) => {
  suena(y, t);
  if (EST.panel !== 'sala') asoma(nombre(y) + ': ' + t);
};
for (const c of ['safr', 'enfr'])
  $(c).append(
    ...FRASES.map((t, i) => {
      const b = nodo('button', t);
      b.onclick = () => {
        if (!di(i)) return;
        suena(yo(), t);
        b.classList.add('ya');
        setTimeout(() => b.classList.remove('ya'), 1200);
      };
      return b;
    }),
  );
DU.alMandar = (soy) => {
  recuerda(soy ? DU.sala.clave : null);
  if (soy && EST.mode === 'amigo') asoma('Ahora mandas tú en la sala');
};
DU.avisa = () => {
  if (!enSala()) return;
  armaPista();
  if (EST.panel === 'sala' || EST.panel === 'end') pintaSala();
};
DU.larga = () => {
  if (EST.state === 'replay') $('rep').hidden = true;
  $('mirar').hidden = true;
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
  navigator.share({ title: 'Go Rally', text: 'Te reto a una carrera', url: $('salk').value }).catch(() => {});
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
$('saaj').onclick = () => show('ajustes');
/* ── las reglas, para quien creó la sala ── */
const boton = (t, f) => {
  const b = document.createElement('button');
  b.textContent = t;
  b.onclick = f;
  return b;
};
const marca = () => {
  const r = reglas();
  marcaReglas($('regg'), r);
  [...$('rege').querySelectorAll('button')].forEach((b, i) =>
    b.setAttribute(
      'aria-pressed',
      Object.entries(ESTILOS[i][1]).every(([k, v]) => r[k] === v),
    ),
  );
};
const pon = (o, txt) => {
  ponRegla(o);
  $('regd').textContent = txt;
  marca();
};
$('rege').append(
  ...ESTILOS.map(([n, o]) =>
    boton(n, () =>
      pon(
        o,
        resumen({ ...reglas(), clima: 'tramo', serie: '0', sig: 'misma', vent: '0', ...o }, [])
          .map((q) => q[1])
          .join(' · '),
      ),
    ),
  ),
);
$('regg').replaceChildren(
  ...GRUPOS.map(([n, l]) => {
    const s = document.createElement('section');
    s.setAttribute('aria-label', n);
    s.append(...l.map((q) => filaRegla(q, (k, v, que) => pon({ [k]: v }, que))));
    return s;
  }),
);
/* una pestaña por grupo: así caben sin deslizar */
const ficha = (i) => {
  [...$('regg').children].forEach((s, j) => (s.hidden = i !== j));
  [...$('regt').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j));
};
$('regt').append(
  ...GRUPOS.map(([n], i) =>
    boton(n, () => {
      ficha(i);
      $('regd').textContent = '';
    }),
  ),
);
ficha(0);
$('sarb').onclick = () => {
  DU.lis = 0;
  $('regd').textContent = 'Valen para todos. Los demás las ven antes de decir listo.';
  marca();
  show('reglas');
};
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
