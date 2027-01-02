import * as T from 'three';
import { armarPiloto, dePie, pil } from './piloto.js';
import { look } from '../nucleo/entradas.js';
import { EST } from '../nucleo/estado.js';
import { cos, max, min, sin } from '../nucleo/mate.js';
import { ground } from '../pistas/pista.js';
import { cam } from '../render/escena.js';

/* el piloto de pie al lado de su carro, mientras se viste en el garaje */
export const posando = () => {
  const si = EST.panel === 'garage' && EST.hojaG === 'piloto' && !!EST.b;
  if (!si && pil && pil.pose) {
    pil.pose = 0;
    pil.on = 0;
    pil.G.visible = false;
    if (EST.me) EST.me.casco.visible = true;
  }
  return si;
};
/* lo viste de nuevo con lo que se acaba de escoger */
export const pararPiloto = () => {
  if (!EST.b || EST.state !== 'menu') return;
  const t = pil && pil.pose ? pil.t : 0;
  armarPiloto();
  pil.pose = 1;
  pil.t = t;
};
/* el interior, visto desde adentro mientras se arma. Según lo que se cambie se mira al tablero o a las butacas */
const _v = new T.Vector3();
let giraI = 0;
let seat = 0;
export const mirandoInterior = () =>
  EST.state === 'menu' && EST.panel === 'garage' && EST.hojaG === 'interior' && !!EST.me;
export const mirarInterior = (dt) => {
  const ancho = innerWidth > 640,
    at = mirarInterior.atras() ? 1 : 0;
  giraI += dt;
  seat += (at - seat) * (1 - Math.exp(-dt * 5));
  const k = seat < 0.5 ? 0 : 1,
    m = 0.03 * sin(giraI * 0.5),
    q = (x, y, z) => EST.me.In.localToWorld(_v.set(x, y, z));
  // el panel tapa la izquierda en pantallas anchas y la parte de abajo en el celular parado: se corre la mirada
  if (k) {
    cam.position.copy(q(-0.02 + m, 1.19, 0.5));
    look.copy(q(ancho ? -0.34 : 0, ancho ? 0.82 : 0.56, -0.6));
  } else {
    cam.position.copy(q(ancho ? -0.16 + m : 0.02 + m, 1.17, -0.38));
    look.copy(q(ancho ? 0.86 : 0.16, ancho ? 0.84 : 0.66, 0.6));
  }
  cam.lookAt(look);
  EST.fov = ancho ? 62 : 82;
  for (const o of EST.me.manos) o.G.visible = o.br.visible = false;
};
mirarInterior.atras = () => false;
let gira = 0;
export const posar = (dt) => {
  if (!pil || !pil.pose) pararPiloto();
  pil.on = 1;
  pil.G.visible = true;
  EST.me.casco.visible = false; // se bajó del carro
  pil.t += dt;
  gira += dt * 0.35;
  const b = EST.b,
    h = b.h,
    // a la izquierda del frente, mirando hacia afuera
    x = b.x + cos(h) * 1.55 + sin(h) * 1.5,
    z = b.z - sin(h) * 1.55 + cos(h) * 1.5,
    y = ground(x, z, b.i).y,
    ancho = innerWidth > 640,
    a = h + 0.5,
    D = ancho ? 2.75 : 3.5,
    cx = x + sin(a) * D,
    cz = z + cos(a) * D;
  // se gira despacio para que se vea todo, y se queda más rato de frente
  dePie(pil.p, x, y, z, a + 0.9 * sin(gira) + 0.25, pil.t, 'garaje');
  cam.position.set(cx, max(y + 1.35, ground(cx, cz, b.i).y + 0.5), cz);
  // el panel tapa la izquierda en pantallas anchas y la parte de abajo en el celular parado
  const k = ancho ? min(0.95, 0.5 * cam.aspect) : 0;
  look.set(x - cos(a) * k, y + (ancho ? 0.98 : 0.35), z + sin(a) * k);
  cam.lookAt(look);
  EST.fov = ancho ? 46 : 50;
};
