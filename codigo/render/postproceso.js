import * as T from 'three';
import { EST } from '../nucleo/estado.js';
import { $, calm, coarse, max, ss } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { R, S, anim, cam, cc, col } from './escena.js';

/* ───────── ACABADO DE IMAGEN: brillo, color, viñeta y desenfoque de velocidad ───────── */
export const armarFX = () => {
  if (coarse || !R.capabilities.isWebGL2) return;
  try {
    const cq = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      sq = new T.Scene(),
      q = new T.Mesh(new T.PlaneGeometry(2, 2));
    q.frustumCulled = false;
    sq.add(q);
    const o = {
        type: T.HalfFloatType,
        format: T.RGBAFormat,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
      },
      rt = new T.WebGLMultisampleRenderTarget(4, 4, { ...o, depthBuffer: true });
    rt.samples = 4;
    const B = [0, 1, 2, 3, 4].map(() => new T.WebGLRenderTarget(4, 4, o)),
      V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      sm = (u, f, x = {}) =>
        new T.ShaderMaterial({
          uniforms: u,
          vertexShader: V,
          fragmentShader: 'varying vec2 v;uniform sampler2D a;uniform vec2 p;' + f,
          depthTest: false,
          depthWrite: false,
          ...x,
        });
    const dn = sm(
      { a: { value: null }, p: { value: new T.Vector2() }, k: { value: 0 } },
      'uniform float k;void main(){vec3 c=texture2D(a,v).rgb*.5;c+=.125*(texture2D(a,v+p).rgb+texture2D(a,v-p).rgb+texture2D(a,v+vec2(p.x,-p.y)).rgb+texture2D(a,v+vec2(-p.x,p.y)).rgb);if(k>0.){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(k,k*1.9,l);}gl_FragColor=vec4(c,1.);}',
    );
    const up = sm(
      { a: { value: null }, p: { value: new T.Vector2() } },
      'void main(){vec3 c=texture2D(a,v).rgb*.25;c+=.125*(texture2D(a,v+vec2(p.x,0.)).rgb+texture2D(a,v-vec2(p.x,0.)).rgb+texture2D(a,v+vec2(0.,p.y)).rgb+texture2D(a,v-vec2(0.,p.y)).rgb);c+=.0625*(texture2D(a,v+p).rgb+texture2D(a,v-p).rgb+texture2D(a,v+vec2(p.x,-p.y)).rgb+texture2D(a,v+vec2(-p.x,p.y)).rgb);gl_FragColor=vec4(c,1.);}',
      { blending: T.AdditiveBlending, transparent: true },
    );
    const fin = sm(
      {
        a: { value: rt.texture },
        b: { value: B[0].texture },
        p: { value: new T.Vector2() },
        e: { value: 1 },
        s: { value: 0 },
        t: { value: 0 },
        n: { value: 0 },
      },
      `uniform sampler2D b;uniform float e,s,t,n;
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233))+t)*43758.5453);}
vec3 ac(vec3 x){x*=e/.6;mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),C=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(C*x,0.,1.);}
void main(){vec2 d=v-vec2(.5,.46);float r=dot(d,d);vec4 k0=texture2D(a,v);vec3 c=k0.rgb;if(s>.001){float j=h(v*917.);vec3 q=c;for(int i=1;i<7;i++){q+=texture2D(a,v-d*r*s*(float(i)+j-.5)/6.).rgb;}c=q/7.;}
vec3 bl=texture2D(b,v).rgb*.085;c=mix(clamp(c+bl*.5,0.,1.),ac(c+bl),smoothstep(0.,.3,k0.a));float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.05);c=mix(c,c*vec3(.93,1.,1.07),(1.-smoothstep(0.,.45,l))*(1.-n)*.7);c=mix(c,c*vec3(1.05,1.01,.94),smoothstep(.45,1.,l)*(1.-n));c*=1.-.42*smoothstep(.18,.66,r);
c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c+(h(v*613.)-.5)*.012,1.);}`,
    );
    const pass = (m, t, ac) => {
      q.material = m;
      R.setRenderTarget(t);
      if (!ac) R.clear();
      R.render(sq, cq);
    };
    EST.FX = {
      // suavizado de bordes: 4 muestras en Alta y Máxima, 2 en Media
      muestras(n) {
        if (rt.samples === n) return;
        rt.samples = n;
        rt.dispose();
      },
      size(w, h) {
        rt.setSize(w, h);
        B.forEach((t, i) => t.setSize(max(2, w >> (i + 1)), max(2, h >> (i + 1))));
      },
      draw(sp) {
        R.setRenderTarget(rt);
        R.render(S, cam);
        const ac = R.autoClear;
        R.autoClear = false;
        let src = rt;
        B.forEach((t, i) => {
          dn.uniforms.a.value = src.texture;
          dn.uniforms.p.value.set(1 / src.width, 1 / src.height);
          dn.uniforms.k.value = i ? 0 : 0.95 / TH.exp;
          pass(dn, t);
          src = t;
        });
        for (let i = 3; i >= 0; i--) {
          up.uniforms.a.value = B[i + 1].texture;
          up.uniforms.p.value.set(1 / B[i + 1].width, 1 / B[i + 1].height);
          pass(up, B[i], true);
        }
        const u = fin.uniforms;
        u.e.value = TH.exp;
        u.s.value = calm ? 0 : sp;
        u.t.value = anim.value % 7;
        u.n.value = TH.night ? 1 : 0;
        pass(fin, null);
        R.autoClear = ac;
      },
    };
    R.toneMapping = T.NoToneMapping;
    $('vig').hidden = true;
  } catch (e) {
    EST.FX = null;
  }
};
/* rayas de aire: polvo y hojas que pasan alargados a los lados; crecen con la velocidad y funcionan en cualquier calidad */
export const aire = (() => {
  const n = coarse ? 70 : 130,
    p = new Float32Array(n * 6),
    e = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = [Math.random() * 36, Math.random() * 9, Math.random() * 46];
    p.set([...a, ...a], i * 6);
    e[i * 2] = 0;
    e[i * 2 + 1] = 1;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('e', new T.BufferAttribute(e, 1));
  const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        q: { value: 0 },
        c: { value: new T.Color() },
        o: { value: new T.Vector3() },
        f: { value: new T.Vector2(0, 1) },
        l: { value: 0 },
      },
      vertexShader:
        'attribute float e;varying float a;uniform vec3 o;uniform vec2 f;uniform float l,q;void main(){vec3 b=vec3(36.,9.,46.);vec3 w=mod(position-o,b)-b*.5;w.y+=2.2;float r=abs(w.x*f.y-w.z*f.x);a=q*smoothstep(1.9,4.2,r)*(1.-e*.9)*smoothstep(23.,12.,length(w.xz));w.xz-=f*e*l;gl_Position=projectionMatrix*viewMatrix*vec4(w+o,1.);}',
      fragmentShader: 'uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c,a);}',
    }),
    o = new T.LineSegments(g, m);
  o.frustumCulled = false;
  o.visible = false;
  S.add(o);
  return (b, on) => {
    const v = b.vel || 0,
      q = on ? ss(13, 34, v) * 0.6 : 0;
    o.visible = q > 0.01;
    if (!o.visible) return;
    const u = m.uniforms;
    u.q.value = q * (TH.night ? 0.5 : 1);
    u.c.value.copy(col(TH.dust)).lerp(cc.setRGB(1, 1, 1), 0.45);
    u.o.value.copy(cam.position);
    u.f.value.set(b.vx / v, b.vz / v);
    u.l.value = v * 0.042;
  };
})();
export const dibujar = () => {
  if (EST.antesDeDibujar) EST.antesDeDibujar();
  if (EST.FX) EST.FX.draw(EST.veloc);
  else R.render(S, cam);
  if (EST.trasDibujar) EST.trasDibujar();
};
