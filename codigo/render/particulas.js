import { pisoEn } from '../pistas/piso.js';
import * as T from 'three';
import { CGY } from '../fisica/base.js';
import { EST } from '../nucleo/estado.js';
import { $, cos, lerp, max, min, rr, sin, sqrt } from '../nucleo/mate.js';
import { TH } from '../pistas/pista.js';
import { R, S, cc } from './escena.js';
import { tex } from './geometria.js';
import { armarFX } from './postproceso.js';

export const puffP = (q, n, k) => {
  while (n-- > 0)
    dust.add(
      q.x + rr(0.6),
      q.y + 0.1,
      q.z + rr(0.6),
      (q.vx || 0) * 0.2 + rr(2),
      0.5 + Math.random(),
      (q.vz || 0) * 0.2 + rr(2),
      1 + Math.random(),
      tone(TH.dust, 1),
      0.5,
      2.4 * k,
    );
};
export const apagarFX = () => {
  if (!EST.FX) return;
  EST.FX = null;
  R.toneMapping = T.ACESFilmicToneMapping;
  $('vig').hidden = false;
  S.traverse((o) => {
    if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true));
  });
  [dust, clod, fire, drop, conf].forEach((q) => (q.m.material.uniforms.g.value = 0));
};
armarFX();
/* ───────── PARTÍCULAS ───────── */
const redondo = (a, b) =>
  tex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    r.addColorStop(0, `rgba(255,255,255,${a})`);
    r.addColorStop(b, `rgba(255,255,255,${a * 0.7})`);
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
/* cada partícula crece y se desvanece con un tamaño y una opacidad propios */
export const nF = { value: 0 };
const PS = (n, op, gr, add, hard) => {
  const p = new Float32Array(n * 3).fill(-999),
    c = new Float32Array(n * 3),
    q = new Float32Array(n * 2),
    v = new Float32Array(n * 3),
    l = new Float32Array(n),
    L0 = new Float32Array(n),
    z0 = new Float32Array(n),
    z1 = new Float32Array(n),
    g = new T.BufferGeometry();
  let k = 0;
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.setAttribute('q', new T.BufferAttribute(q, 2));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: {
        t: { value: redondo(1, hard ? 0.75 : 0.15) },
        h: { value: 600 },
        nf: nF,
        g: { value: EST.FX ? 1 : 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
      vertexShader:
        'attribute vec3 color;attribute vec2 q;uniform float h,nf;varying vec3 c;varying float a;void main(){c=color;a=q.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(q.x*h/max(.5,-m.z),h*.5);a*=mix(smoothstep(.6,2.5,-m.z),smoothstep(.1,.5,-m.z),nf)*(1.+nf*1.7);gl_Position=projectionMatrix*m;}',
      fragmentShader:
        'uniform sampler2D t;uniform float g;varying vec3 c;varying float a;void main(){vec3 q=g>.5?pow(c,vec3(2.2)):c;gl_FragColor=vec4(' +
        (add ? 'q*(1.+g*2.)' : 'q') +
        ',texture2D(t,gl_PointCoord).a*a);}',
    }),
  );
  m.frustumCulled = false;
  S.add(m);
  return {
    m,
    add(x, y, z, vx, vy, vz, life, color, s0, s1) {
      const i = k++ % n,
        j = i * 3;
      p[j] = x;
      p[j + 1] = y;
      p[j + 2] = z;
      v[j] = vx;
      v[j + 1] = vy;
      v[j + 2] = vz;
      l[i] = L0[i] = life;
      z0[i] = s0;
      z1[i] = s1;
      cc.set(color);
      c[j] = cc.r;
      c[j + 1] = cc.g;
      c[j + 2] = cc.b;
    },
    up(dt, h) {
      m.material.uniforms.h.value = h;
      for (let i = 0; i < n; i++)
        if (l[i] > 0) {
          const j = i * 3;
          l[i] -= dt;
          for (let a = 0; a < 3; a++) p[j + a] += v[j + a] * dt;
          v[j + 1] -= gr * dt;
          const u = 1 - max(0, l[i]) / L0[i];
          q[i * 2] = lerp(z0[i], z1[i], sqrt(u));
          q[i * 2 + 1] = op * (1 - u) * (hard ? 1 : min(1, u * 8));
          if (l[i] <= 0) {
            p[j + 1] = -999;
            q[i * 2 + 1] = 0;
          }
        }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.q.needsUpdate = true;
    },
  };
};
export const dust = PS(420, 0.3, -0.25, false, false);
export const clod = PS(260, 1, 16, false, true);
export const fire = PS(200, 0.8, -2, true, false);
export const drop = PS(160, 0.7, 14, false, true);
export const conf = PS(420, 1, 1.5, false, true);
export const tone = (h, k) => {
  cc.set(h).multiplyScalar(TH.night ? k * 0.42 : k);
  return cc.getHex();
};
export const vG = new T.Vector3();
export const pt = (b, x, y, z) =>
  vG
    .set(x, y - CGY, z)
    .applyQuaternion(b.rQ || b.Q)
    .add(b.rP || b.P);
export const puff = (b, n, k = 1) => {
  const h = tone(pisoEn(b.s, b.d).dust, 1);
  while (n-- > 0) {
    const e = Math.random() < 0.5 ? 0.76 : -0.76,
      p = pt(b, e, 0.1, -1.45);
    dust.add(
      p.x + rr(0.4 * k),
      p.y + 0.1,
      p.z + rr(0.4 * k),
      b.vx * 0.2 + rr(2.2 * k),
      0.5 + Math.random() * 1.3,
      b.vz * 0.2 + rr(2.2 * k),
      1 + Math.random() * 1.1,
      h,
      0.6,
      2.9 + k,
    );
  }
};
export const roost = (b, n) => {
  const q = pisoEn(b.s, b.d);
  if (!q.pie) return;
  const h = [tone(q.road[0], 0.8), tone(q.road[2], 0.8)];
  if (q.pie > 1 && Math.random() < q.pie - 1) n++;
  while (n-- > 0) {
    const s = 3 + Math.random() * 5,
      p = pt(b, Math.random() < 0.5 ? 0.76 : -0.76, 0.1, -1.5);
    clod.add(
      p.x,
      p.y + 0.05,
      p.z,
      b.vx * 0.45 - sin(b.h) * s + rr(2.6),
      1.6 + Math.random() * 3.4,
      b.vz * 0.45 - cos(b.h) * s + rr(2.6),
      0.7,
      h[(Math.random() * 2) | 0],
      0.04 + Math.random() * 0.07,
      0.04,
    );
  }
};
/* bocanada de humo por la boca del escape de ese modelo */
export const humear = (b, boca, n = 1, c = 0x8f9294) => {
  while (n-- > 0) {
    const p = pt(b, boca[0], boca[1], boca[2] - Math.random() * 0.12);
    dust.add(
      p.x + rr(0.05),
      p.y + rr(0.04),
      p.z + rr(0.05),
      b.vx * 0.55 - sin(b.h) * 1.2 + rr(0.5),
      0.35 + Math.random() * 0.5,
      b.vz * 0.55 - cos(b.h) * 1.2 + rr(0.5),
      0.55 + Math.random() * 0.4,
      c,
      0.12,
      0.6,
    );
  }
};
/* petardeo al soltar el gas: fogonazo y un poco de humo, por donde está el escape */
export const flama = (b, boca) => {
  for (let i = 0; i < 6; i++) {
    const p = pt(b, boca[0], boca[1], boca[2] - Math.random() * 0.3);
    fire.add(
      p.x + rr(0.08),
      p.y + rr(0.08),
      p.z + rr(0.08),
      b.vx * 0.9 + rr(0.6),
      rr(0.8),
      b.vz * 0.9 + rr(0.6),
      0.13,
      Math.random() < 0.6 ? 0xff7a1c : 0x5aa0ff,
      0.34,
      0.08,
    );
  }
  humear(b, boca, 3);
};
export const splash = (b, n = 60) => {
  for (let i = 0; i < n; i++) {
    const e = Math.random() < 0.5 ? 1 : -1,
      p = pt(b, e * 0.8, 0.05, 1.2 - Math.random() * 1.4),
      l = 2 + Math.random() * 5;
    drop.add(
      p.x,
      p.y + 0.1,
      p.z,
      b.vx * 0.5 + cos(b.h) * e * l,
      2 + Math.random() * 5,
      b.vz * 0.5 - sin(b.h) * e * l,
      1,
      TH.night ? 0x6f8fb5 : 0xcfe9ea,
      0.1 + Math.random() * 0.16,
      0.07,
    );
  }
};
export const chispas = (p, b, n) => {
  while (n-- > 0)
    fire.add(
      p.x + rr(0.3),
      p.y + rr(0.3),
      p.z + rr(0.3),
      b.vx * 0.5 + rr(7),
      1 + Math.random() * 4,
      b.vz * 0.5 + rr(7),
      0.22 + Math.random() * 0.25,
      0xffc060,
      0.07,
      0.02,
    );
};
export const humo = (b, k) => {
  if (b === EST.cPOV())
    for (let z = b.muerto ? 2 : 1; z >= 0; z--) {
      const u = Math.random(),
        alza = EST.me.capoA < -0.5,
        p =
          u < 0.4
            ? pt(b, (u < 0.2 ? -1 : 1) * (0.6 + u), 1, 0.98)
            : alza
              ? pt(b, rr(1.2), 1.5 + Math.random() * 0.2, 0.8)
              : pt(b, rr(1.2), 1.02, 1.05);
      dust.add(
        p.x,
        p.y,
        p.z,
        b.vx * 0.3 + rr(0.5),
        0.7 + Math.random() * 0.9,
        b.vz * 0.3 + rr(0.5),
        1 + Math.random(),
        Math.random() < 0.4 ? 0xdfe3e2 : k > 0.8 ? 0x505254 : 0xa9abab,
        0.22,
        1.35,
      );
      if (b.muerto && u > 0.86) {
        const q = pt(b, rr(1), 0.97, 0.62);
        dust.add(q.x, q.y, q.z, rr(0.12), 0.16, rr(0.12), 1.6, 0xb9bcbc, 0.05, 0.34);
      }
      if (!z) return;
    }
  const p = pt(b, rr(0.5), 0.95, 1.35);
  dust.add(
    p.x,
    p.y,
    p.z,
    b.vx * 0.35 + rr(0.6),
    1.4 + Math.random(),
    b.vz * 0.35 + rr(0.6),
    1.2 + Math.random(),
    k > 0.8 ? 0x2a2b2c : 0x9a9c9c,
    0.3,
    2.2,
  );
};
EST.cPOV = () => null;
