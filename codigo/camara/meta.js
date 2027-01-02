import { sfx } from '../audio/mezcla.js';
import { armarPiloto, dePie, pil } from './piloto.js';
import { MOD } from '../datos/vehiculos.js';
import { look } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, PI, calm, clamp, cos, floor, hypot, lerp, max, rr, sin, ss } from '../nucleo/mate.js';
import { ST, ground, obstacles, place, surf } from '../pistas/pista.js';
import { cam } from '../render/escena.js';
import { conf, dust, pt } from '../render/particulas.js';

/* ═════════ CINEMÁTICA DE META ═════════ paso bajo el arco, seguimiento y celebración en el techo */
export let cineT = -1;
export let cineFn = null;
let cineS = 0;
const CON = [0xe8431c, 0xf2a516, 0xf4efe2, 0x1f8a7d, 0x1d5fb8, 0xc92f5e];
const confeti = (x, y, z, n, vy, sp = 5) => {
  while (n-- > 0)
    conf.add(
      x + rr(0.6),
      y,
      z + rr(0.6),
      rr(sp * 2),
      vy * (0.5 + Math.random() * 0.8),
      rr(sp * 2),
      2.6 + Math.random() * 2,
      CON[(Math.random() * 6) | 0],
      0.12 + Math.random() * 0.08,
      0.11,
    );
};
export const cineIni = (tit, sub, fn) => {
  cineT = 0;
  cineS = 0;
  cineFn = fn;
  $('cine').hidden = false;
  $('ct').textContent = tit;
  $('cs').textContent = sub;
  $('cn').textContent = ST.name;
  $('hud').hidden = true;
  requestAnimationFrame(() => $('cine').classList.add('on'));
  for (const e of [-1, 1]) {
    const w = place(EST.FIN, e * 5.3);
    confeti(w.x, surf(EST.FIN, e * 5.3) + 4.6, w.z, calm ? 20 : 110, 5);
  }
};
export const cineOff = () => {
  if (cineT < 0) return;
  cineT = -1;
  $('cine').hidden = true;
  $('cine').classList.remove('on');
  if (pil) {
    pil.on = 0;
    pil.G.visible = false;
  }
};
export const cineSalta = () => {
  if (cineT > 0.6 && cineFn) {
    const f = cineFn;
    cineFn = null;
    f();
  }
};
/* desde qué ángulo se ve el carro sin un árbol en el medio. `a` y `b`: por dónde empieza y termina la toma */
const despeja = (a, b, D) => {
  const P = EST.b,
    cerca = obstacles.filter((o) => hypot(o.x - P.x, o.z - P.z) < D + 5),
    tapa = (q) => {
      const cx = P.x + sin(q) * D,
        cz = P.z + cos(q) * D;
      let n = 0;
      for (const o of cerca) {
        // las copas son más anchas que el tronco: cerca de la cámara se pide más aire
        if (hypot(o.x - cx, o.z - cz) < (o.rr || 0.3) + 2.3) n += 3;
        const t = clamp(((o.x - cx) * (P.x - cx) + (o.z - cz) * (P.z - cz)) / (D * D), 0, 0.72);
        if (hypot(o.x - lerp(cx, P.x, t), o.z - lerp(cz, P.z, t)) < (o.rr || 0.3) + 0.9) n += 2;
      }
      return n;
    };
  let mejor = 0,
    m = 1e9;
  for (const d of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 2.9]) {
    const n = tapa(a + d) + tapa((a + b) / 2 + d) + tapa(b + d) + Math.abs(d) * 0.4;
    if (n < m) {
      m = n;
      mejor = d;
    }
  }
  return mejor;
};
let giro1 = null,
  giro2 = 0;
export const cineLento = () => (cineT >= 0 && cineT < 1.9 && !calm ? 0.38 : 1);
export const cine = (dt) => {
  if (cineT < 0) return false;
  cineT += dt;
  EST.animo = 1;
  const quieto = EST.b.vel < 1.2;
  // humo de color y confeti en el arco
  if (cineT < 5 && Math.random() < dt * 26) {
    const e = Math.random() < 0.5 ? -1 : 1,
      w = place(EST.FIN + 1, e * 6.4);
    dust.add(
      w.x,
      surf(EST.FIN, e * 6) + 0.4,
      w.z,
      rr(1.2),
      1.6 + Math.random() * 1.6,
      rr(1.2),
      2.2,
      e > 0 ? sv.c1 : sv.c2,
      0.5,
      3.2,
    );
  }
  if (cineS < 1) giro1 = null;
  if (cineS < 1 && cineT > 1.9) cineS = 1;
  if (cineS < 2 && ((cineT > 3.4 && quieto) || cineT > 7.5)) {
    cineS = 2;
    cineT2 = 0;
    giro2 = despeja(EST.b.h + 0.62, EST.b.h + 0.1, 7);
    armarPiloto();
    pil.on = 2;
    pil.G.visible = true;
    sfx('perfecto', { v: 0.6, r: 1 });
  }
  if (cineS === 2) {
    cineT2 += dt;
    const h = EST.b.h,
      al = max(MOD[sv.mod].C[1], 1.39) + 0.03,
      w = pt(EST.b, 0, al, -0.2),
      cae = (1 - ss(0, 0.35, cineT2)) * 0.7;
    dePie(pil.p, w.x, w.y + cae, w.z, cineA + PI * 0, cineT2, 'fiesta');
    if (Math.random() < dt * (calm ? 6 : 55)) confeti(EST.b.x + rr(5), EST.b.y + 4.6, EST.b.z + rr(5), 2, 0.4, 1.2);
    if (cineT2 > 4.6) cineSalta();
  }
  // tomas
  if (cineS === 0) {
    const e = floor(EST.FIN) % 2 ? 1 : -1,
      w = place(EST.FIN + 13, e * 4.3);
    cam.position.set(w.x, surf(EST.FIN + 13, e * 4.3) + 0.62, w.z);
    look.set(EST.b.x, EST.b.y + 0.75, EST.b.z);
    cam.lookAt(look);
    const d = cam.position.distanceTo(look);
    EST.fov = clamp((2 * Math.atan(3.4 / max(d, 1)) * 180) / PI, 24, 62);
  } else if (cineS === 1) {
    if (giro1 == null) giro1 = despeja(EST.b.h + PI * 0.82, EST.b.h + PI * 0.82 - 0.85, 5.6);
    const u = cineT - 1.9,
      a = EST.b.h + PI * 0.82 + giro1 - Math.min(u, 2.5) * 0.34,
      D2 = 5.6;
    cam.position.set(
      EST.b.x + sin(a) * D2,
      max(EST.b.y + 1.45 + u * 0.22, ground(EST.b.x + sin(a) * D2, EST.b.z + cos(a) * D2, EST.b.i).y + 0.6),
      EST.b.z + cos(a) * D2,
    );
    look.set(EST.b.x, EST.b.y + 0.8, EST.b.z);
    cam.lookAt(look);
    cam.rotateZ(0.05);
    EST.fov = 44;
  } else {
    const a = EST.b.h + 0.62 + giro2 - (calm ? 0 : cineT2 * 0.13),
      D2 = 7.2 - 0.8 * ss(0, 4, cineT2);
    cineA = a;
    cam.position.set(
      EST.b.x + sin(a) * D2,
      max(EST.b.y + 0.75 + cineT2 * 0.12, ground(EST.b.x + sin(a) * D2, EST.b.z + cos(a) * D2, EST.b.i).y + 0.5),
      EST.b.z + cos(a) * D2,
    );
    look.set(
      EST.b.x + cos(a) * (innerWidth > 640 ? 0.9 : 0),
      EST.b.y + 1.72,
      EST.b.z - sin(a) * (innerWidth > 640 ? 0.9 : 0),
    );
    cam.lookAt(look);
    EST.fov = 46;
  }
  return true;
};
let cineT2 = 0;
let cineA = 0;
