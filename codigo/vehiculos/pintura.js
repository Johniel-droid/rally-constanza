import { comun } from '../render/recursos.js';
import * as T from 'three';
import { col } from '../render/escena.js';
import { ACABADOS } from '../juego/estrellas.js';

/* ───────── CARRO: carrocería por secciones, con piezas que se abollan y se desprenden ───────── */
/* tierra pegada a la carrocería: sube desde los bajos y detrás de las ruedas a medida que avanza el tramo */
export const MUGRE = { value: 0 };
export const MUGC = { value: new T.Color() };
export const BM = {
  g: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.08, side: T.DoubleSide }),
  gf: new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.4,
    metalness: 0.08,
    flatShading: true,
    side: T.DoubleSide,
  }),
  dentro: new T.MeshStandardMaterial({ color: col(0x1c1f22), roughness: 0.95, side: T.DoubleSide }),
  i: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: T.DoubleSide }),
  m: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.8 }),
  c: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: T.DoubleSide }),
  // vidrio de los faros: casi no se ve, pero refleja
  l: new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.04,
    metalness: 0.2,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  }),
  v: new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72,
    side: T.DoubleSide,
  }),
};
const ensuciar = (m, k) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.mg = MUGRE;
    s.uniforms.mc = MUGC;
    s.vertexShader =
      'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader =
      'varying vec3 vO;uniform float mg;uniform vec3 mc;float mh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}float mn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
float su=0.;if(mg>.004){float n=mn(vO*9.)*.6+mn(vO*31.)*.4,al=1.-smoothstep(.25,.35+1.25*mg,vO.y),rd=max(1.-abs(vO.z+1.6)*1.1,1.-abs(vO.z-.9)*1.3);su=smoothstep(.42,.72,al*(.55+.6*mg)+max(rd,0.)*.22*mg+(n-.5)*.75*min(1.,mg*2.5)+(vO.z<-1.9?.28*mg:0.))*${k === 'v' ? '.55' : '.93'};diffuseColor.rgb=mix(diffuseColor.rgb,mc*(.8+.4*n),su);${k === 'v' ? 'diffuseColor.a=mix(diffuseColor.a,.95,su);' : ''}}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.96,su);',
        );
  };
  m.customProgramCacheKey = () => 'mugre' + k;
  return m;
};
for (const k of ['g', 'gf', 'v']) ensuciar(BM[k], k);
/* adentro del carro propio entra luz por todos los vidrios: rebote suave que no depende del sol. De noche casi nada */
export const REBOTE = { value: 0.42 };
const rebote = (s) => {
  s.uniforms.rb = REBOTE;
  s.fragmentShader =
    'uniform float rb;\n' +
    s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*rb;',
    );
};
export const conRebote = (m) => {
  m.onBeforeCompile = rebote;
  m.customProgramCacheKey = () => 'rebote';
  return m;
};
conRebote(BM.i);
/* pintura propia de cada carro: su lienzo con colores, calcomanías y huecos de ventanas. `d` es la misma chapa vista
   desde adentro: oscura, pero con los mismos huecos */
export const PINTAS = new Set();
export const pinta = (map, env) => {
  const o = {
    g: ensuciar(
      new T.MeshStandardMaterial({
        vertexColors: true,
        map,
        alphaTest: 0.5,
        roughness: 0.17,
        metalness: 0.12,
        side: T.DoubleSide,
        envMap: env,
        envMapIntensity: 1.05,
      }),
      'p',
    ),
    gf: ensuciar(
      new T.MeshStandardMaterial({
        vertexColors: true,
        map,
        alphaTest: 0.5,
        roughness: 0.4,
        metalness: 0.06,
        flatShading: true,
        side: T.DoubleSide,
        envMap: env,
        envMapIntensity: 0.7,
      }),
      'pf',
    ),
    d: new T.MeshStandardMaterial({ color: col(0x5a636b), map, alphaTest: 0.5, roughness: 0.95, side: T.DoubleSide }),
    // la chapa de la versión de lejos
    lejos: new T.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.5, side: T.DoubleSide }),
  };
  o.d.onBeforeCompile = (s) => {
    rebote(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor.a*=mapTexelToLinear(texture2D(map,vUv)).a;',
    );
  };
  o.d.customProgramCacheKey = () => 'dentro';
  PINTAS.add(o);
  o.g.addEventListener('dispose', () => {
    if (!PINTAS.delete(o)) return;
    map.dispose();
    o.gf.dispose();
    o.d.dispose();
    o.lejos.dispose();
  });
  return o;
};
/* acabados que se ganan con estrellas */
export const acabar = (m, i) => {
  [, , m.roughness, m.metalness, m.envMapIntensity] = ACABADOS[i];
  return m;
};
export const GM = new T.MeshBasicMaterial({
  color: col(0xffe6c4),
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
});
export const LUZ = (c) => new T.MeshBasicMaterial({ color: new T.Color(...c) });
comun([BM, GM]);
