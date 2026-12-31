import * as T from 'three';
import { REFLEJO as M } from './luna.js';
import { EST } from '../nucleo/estado.js';
import { keys } from '../nucleo/entradas.js';
import { sv } from '../nucleo/guardado.js';
import { $, abs, calm, coarse, max, min, sin } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { cal, ver } from '../render/calidad.js';
import { R, S, anim } from '../render/escena.js';
import { clod, dust } from '../render/particulas.js';

/* ═════════ RETROVISORES ═════════
   Lo que viene detrás se dibuja aparte, pequeño y uno de cada tres cuadros (de cada seis en Ligera). Desde la cabina lo comparten los tres
   espejos del carro. En las demás cámaras sale un espejo en pantalla, pero solo mientras alguien te viene pisando los
   talones: así avisa por qué lado te van a pasar y no estorba ni cuesta nada el resto del tiempo. */
const ojo = new T.PerspectiveCamera(24, 4, 0.5, 170);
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
const hayEspejos = () => cal < (coarse ? 3 : 4);
const dibujaAtras = () => {
  armar();
  if (turno++ % (cal > 2 ? 6 : coarse ? 4 : 3)) return;
  const b = EST.b,
    m = EST.me.root,
    era = m.visible,
    som = [R.shadowMap.autoUpdate, R.shadowMap.needsUpdate];
  ojo.position.set(0, 1.28, -0.9).applyMatrix4(m.matrixWorld);
  ojo.quaternion.copy(b.rQ || b.Q); // la cámara mira hacia -Z: sin girarla ya apunta hacia atrás
  if (!calm) ojo.rotateZ(sin(anim.value * 31) * 0.0012 * min(1, b.vel / 20));
  ojo.rotateX(-0.062); // más pista y menos cielo
  ojo.updateMatrixWorld();
  m.visible = false;
  // sin tu propio polvo: taparía justo a quien viene detrás
  const nube = [dust, clod].map((q) => q.m).filter((o) => o.visible);
  for (const o of nube) o.visible = false;
  R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false;
  ver(false, ojo);
  R.setRenderTarget(rt);
  R.render(S, ojo);
  R.setRenderTarget(null);
  m.visible = era;
  for (const o of nube) o.visible = true;
  [R.shadowMap.autoUpdate, R.shadowMap.needsUpdate] = som;
  ver();
};
/* ── el espejo en pantalla ── */
const marco = $('ret2');
const plano = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { t: { value: null }, e: { value: 1 }, x: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=vec2(.9-uv.x*.8,.1+uv.y*.8);gl_Position=vec4(position.xy,0.,1.);}',
    // con los efectos puestos la imagen llega sin revelar: se le da la misma exposición y curva que al resto
    fragmentShader:
      'varying vec2 v;uniform sampler2D t;uniform float e,x;void main(){vec3 c=texture2D(t,v).rgb;if(x>.5){c*=e;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(1./2.2));}gl_FragColor=vec4(c,1.);}',
    depthTest: false,
    depthWrite: false,
  }),
);
plano.frustumCulled = false;
const EP = new T.Scene().add(plano);
const camP = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
let queda = 0;
let antes = 0;
let caja = null;
addEventListener('resize', () => (caja = null));
const pegado = () => {
  const b = EST.b;
  return EST.riv.some((q) => {
    const d = b.s - q.s;
    return !q.muerto && !q.viejo && d > -1 && d < 32 && abs(q.d - b.d) < 9;
  });
};
const enPantalla = () => {
  const dt = min(0.25, max(0, anim.value - antes));
  antes = anim.value;
  const puede =
    sv.esp &&
    !EST.cabina &&
    !EST.foto &&
    EST.state === 'run' &&
    !EST.panel &&
    !keys.back &&
    !EST.b.muerto &&
    hayEspejos();
  // aparece enseguida y se queda un momento, para que no parpadee
  queda = !puede ? 0 : pegado() ? 1.6 : queda - dt;
  const si = queda > 0;
  if (marco.hidden === si) {
    marco.hidden = !si;
    caja = null;
    if (si) turno = 0;
  }
  return si;
};
let sale = false;
EST.antesDeDibujar = () => {
  sale = enPantalla();
  if (EST.cabina) {
    if (!hayEspejos()) {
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
  }
  if (EST.cabina || sale) dibujaAtras();
};
const tam = new T.Vector2();
EST.trasDibujar = () => {
  if (!sale) return;
  if (!caja) caja = marco.getBoundingClientRect();
  R.getSize(tam);
  const y = innerHeight - caja.bottom,
    ac = R.autoClear,
    s = [caja.left + 2, y + 2, caja.width - 4, caja.height - 4],
    u = plano.material.uniforms;
  u.t.value = rt.texture;
  u.x.value = conFX ? 1 : 0;
  u.e.value = TH.exp;
  R.autoClear = false;
  R.setViewport(...s);
  R.setScissor(...s);
  R.setScissorTest(true);
  R.render(EP, camP);
  R.setScissorTest(false);
  R.setViewport(0, 0, tam.x, tam.y);
  R.autoClear = ac;
};
