import { CAJA, RPS, RR } from '../fisica/base.js';
import { sfx } from '../audio/mezcla.js';
import { cajaDe } from '../juego/normas.js';
import { keys } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, abs, clamp, coarse, max, min } from '../nucleo/mate.js';
import { vibrar } from './vibrar.js';

/* ═════════ LA PALANCA DEL MANUAL, EN EL CELULAR ═════════
   El gas va solo y el embrague lo pisa la mano al agarrar la palanca. Se arrastra a la marcha que se quiere y se suelta
   cuando la aguja de las revoluciones pasa por lo verde, que es lo que pide esa marcha a esa velocidad: al subir la aguja
   baja, al bajar sube. Clavarlo empuja; soltarlo a destiempo da el tirón. La cuenta la lleva fisica/carro.js. */
export const PLA = { on: false, x: 0, y: 0, g: 0, desde: 0, no: false, t: 0, ve: 0, racha: 0 };
/* dónde queda cada marcha en la H */
const SITIO = { 1: [-1, -1], 2: [-1, 1], 3: [0, -1], 4: [0, 1], 5: [1, -1], '-1': [1, 1] };
const ANCHO = [620, 520, 430, 360]; // cuántas rpm a cada lado valen como perfecto, según el nivel
export const conPalanca = () => coarse && cajaDe() === 'manual' && sv.plj;
const pide = (g) => (max(0, EST.b.v) / RR) * abs(CAJA[g + 1]) * (EST.b.rlx || 1) * RPS;
/* ¿entra? No se puede bajar si el motor se pasaría de vueltas, ni meter reversa andando */
const entra = (g) => (g < 0 ? EST.b.v < 2.5 : pide(g) < 7700);
const sitio = (g) => SITIO[g] || [0, 0];
export const agarra = (x, y) => {
  const g = EST.b.m.g || 1;
  Object.assign(PLA, {
    on: true,
    g,
    desde: g,
    x0: x,
    y0: y,
    no: false,
    frena: !!keys.brake || performance.now() - PLA.fr < 450,
  });
  [PLA.a, PLA.b] = sitio(g);
  PLA.x = PLA.a;
  PLA.y = PLA.b;
};
export const arrastra = (x, y) => {
  if (!PLA.on) return;
  const c = $('hpl').getBoundingClientRect(),
    px = clamp(PLA.a + (x - PLA.x0) / (c.width * 0.25), -1.25, 1.25),
    py = clamp(PLA.b + (y - PLA.y0) / (c.height * 0.27), -1.25, 1.25);
  PLA.x = px;
  PLA.y = py;
  // la marcha más cercana al dedo; en el medio todavía no es ninguna
  if (abs(py) < 0.35) return;
  const g = +Object.keys(SITIO).reduce((a, k) => {
    const d = (q) => Math.hypot(SITIO[q][0] - px, SITIO[q][1] - Math.sign(py));
    return d(k) < d(a) ? k : a;
  });
  if (g === PLA.g) return;
  PLA.g = g;
  PLA.no = !entra(g);
  vibrar(0.3, 30);
  sfx('palanca', { v: 0.25, r: 1.5, eco: 0 });
};
export const sueltaPal = () => {
  if (!PLA.on) return;
  PLA.on = false;
  if (!entra(PLA.g)) PLA.g = PLA.desde;
};
/* lo que recibe la física en cada paso */
export const palancaA = () =>
  conPalanca() ? { on: PLA.on && PLA.g !== PLA.desde && !PLA.no, g: PLA.g, w: ANCHO[sv.level] ?? 520 } : null;
const DICE = {
  perfecto: ['¡Perfecto!', '#9df07a'],
  bueno: ['Bien', '#fff3da'],
  pronto: ['Muy pronto', '#ffb27a'],
  tarde: ['Muy tarde', '#ffb27a'],
};
/* en cada cuadro */
let antes = '';
export const pintaPalanca = (dt) => {
  const si = conPalanca(),
    c = EST.b;
  document.body.dataset.pla = si ? 1 : 0;
  if (keys.brake) PLA.fr = performance.now();
  if (!si || !c) return ($('sin').hidden = true);
  if (PLA.on)
    PLA.q = 0; // recién cambiada no se sugiere otra
  else {
    // suelta: descansa en la marcha puesta
    const [a, b] = sitio(c.m.g || 1),
      k = min(1, dt * 18);
    PLA.x += (a - PLA.x) * k;
    PLA.y += (b - PLA.y) * k;
  }
  // la perilla corre por las canales: de lado solo por el medio
  const [cx] = sitio(PLA.g),
    dentro = abs(PLA.y) > 0.35,
    x = PLA.on && dentro ? cx : clamp(PLA.x, -1, 1),
    y = PLA.on && !dentro ? 0 : clamp(PLA.y, -1, 1);
  PLA.vx = (PLA.vx ?? x) + (x - (PLA.vx ?? x)) * min(1, dt * 26);
  PLA.vy = (PLA.vy ?? y) + (y - (PLA.vy ?? y)) * min(1, dt * 26);
  $('hpk').setAttribute('transform', `translate(${(84 + PLA.vx * 46).toFixed(1)} ${(66 + PLA.vy * 36).toFixed(1)})`);
  // qué marcha conviene
  const g = c.m.g,
    lista = !PLA.on && g > 0 && c.emb < 0.1 && (PLA.q = (PLA.q || 0) + dt) > 0.35,
    sug = !lista ? 0 : c.rpm > 5900 && g < 5 ? g + 1 : g > 1 && c.rpm < 2900 && pide(g - 1) < 6200 ? g - 1 : 0,
    k = [PLA.on ? PLA.g : g, sug, PLA.on, PLA.no].join();
  if (k !== antes) {
    antes = k;
    for (const n of $('hpl').querySelectorAll('text')) {
      const q = +n.dataset.g;
      n.setAttribute('class', q === (PLA.on ? PLA.g : g) ? (PLA.no ? 'no' : 'ya') : q === sug ? 'sug' : '');
    }
    $('hpl').classList.toggle('on', PLA.on);
  }
  // cómo salió el último cambio
  if (c.sinR) {
    const r = c.sinR;
    c.sinR = '';
    PLA.racha = r === 'perfecto' ? PLA.racha + 1 : 0;
    PLA.ve = 0.9;
    const [t, col] = DICE[r];
    $('sint').textContent = t + (PLA.racha > 1 ? ' ×' + PLA.racha : '');
    $('sin').style.setProperty('--c', col);
    if (r === 'perfecto') {
      sfx('perfecto', { v: 0.28, r: 1 + min(4, PLA.racha) * 0.06 });
      vibrar(0.5, 40);
    } else if (r !== 'bueno') vibrar(0.9, 110);
  }
  PLA.ve = max(0, PLA.ve - dt);
  const juega = PLA.on && PLA.g !== PLA.desde;
  $('sin').hidden = !(juega || PLA.ve > 0) || !!EST.panel;
  if (!juega) return;
  const R = pide(PLA.g),
    w = ANCHO[sv.level] ?? 520,
    u = (r) => clamp(r / 8000, 0, 1) * 100;
  $('sin').style.setProperty('--c', PLA.no ? '#ff6a4a' : '#fff3da');
  $('sint').textContent = PLA.no
    ? PLA.g < 0
      ? 'Detente para meter reversa'
      : 'Vas muy rápido para ' + PLA.g + '.ª'
    : PLA.g < 0
      ? 'Suelta: reversa'
      : `${PLA.g}.ª: suelta en lo verde`;
  const s = $('sin').style;
  s.setProperty('--x', u(c.rpm).toFixed(1) + '%');
  s.setProperty('--a', u(R - w).toFixed(1) + '%');
  s.setProperty('--b', (PLA.no || PLA.g < 0 ? 0 : u(R + w) - u(R - w)).toFixed(1) + '%');
};
