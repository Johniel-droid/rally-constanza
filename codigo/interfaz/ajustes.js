import { sesion } from '../audio/encender.js';
import { mezclar, sfx } from '../audio/mezcla.js';
import { hablar } from '../audio/voz.js';
import { CN, camara } from '../camara/cambiar.js';
import { cineSalta } from '../camara/meta.js';
import { CV, VOL } from '../datos/ajustes.js';
import { GN, GUIA, LV } from '../datos/reglas.js';
import { CLIMAS } from '../datos/climas.js';
import { NORMAS, limpiaNormas } from '../datos/normas.js';
import { filaRegla, marcaReglas } from './opciones.js';
import { show } from './paneles.js';
import { pestanas } from './pestanas.js';
import { elegirNotas } from '../pistas/notas.js';
import { inicio } from '../juego/pausa.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $ } from '../nucleo/mate.js';
import { calidad, medir, nivel } from '../render/calidad.js';
import { BAJO, nombreGpu } from '../render/equipo.js';

EST.camM = (sv.cam | 0) % 4;
$('cam').onclick = $('cmo').onclick = camara;
$('cmo').firstElementChild.textContent = CN[EST.camM];
Object.assign(CV, sv.cv || {});
[
  ['dist', 'Distancia', 0.65, 1.6],
  ['alt', 'Altura', 0.6, 1.7],
  ['fov', 'Campo de visión', 0.85, 1.2],
  ['vib', 'Vibración', 0, 1],
].forEach(([k, n, a, z]) => {
  const l = document.createElement('label'),
    i = document.createElement('input');
  l.textContent = n;
  l.htmlFor = i.id = 'c-' + k;
  i.type = 'range';
  i.min = a;
  i.max = z;
  i.step = 0.05;
  i.value = CV[k];
  i.oninput = () => {
    CV[k] = +i.value;
    sv.cv = { ...CV };
    save();
  };
  $('cvs').append(l, i);
});
$('crs').onclick = () => {
  Object.assign(CV, { dist: 1, alt: 1, vib: 0.5, fov: 1 });
  sv.cv = { ...CV };
  save();
  for (const k in CV) $('c-' + k).value = CV[k];
};
const sD = () => ($('dan').firstElementChild.textContent = sv.dano === 'real' ? 'Reales' : 'Suaves');
sD();
$('dan').onclick = () => {
  sv.dano = sv.dano === 'real' ? 'suave' : 'real';
  save();
  sD();
};
const sJ = () => ($('laj').firstElementChild.textContent = sv.lar ? 'Sí' : 'No');
sJ();
$('laj').onclick = () => {
  sv.lar = !sv.lar;
  save();
  sJ();
};
const NIV = ['Alta', 'Media', 'Fluida', 'Ligera', 'Mínima', 'Máxima'];
const sG = () => {
  const g = nombreGpu();
  $('cal').firstElementChild.textContent = sv.cal == null ? 'Automática' : NIV[sv.cal];
  $('calq').textContent =
    sv.cal == null
      ? 'Se elige sola. Ahora: ' + NIV[Math.max(0, nivel())] + (g ? ', para tu ' + g : '')
      : 'Fija: no se ajusta si va lento' +
        (BAJO && nivel() !== 3 && nivel() !== 4 ? '. Recarga la página para verla completa' : '');
};
sG();
EST.alAjustes = sG;
$('cal').onclick = () => {
  // Automática, Máxima, Alta … Mínima y otra vez Automática, que vuelve a medir
  sv.cal = sv.cal == null ? 5 : sv.cal === 5 ? 0 : sv.cal >= 4 ? null : sv.cal + 1;
  save();
  if (sv.cal == null) medir(true);
  else calidad(sv.cal);
  sG();
};
const sA = () => ($('gui').firstElementChild.textContent = GN[sv.guia ?? 0]);
sA();
$('gui').onclick = () => {
  sv.guia = ((sv.guia ?? 0) + 1) % 3;
  save();
  sA();
  if (!EST.reg) EST.b.guia = GUIA[sv.guia];
};
$('lvl').onclick = () => {
  sv.level = (sv.level + 1) % LV.length;
  save();
  $('lvl').firstElementChild.textContent = LV[sv.level];
};
$('lvl').firstElementChild.textContent = LV[sv.level];
/* sí o no, uno por fila */
const conmuta = (id, k, alCambiar) => {
  const pin = () => {
    $(id).firstElementChild.textContent = sv[k] ? 'Sí' : 'No';
    $(id).setAttribute('aria-pressed', !!sv[k]);
  };
  $(id).onclick = () => {
    sv[k] = !sv[k];
    save();
    pin();
    if (alCambiar) alCambiar();
  };
  pin();
};
conmuta('avc', 'avc', elegirNotas);
conmuta('avr', 'avr', elegirNotas);
conmuta('avp', 'avp', elegirNotas);
conmuta('avv', 'avv');
conmuta('coa', 'coach');
conmuta('esb', 'esp');
conmuta('nob', 'noms');
const verFps = () => ($('fps').hidden = !sv.fps);
conmuta('fpb', 'fps', verFps);
verFps();
/* ── clima, en Contrarreloj y Carrera; y las dos opciones del Rally completo ── */
const vuelta = (id, k, l, al) => {
  const p = () => ($(id).firstElementChild.textContent = l.find((q) => q[0] === sv[k])[1]);
  $(id).onclick = () => {
    sv[k] = l[(l.findIndex((q) => q[0] === sv[k]) + 1) % l.length][0];
    p();
    save();
    if (al) al();
  };
  p();
};
vuelta('clb', 'clima', CLIMAS);
vuelta('rda', 'rada', [
  [true, 'Pasa'],
  [false, 'Se borra'],
]);
vuelta('rcl', 'racl', [
  ['cambia', 'Cambiante'],
  ['tramo', 'Normal'],
]);
/* ── cómo se repara, fuera de las salas ── */
const reparo = () => limpiaNormas(sv.rep);
$('repg').append(
  ...NORMAS.filter((q) => q[0].startsWith('rep')).map((q) =>
    filaRegla(q, (k, v, que) => {
      const x = { ...reparo(), [k]: v };
      sv.rep = { repa: x.repa, repn: x.repn, repf: x.repf };
      save();
      marcaReglas($('repg'), reparo());
      $('repd').textContent = que;
    }),
  ),
);
marcaReglas($('repg'), reparo());
/* ── las pestañas ── y volver a donde se abrió: el menú, la sala o la pausa */
export const hojaAjustes = pestanas('ajt', 'ajustes', (k) => {
  if (EST.panel === 'ajustes') EST.hoja = k;
});
$('eaj').onclick = () => show('ajustes');
$('ajv').onclick = () => (EST.state === 'pause' || EST.abierto ? show('end') : inicio());
const sT = () => {
  $('mute').firstElementChild.textContent = EST.sound ? 'Silenciar todo' : 'Activar sonido';
  mezclar();
};
sT();
$('mute').onclick = () => {
  EST.sound = sv.snd = !EST.sound;
  save();
  sesion();
  sT();
};
[
  ['motor', 'Motor'],
  ['efectos', 'Efectos'],
  ['ambiente', 'Ambiente'],
  ['musica', 'Música'],
  ['voz', 'Copiloto'],
  ['amigos', 'Voz de amigos'],
].forEach(([k, n]) => {
  const l = document.createElement('label'),
    i = document.createElement('input');
  l.textContent = n;
  l.htmlFor = i.id = 'v-' + k;
  i.type = 'range';
  i.min = 0;
  i.max = 1;
  i.step = 0.05;
  i.value = VOL[k];
  i.oninput = () => {
    VOL[k] = +i.value;
    sv.vol = { ...VOL };
    save();
    mezclar();
  };
  i.onchange = () => {
    if (k === 'motor') {
      sfx('pop0', { v: 0.6, bus: 'motor' });
    } else if (k === 'efectos') sfx('golpe');
    else if (k === 'ambiente') sfx('cencerro', { bus: 'ambiente', v: 0.6 });
    else if (k === 'voz') hablar('Izquierda 3');
  };
  $('vols').append(l, i);
});
addEventListener('pointerdown', () => {
  if (EST.state === 'done' && !EST.panel) cineSalta();
});
addEventListener(
  'click',
  (e) => {
    if (e.target.closest && e.target.closest('button') && EST.panel) sfx('clic', { v: 0.6, eco: 0 });
  },
  true,
);
$('gar').onclick = () => show('garage');
document.querySelectorAll('[data-home]').forEach((q) => (q.onclick = inicio));
