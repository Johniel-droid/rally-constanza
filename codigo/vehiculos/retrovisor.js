import * as T from 'three';
import { EST } from '../nucleo/estado.js';
import { PI, abs, calm, coarse, sin } from '../nucleo/mate.js';
import { cal, ver } from '../render/calidad.js';
import { R, S, anim } from '../render/escena.js';
import { comun } from '../render/recursos.js';

/* ═════════ RETROVISORES ═════════
   Lo que viene detrás se dibuja aparte, pequeño y uno de cada tres cuadros, y los tres espejos comparten esa imagen:
   el de adentro enseña el centro y los de las puertas, los lados. En la calidad más baja no se dibuja. */
const ojo = new T.PerspectiveCamera(24, 4, 0.5, 170);
const M = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false });
comun([M]);
const APAGADO = new T.Color(0x6f8792).convertSRGBToLinear();
let rt = null;
let conFX = null;
let turno = 0;
const armar = () => {
  if (rt && conFX === !!EST.FX) return;
  if (rt) rt.dispose();
  conFX = !!EST.FX;
  // igual que la imagen principal en cada calidad, para que los materiales no tengan que compilarse dos veces
  rt = new T.WebGLRenderTarget(coarse ? 320 : 512, coarse ? 80 : 128, {
    type: conFX ? T.HalfFloatType : T.UnsignedByteType,
    encoding: conFX ? T.LinearEncoding : T.sRGBEncoding,
  });
};
/* una luna de espejo: rectángulo de ancho w y alto h que mira hacia el piloto. u0..u1 es el trozo de imagen que enseña */
export const luna = (w, h, u0, u1, v0 = 0, v1 = 1, redonda = 0) => {
  const g = redonda ? new T.CircleGeometry(1, 28) : new T.PlaneGeometry(1, 1),
    p = g.attributes.position,
    u = g.attributes.uv;
  if (redonda)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i);
      p.setXY(i, (Math.sign(x) * abs(x) ** redonda) / 2, (Math.sign(y) * abs(y) ** redonda) / 2);
      u.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
    }
  g.scale(w, h, 1).rotateY(PI);
  // visto desde el asiento, la izquierda del espejo enseña lo que está atrás a la izquierda
  for (let i = 0; i < u.count; i++) u.setXY(i, u1 + (u0 - u1) * u.getX(i), v0 + (v1 - v0) * u.getY(i));
  const o = new T.Mesh(g, M);
  o.userData.espejo = 1;
  return o;
};
export const cuantosEspejos = () => cal < (coarse ? 3 : 4);
/* se llama justo antes de dibujar el cuadro, solo desde la cabina */
export const mirarAtras = () => {
  if (!cuantosEspejos()) {
    if (M.map) {
      M.map = null;
      M.needsUpdate = true;
    }
    M.color.copy(APAGADO);
    return;
  }
  armar();
  if (M.map !== rt.texture) {
    M.map = rt.texture;
    M.needsUpdate = true;
    turno = 0;
  }
  M.color.setRGB(1, 1, 1);
  if (turno++ % (coarse ? 4 : 3)) return;
  const b = EST.b,
    m = EST.me.root,
    era = m.visible,
    som = [R.shadowMap.autoUpdate, R.shadowMap.needsUpdate];
  ojo.position.set(0, 1.28, -0.9).applyMatrix4(m.matrixWorld);
  ojo.quaternion.copy(b.rQ || b.Q); // la cámara mira hacia -Z: sin girarla ya apunta hacia atrás
  if (!calm) ojo.rotateZ(sin(anim.value * 31) * 0.0012 * Math.min(1, b.vel / 20));
  ojo.updateMatrixWorld();
  m.visible = false;
  R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false;
  ver(false, ojo);
  R.setRenderTarget(rt);
  R.render(S, ojo);
  R.setRenderTarget(null);
  m.visible = era;
  [R.shadowMap.autoUpdate, R.shadowMap.needsUpdate] = som;
  ver();
};
