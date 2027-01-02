import { pisoEn } from '../pistas/piso.js';
import { soltar } from './recursos.js';
import * as T from 'three';
import { EST } from '../nucleo/estado.js';
import { coarse, cos, hypot, min, sin } from '../nucleo/mate.js';
import { ST, TH, at, chop, hole, near, terr } from '../pistas/pista.js';
import { S, anim, col } from './escena.js';

/* ───────── CLIMA: lluvia, nieve, arena que vuela o polen, en una caja que sigue a la cámara ───────── */
export let clima = null;
const CLI = {
  tierra: { n: 240, v: [0.5, -0.12, 0.3], c: 0xfff0b8, z: 0.05, a: 0.75 },
  arena: { n: 900, v: [7, -0.25, 3.5], c: 0xf0d5a0, z: 0.045, a: 0.5 },
  lodo: { n: 1500, v: [1.2, -19, 0.6], c: 0xd5e4ea, a: 0.3, lin: 0.62 },
  asfalto: { n: 200, v: [0.4, -0.1, 0.3], c: 0xfff0c8, z: 0.045, a: 0.6 },
  escarcha: { n: 1700, v: [0.9, -1.5, 0.5], c: 0xf2f7ff, z: 0.065, a: 0.9 },
  nieve: { n: 500, v: [0.5, -0.5, 0.3], c: 0xffffff, z: 0.045, a: 0.8 },
  nevada: { n: 2600, v: [3.4, -2.6, 1.6], c: 0xffffff, z: 0.075, a: 0.95 },
  roja: { n: 420, v: [3, -0.2, 1.6], c: 0xd98a5c, z: 0.045, a: 0.45 },
};
export const armarClima = () => {
  soltar(clima);
  const k = (TH.llu ? CLI.lodo : TH.nev ? (TH.nev === 2 ? CLI.nevada : CLI.nieve) : CLI[ST.tema]) || CLI.tierra,
    n = coarse ? k.n >> 1 : k.n,
    p = [],
    e = [];
  for (let i = 0; i < n; i++) {
    const a = [Math.random() * 30, Math.random() * 18, Math.random() * 30];
    p.push(...a);
    e.push(0);
    if (k.lin) {
      p.push(...a);
      e.push(1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('e', new T.Float32BufferAttribute(e, 1));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      tm: anim,
      h: { value: 700 },
      w: { value: new T.Vector3(...k.v) },
      c: { value: col(k.c) },
      a: { value: k.a },
      z: { value: k.z || 0 },
      L: { value: k.lin ? k.lin / 19 : 0 },
      g: { value: EST.FX ? 1 : 0 },
    },
    vertexShader:
      'attribute float e;uniform float tm,h,z,L;uniform vec3 w;varying float o;void main(){vec3 B=vec3(30.,18.,30.);vec3 q=position+w*tm;q.x+=sin(tm*.9+position.z)*.5;q.z+=cos(tm*.7+position.x)*.5;q=mod(q-cameraPosition,B)-B*.5;q+=cameraPosition-w*L*e;vec4 m=viewMatrix*vec4(q,1.);o=smoothstep(.6,2.5,-m.z)*(1.-smoothstep(10.,15.,-m.z));gl_PointSize=clamp(z*h/max(.6,-m.z),1.,14.);gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform vec3 c;uniform float a,g;varying float o;void main(){${k.lin ? 'float f=1.;' : 'float f=smoothstep(.5,.15,length(gl_PointCoord-.5));'}vec3 q=g>.5?c:pow(c,vec3(.4545));gl_FragColor=vec4(q,a*o*f);}`,
  });
  clima = k.lin ? new T.LineSegments(g, m) : new T.Points(g, m);
  clima.frustumCulled = false;
  S.add(clima);
};
/* ───────── HUELLAS DE LAS RUEDAS ───────── */
export const huellaM = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: -3,
  polygonOffsetUnits: -3,
  uniforms: { c: { value: new T.Color() } },
  vertexShader:
    'attribute float a;varying float o;void main(){vec4 m=modelViewMatrix*vec4(position,1.);o=a*(1.-smoothstep(25.,75.,-m.z));gl_Position=projectionMatrix*m;}',
  fragmentShader: 'uniform vec3 c;varying float o;void main(){gl_FragColor=vec4(c,o);}',
});
const Huella = () => {
  const HN = 520,
    hp = new Float32Array(HN * 6),
    ha = new Float32Array(HN * 2),
    hg = new T.BufferGeometry();
  let hi = 0,
    hl = null;
  const ix = [];
  for (let i = 1; i < HN; i++) {
    const a = i * 2;
    ix.push(a - 2, a - 1, a, a, a - 1, a + 1);
  }
  hg.setAttribute('position', new T.BufferAttribute(hp, 3));
  hg.setAttribute('a', new T.BufferAttribute(ha, 1));
  hg.setIndex(ix);
  const o = new T.Mesh(hg, huellaM);
  o.frustumCulled = false;
  S.add(o);
  return {
    borrar() {
      ha.fill(0);
      hl = null;
      hg.attributes.a.needsUpdate = true;
    },
    marcar(x, z, h, on, op, i0) {
      if (!on) {
        if (hl) {
          hl = null;
          ha[(hi % HN) * 2] = ha[(hi % HN) * 2 + 1] = 0;
          hi++;
        }
        return;
      }
      if (hl && hypot(x - hl[0], z - hl[1]) < 0.45) return;
      const n = near(x, z, i0, 8),
        i = hi++ % HN,
        w = 0.1,
        y = terr(x, z, n) + chop(n.s, n.d) * 0.75 + 0.045,
        px = cos(h) * w,
        pz = -sin(h) * w;
      hp.set([x + px, y, z + pz, x - px, y, z - pz], i * 6);
      ha[i * 2] = ha[i * 2 + 1] = hl ? op : 0;
      const j = (i + 1) % HN;
      hp.set([x, y, z, x, y, z], j * 6);
      ha[j * 2] = ha[j * 2 + 1] = 0;
      if (i === HN - 1 || !hl) ha[i * 2] = ha[i * 2 + 1] = 0;
      hl = [x, z];
      hg.attributes.position.needsUpdate = hg.attributes.a.needsUpdate = true;
    },
  };
};
const huellas = [Huella(), Huella()];
export const borrarHuella = () => huellas.forEach((h) => h.borrar());
export const marcar = (b) =>
  huellas.forEach((h, k) => {
    const e = k ? -0.76 : 0.76,
      x = b.x - sin(b.h) * 1.23 + cos(b.h) * e,
      z = b.z - cos(b.h) * 1.23 - sin(b.h) * e,
      liso = pisoEn(b.s, b.d).asf,
      on = !b.air && b.crash <= 0 && b.vel > 1 && !(liso && b.slip < 1.4) && !(at(hole, b.s) > 0.2);
    h.marcar(x, z, b.h, on, liso ? min(0.55, b.slip * 0.12) : min(0.6, 0.3 + b.slip * 0.05), b.i);
  });
