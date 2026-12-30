import * as T from 'three';
import { agachar, sfx } from '../audio/mezcla.js';
import { placeCam } from '../camara/camara.js';
import { animarPiloto, pil, volarPiloto } from '../camara/piloto.js';
import { vibrar } from '../entradas/vibrar.js';
import { qi } from '../fisica/base.js';
import { say } from '../interfaz/avisos.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { calm, clamp, floor, max, rr } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { vista } from '../render/golpe.js';
import { clod, nF, puff } from '../render/particulas.js';
import { montarM, soltarM } from '../vehiculos/modelo_moto.js';
import { moverVisor } from '../vehiculos/moto.js';
import { CB, cabeza } from '../vehiculos/rotura.js';

/* la moto en pantalla: caídas, visor y lo que ve el piloto */
/* en la vista del casco la cabeza no se dibuja, pero su sombra sí */
const NADA = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const verCabeza = (m, si) => {
  if (m.cabV === si) return;
  m.cabV = si;
  m.hd.children.forEach((o) => {
    o.mat0 = o.mat0 || o.material;
    o.material = si ? o.mat0 : NADA;
  });
};
export const motoEscena = (dt, cab) => {
  const viva = EST.state !== 'pause' && EST.state !== 'menu';
  verCabeza(EST.me, !cab);
  if ((EST.b.cae > 0 || EST.b.muerto) && EST.b.cv && !EST.b.cv.ya && viva) {
    EST.b.cv.ya = 1;
    const vi = EST.b.cv.vi,
      h = clamp(vi / 14, 0.3, 1);
    let n = EST.b.cv.n;
    n = n ? n.clone().applyQuaternion(qi.copy(EST.b.Q).conjugate()) : new T.Vector3(0, 0, -1);
    volarPiloto(EST.b, { n, vi: clamp(vi * 1.25, 12.5, 22) });
    pil.lim = EST.b.muerto ? 2.6 : 1.55;
    EST.me.torc = clamp((EST.me.torc || 0) + rr(0.5), -0.4, 0.4);
    EST.shake = max(EST.shake, h * 0.6);
    vibrar(h, 300);
    EST.golpeT = 8.95;
    sfx(vi > 9 ? 'choqueG' : 'choque', { v: 0.5 + h * 0.5, eco: 0.3 });
    sfx('golpe', { v: 0.6, r: 0.8 });
    sfx('sub', { v: h * 0.8 });
    if (EST.b.cv.tipo !== 'caida') sfx('chapa', { v: 0.5, r: 1.4, t: 0.06 });
    agachar(0.6);
    EST.animo = 1;
    puff(EST.b, 16, 1.4);
    for (let i = 0; i < 14; i++)
      clod.add(
        EST.b.x + rr(0.6),
        EST.b.y + 0.5,
        EST.b.z + rr(0.6),
        EST.b.vx * 0.3 + rr(6),
        2 + Math.random() * 4,
        EST.b.vz * 0.3 + rr(6),
        0.9,
        i % 2 ? sv.c1 : TH.road[0],
        0.06,
        0.04,
      );
    if (!EST.b.muerto) say(['¡Al suelo!', '¡Te caíste!', '¡Vuelo libre!'][floor(Math.random() * 3)], 1.4);
  }
  if (pil && pil.on === 1 && !(EST.b.cae > 0) && !EST.b.muerto) {
    pil.on = 0;
    pil.G.visible = false;
    pil.lim = 0;
    if (EST.state === 'run') {
      placeCam(1);
      say('¡Dale, sigue!', 0.9);
    }
  }
  EST.me.rider.visible = !(pil && pil.on);
  if (viva) {
    animarPiloto(dt * (EST.b.cae > 2.45 || (EST.fueraT > 0 && EST.fueraT < 0.6) ? 0.35 : 1));
    if (EST.b.air && !calm) CB.v.y += dt * 1.8;
    cabeza(dt, false);
    if (EST.b.pacaG) {
      sfx('golpe', { v: 0.5, r: 0.9 });
      EST.shake = max(EST.shake, 0.15);
      EST.b.pacaG = 0;
    }
  }
  moverVisor(EST.me, EST.b, viva ? dt : 0, cab);
  vista(dt);
  nF.value = 0;
  EST.rm.forEach((m, i) => {
    const q = EST.riv[i];
    if (!q || !m.moto) return;
    if (q.cae > 0 && !m.rag && m.root.visible) soltarM(m, q);
    else if (!(q.cae > 0) && m.rag) montarM(m);
  });
};
