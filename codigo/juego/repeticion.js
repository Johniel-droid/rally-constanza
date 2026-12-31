import * as T from 'three';
import { audio } from '../audio/mezcla.js';
import { cineOff } from '../camara/meta.js';
import { pil } from '../camara/piloto.js';
import { RPS, espejo, fresh } from '../fisica/base.js';
import { show } from '../interfaz/paneles.js';
import { golpear } from './golpes.js';
import { restaurar } from '../mundo/pacas.js';
import { look } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { $, PI, atan, clamp, floor, hypot, lerp, min, sin } from '../nucleo/mate.js';
import { Y, near, place } from '../pistas/pista.js';
import { borrarHuella } from '../render/clima.js';
import { anim, cam } from '../render/escena.js';
import { reparar } from '../vehiculos/taller.js';

const SU = [0.1, 0.1, 0.1, 0.1];
export const cuad = (L, q) => {
  const i = clamp(floor(q), 0, L.length - 2),
    a = L[i],
    c = L[i + 1],
    f = clamp(q - i, 0, 1),
    m = (k) => lerp(a[k], c[k], f),
    jump = hypot(c[0] - a[0], c[2] - a[2]) > 9,
    o = {
      P: new T.Vector3(jump ? a[0] : m(0), jump ? a[1] : m(1), jump ? a[2] : m(2)),
      Q: new T.Quaternion(a[3], a[4], a[5], a[6]).slerp(new T.Quaternion(c[3], c[4], c[5], c[6]), jump ? 0 : f),
      V: new T.Vector3((c[0] - a[0]) * 10, (c[1] - a[1]) * 10, (c[2] - a[2]) * 10),
      giro: m(7),
      gasE: m(10),
      fre: a[11],
      slip: m(13),
      ry: SU.map(() => m(14)),
      air: !!a[15],
      sus: SU.map(() => m(16)),
      dn: { tot: 0, dir: 0 },
      m: null,
      i: 0,
      cd: 0,
      modo: 'auto',
      pen: 0,
    };
  if (jump) o.V.set(0, 0, 0);
  o.m = { we: m(12) / RPS, g: a[9], om: 0, on: true, lim: 0 };
  espejo(o);
  return o;
};
export const repetir = () => {
  cineOff();
  if (pil) {
    pil.on = 0;
    pil.G.visible = false;
  }
  EST.state = 'replay';
  EST.rp = 0;
  EST.gi2 = 0;
  EST.rcS = -99;
  EST.rc0 = null;
  show('');
  $('rep').hidden = false;
  restaurar();
  [EST.me, ...EST.rm].forEach(reparar);
  borrarHuella();
  audio();
};
export const verRep = (dt) => {
  EST.rp += dt * 10;
  if (EST.rp >= EST.rec.length - 2) {
    salirRep();
    return;
  }
  const q = cuad(EST.rec, EST.rp),
    n = near(q.x, q.z);
  q.i = n.i;
  q.s = n.s;
  q.d = n.d;
  EST.b = q;
  while (EST.gi2 < EST.gol.length && EST.gol[EST.gi2].t <= EST.rp) {
    if (EST.gol[EST.gi2].rep) {
      reparar(EST.me);
      EST.gi2++;
      continue;
    }
    const g = EST.gol[EST.gi2++],
      c = g.k < 0 ? EST.b : cuad(EST.rrec[g.k], EST.rp);
    c.golpes = [
      { p: g.p.clone().setY(g.p.y), n: g.n, sev: g.sev, vi: g.vi, tipo: g.tipo, rueda: g.rueda, fuera: g.fuera },
    ];
    golpear(c, g.k < 0 ? EST.me : EST.rm[g.k], g.k < 0 ? -2 : g.k);
  }
  if (EST.rc0 === null || n.s > EST.rcS + (EST.rc0.air ? 18 : 11) || n.s < EST.rcS - 85) {
    const k = floor(n.s / 64),
      e = k % 2 ? 1 : -1,
      aer = k % 3 === 2;
    EST.rcS = min(EST.N - 4, n.s + (aer ? 32 : 40));
    const w = place(EST.rcS, aer ? e * 3 : e * 6.4);
    EST.rc0 = { x: w.x, z: w.z, y: Y(w.x, w.z) + (aer ? 9 : 1.5 + (k % 5) * 0.4), air: aer };
    EST.fov = 34;
  }
  cam.position.set(EST.rc0.x + (EST.rc0.air ? sin(anim.value * 0.3) * 2 : 0), EST.rc0.y, EST.rc0.z);
  look.set(q.x, q.y + 0.7, q.z);
  cam.lookAt(look);
  cam.rotateZ(sin(anim.value * 1.3) * 0.006);
  const ds = cam.position.distanceTo(look);
  EST.fov += (clamp((2 * atan(3.6 / ds) * 180) / PI, 13, 64) - EST.fov) * min(1, 5 * dt);
  EST.camH = q.h;
};
export const salirRep = () => {
  $('rep').hidden = true;
  EST.state = 'done';
  EST.b = fresh(EST.FIN + 20, 0);
  EST.rc0 = null;
  show('end');
};
$('rx').onclick = salirRep;
$('replay').onclick = repetir;
