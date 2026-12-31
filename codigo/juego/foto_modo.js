import { AFUERA } from '../interfaz/arrancar.js';
import { show } from '../interfaz/paneles.js';
import { fuera } from '../interfaz/cuadro.js';
import { look } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { $, PI, clamp, coarse, cos, max, min, sin } from '../nucleo/mate.js';
import { ST, ground } from '../pistas/pista.js';
import { R, cam } from '../render/escena.js';
import { dibujar } from '../render/postproceso.js';
import { size } from '../render/tamano.js';

/* ═════════ MODO FOTO ═════════ desde la pausa: el tiempo queda quieto y la cámara gira alrededor del vehículo */
const F = { a: 0.7, e: 0.2, d: 6, f: 42 };
export const abrirFoto = () => {
  EST.foto = F;
  F.a = 0.75;
  F.e = 0.16;
  F.d = EST.VEH ? 4.4 : 6;
  show('');
  fuera();
  $('hud').hidden = true;
  $('foto').hidden = false;
};
export const cerrarFoto = (panel = 'end') => {
  if (!EST.foto) return;
  EST.foto = null;
  $('foto').hidden = true;
  $('fov1').hidden = true;
  $('hud').hidden = false;
  if (panel) show(panel);
};
export const camFoto = () => {
  const b = EST.b,
    a = b.h + F.a,
    y0 = b.y + (EST.VEH ? 0.85 : 0.65),
    x = b.x + sin(a) * cos(F.e) * F.d,
    z = b.z + cos(a) * cos(F.e) * F.d;
  cam.position.set(x, max(y0 + sin(F.e) * F.d, ground(x, z, b.i).y + 0.25), z);
  look.set(b.x, y0, b.z);
  cam.lookAt(look);
  EST.fov = F.f;
};
const dedos = new Map();
let sep = 0;
const zona = $('foto');
zona.addEventListener('pointerdown', (e) => {
  if (e.target !== zona) return;
  zona.setPointerCapture(e.pointerId);
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  sep = 0;
});
zona.addEventListener('pointermove', (e) => {
  const p = dedos.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p[0],
    dy = e.clientY - p[1];
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size > 1) {
    const [q, r] = [...dedos.values()],
      s = Math.hypot(q[0] - r[0], q[1] - r[1]);
    if (sep) F.d = clamp((F.d * sep) / max(20, s), 2.6, 16);
    sep = s;
    return;
  }
  F.a = (F.a - dx * 0.006) % (2 * PI);
  F.e = clamp(F.e + dy * 0.005, -0.12, 1.35);
});
for (const n of ['pointerup', 'pointercancel']) zona.addEventListener(n, (e) => (dedos.delete(e.pointerId), (sep = 0)));
zona.addEventListener('wheel', (e) => (F.d = clamp(F.d * (1 + Math.sign(e.deltaY) * 0.08), 2.6, 16)), {
  passive: true,
});
let hecha = null;
/* la foto sale con más resolución que el juego y con el nombre del tramo abajo */
export const tomar = async () => {
  R.setPixelRatio(min(2.5, max(1.5, 1920 / innerWidth)));
  R.setSize(innerWidth, innerHeight, false);
  const L = R.domElement;
  if (EST.FX) EST.FX.size(L.width, L.height);
  dibujar();
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    w = (c.width = L.width),
    h = (c.height = L.height),
    k = min(w, h) / 100;
  g.drawImage(L, 0, 0);
  size();
  const v = g.createLinearGradient(0, h - 22 * k, 0, h);
  v.addColorStop(0, '#0b211d00');
  v.addColorStop(1, '#0b211dcc');
  g.fillStyle = v;
  g.fillRect(0, h - 22 * k, w, 22 * k);
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#fff3da';
  g.font = `italic 900 ${7 * k}px Kanit,Arial`;
  g.fillText('Rally ', 4 * k, h - 4.5 * k);
  const an = g.measureText('Rally ').width;
  g.fillStyle = '#ff7d1f';
  g.fillText('Constanza', 4 * k + an, h - 4.5 * k);
  g.textAlign = 'right';
  g.fillStyle = '#fff3da';
  g.font = `italic 700 ${4 * k}px Kanit,Arial`;
  g.fillText(ST.name, w - 4 * k, h - 4.5 * k);
  const b = await new Promise((s) => c.toBlob(s, 'image/jpeg', 0.92));
  hecha = new File([b], 'rally-constanza.jpg', { type: 'image/jpeg' });
  $('foi').src = c.toDataURL('image/jpeg', 0.92);
  $('fov1').hidden = false;
  $('fog').hidden = AFUERA;
  $('fot2').textContent = AFUERA
    ? coarse
      ? 'Deja el dedo sobre la foto para guardarla.'
      : 'Clic derecho sobre la foto para guardarla.'
    : '';
};
$('fot').onclick = abrirFoto;
$('fos').onclick = () => cerrarFoto();
$('fod').onclick = tomar;
$('foo').onclick = () => ($('fov1').hidden = true);
$('fog').onclick = async () => {
  if (coarse && navigator.canShare && navigator.canShare({ files: [hecha] })) {
    try {
      return await navigator.share({ files: [hecha] });
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(hecha);
  a.download = hecha.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
