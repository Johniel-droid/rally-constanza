import * as T from 'three';
import { HB, fx } from '../juego/habilidades.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, clamp, cos, max, min, rr, sin } from '../nucleo/mate.js';
import { ground } from '../pistas/pista.js';
import { S, anim, cam, col } from './escena.js';
import { tex } from './geometria.js';
import { clod, conf, dust, fire, flama, pt } from './particulas.js';
import { comun } from './recursos.js';

/* ═════════ LO QUE SE VE DEL MODO CARNAVAL ═════════
   Piñatas, franjas de turbo, cocos, charcos, escudos y ondas: cada cosa es una sola malla repetida, así que todo junto son
   seis llamadas de dibujo. Se crean una vez y se quedan escondidas en los demás modos. */
const FLE = [0xff4f5e, 0xffb01f, 0x3fb7e8, 0x58c46a, 0xd85ad8];
/* luz pintada en los colores: se ven igual de día y de noche */
const luz = (n) => 0.62 + 0.38 * max(0, n.y * 0.8 + n.z * 0.35);
const pinta = (g0, f) => {
  const g = g0.index ? g0.toNonIndexed() : g0;
  g.computeVertexNormals();
  const p = g.attributes.position,
    n = g.attributes.normal,
    c = new Float32Array(p.count * 3),
    N = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const q = f(Math.floor(i / 3), p, i),
      k = luz(N.fromBufferAttribute(n, i));
    c.set([q.r * k, q.g * k, q.b * k], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return g;
};
const unir = (l) => {
  const o = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const t = l.reduce((s, g) => s + g.attributes[k].array.length, 0),
      a = new Float32Array(t);
    let i = 0;
    for (const g of l) {
      a.set(g.attributes[k].array, i);
      i += g.attributes[k].array.length;
    }
    o.setAttribute(k, new T.BufferAttribute(a, 3));
  }
  return o;
};
/* piñata de estrella: una bola con siete picos de papel en tiras de colores */
const pinata = () => {
  const l = [pinta(new T.IcosahedronGeometry(0.4, 1), (t) => col(FLE[t % 5]))],
    Y = new T.Vector3(0, 1, 0);
  const dir = [0, 1, 2, 3, 4].map((i) => new T.Vector3(sin((i * 2 * PI) / 5), cos((i * 2 * PI) / 5), 0));
  dir.push(new T.Vector3(0, 0, 1), new T.Vector3(0, 0, -1));
  dir.forEach((d, i) => {
    const g = new T.ConeGeometry(0.2, 0.62, 6, 3).toNonIndexed(),
      c = [col(FLE[i % 5]), col(0xfff3da), col(FLE[(i + 2) % 5])];
    const p = g.attributes.position,
      banda = new Int8Array(p.count);
    for (let j = 0; j < p.count; j += 3) {
      const y = (p.getY(j) + p.getY(j + 1) + p.getY(j + 2)) / 3;
      banda[j] = banda[j + 1] = banda[j + 2] = clamp(Math.floor((y + 0.31) / 0.21), 0, 2);
    }
    g.translate(0, 0.62, 0).applyMatrix4(
      new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(Y, d)),
    );
    l.push(pinta(g, (t, _, j) => c[banda[j]]));
  });
  return unir(l);
};
const coco = () => {
  const l = [pinta(new T.IcosahedronGeometry(0.44, 2), (t) => col(t % 3 ? 0x6b4526 : 0x7d5433))];
  for (const [x, y] of [
    [-0.13, 0.1],
    [0.13, 0.1],
    [0, -0.1],
  ])
    l.push(pinta(new T.SphereGeometry(0.07, 6, 4).translate(x, y, 0.41), () => col(0x1c120a)));
  l.push(pinta(new T.CylinderGeometry(0.03, 0.03, 0.26, 5).translate(0, 0.54, 0), () => col(0xe8d8b0)));
  return unir(l);
};
const M6 = new T.Matrix4(),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  E = new T.Vector3(1, 1, 1),
  eu = new T.Euler();
const basico = (o) => comun(new T.MeshBasicMaterial({ toneMapped: true, ...o }));
const plano = (o) =>
  basico({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    ...o,
  });
const mallas = {};
const malla = (k, g, m, n, color) => {
  const I = new T.InstancedMesh(comun(g), m, n);
  if (color) I.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  I.frustumCulled = false;
  I.matrixAutoUpdate = false;
  I.visible = false;
  I.userData.n = 0;
  S.add(I);
  return (mallas[k] = I);
};
let flechas = null;
const armar = () => {
  malla('caja', pinata(), basico({ vertexColors: true }), 48);
  malla('coco', coco(), basico({ vertexColors: true }), 10);
  flechas = tex(
    64,
    128,
    (g) => {
      g.fillStyle = '#ff7d1f';
      g.fillRect(0, 0, 64, 128);
      g.strokeStyle = '#fff3da';
      g.lineWidth = 13;
      g.lineJoin = 'miter';
      for (const y of [-20, 44, 108]) {
        g.beginPath();
        g.moveTo(6, y + 36);
        g.lineTo(32, y + 8);
        g.lineTo(58, y + 36);
        g.stroke();
      }
    },
    true,
  );
  malla('tira', new T.PlaneGeometry(2.3, 5).rotateX(-PI / 2).rotateY(PI), plano({ map: flechas, opacity: 0.94 }), 10);
  const mancha = tex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 4, 32, 32, 31);
    for (const [a, c] of [
      [0, '#3a2a55f5'],
      [0.45, '#14101cf5'],
      [0.7, '#4a2f6ae8'],
      [0.86, '#120e18d8'],
      [1, '#0a080e00'],
    ])
      r.addColorStop(a, c);
    g.fillStyle = r;
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * 2 * PI,
        q = 27 + 4 * sin(a * 3) + 2 * sin(a * 7 + 1);
      g.lineTo(32 + cos(a) * q, 32 + sin(a) * q);
    }
    g.fill();
  });
  malla('aceite', new T.PlaneGeometry(3.4, 3.4).rotateX(-PI / 2), plano({ map: mancha }), 20);
  const aro = tex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 6, 32, 32, 31);
    r.addColorStop(0, '#ffd86a30');
    r.addColorStop(0.72, '#ffd86a55');
    r.addColorStop(0.86, '#fff3da');
    r.addColorStop(1, '#fff3da00');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  malla('aro', new T.PlaneGeometry(2.3, 2.3).rotateX(-PI / 2), plano({ map: aro }), 48);
  // burbuja: se ve por el borde
  malla(
    'burbuja',
    new T.SphereGeometry(1, 24, 14),
    comun(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          'varying vec3 c;varying float a;void main(){c=instanceColor;mat4 m=modelViewMatrix*instanceMatrix;vec4 p=m*vec4(position,1.);vec3 n=normalize((m*vec4(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)),0.)).xyz);a=pow(1.-abs(dot(n,normalize(-p.xyz))),2.2);gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'varying vec3 c;varying float a;void main(){gl_FragColor=vec4(c,a*.8+.025);\n#include <encodings_fragment>\n}',
      }),
    ),
    14,
    true,
  );
};
const pon = (k, p, q, e, c) => {
  const I = mallas[k],
    i = I.userData.n;
  if (i >= I.instanceMatrix.count) return;
  I.setMatrixAt(i, M6.compose(p, q, e));
  if (c) I.setColorAt(i, c);
  I.userData.n++;
};
/* acostado sobre el terreno, con su pendiente */
const acuesta = (o) => {
  if (o.q) return o.q;
  const s = sin(o.h),
    c = cos(o.h),
    y = (a, b) => ground(o.x + s * a + c * b, o.z + c * a - s * b, o.s | 0).y,
    f = new T.Vector3(s * 4, y(2, 0) - y(-2, 0), c * 4).normalize(),
    l = new T.Vector3(c * 2, y(0, 1) - y(0, -1), -s * 2).normalize(),
    n = f.clone().cross(l).normalize();
  l.copy(n).cross(f);
  return (o.q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(l, n, f)));
};
const AZUL = new T.Color(0.25, 0.75, 1),
  ROJO = new T.Color(1, 0.35, 0.25),
  ORO = new T.Color(1, 0.75, 0.2);
const revienta = (f) => {
  if (!f.k) {
    for (let i = 0; i < 22; i++)
      conf.add(f.x, f.y, f.z, rr(7), 2 + Math.random() * 4, rr(7), 0.9, FLE[i % 5], 0.1, 0.07);
    return;
  }
  for (let i = 0; i < 34 * f.k; i++)
    fire.add(
      f.x,
      f.y + 0.3,
      f.z,
      rr(13),
      1 + Math.random() * 7,
      rr(13),
      0.28 + Math.random() * 0.35,
      i % 3 ? 0xff7a1c : 0xffd060,
      1.1,
      0.2,
    );
  for (let i = 0; i < 12; i++)
    dust.add(
      f.x + rr(2),
      f.y + 0.4,
      f.z + rr(2),
      rr(5),
      1.5 + Math.random() * 3,
      rr(5),
      1.1 + Math.random(),
      0x3a3432,
      0.9,
      4,
    );
  for (let i = 0; i < 14; i++)
    clod.add(f.x, f.y + 0.3, f.z, rr(13), 3 + Math.random() * 6, rr(13), 1, i % 2 ? 0x6b4526 : 0xf4efe2, 0.13, 0.08);
};
export const dibujaHab = (dt) => {
  if (!mallas.caja) {
    if (!EST.hab) return;
    armar();
  }
  const si = EST.hab && EST.state !== 'menu' && EST.state !== 'replay';
  for (const k in mallas) mallas[k].userData.n = 0;
  if (si) {
    const t = anim.value,
      cs = EST.b.s;
    for (const q of HB.cajas) {
      if (q.off > 0 || q.s < cs - 30 || q.s > cs + 190) continue;
      P.set(q.x, q.y + 1.35 + sin(t * 2.2 + q.f) * 0.16, q.z);
      Q.setFromEuler(eu.set(0, t * 1.7 + q.f, sin(t * 1.9 + q.f) * 0.22));
      pon('caja', P, Q, E.setScalar(1.35 + 0.08 * sin(t * 5 + q.f)));
      pon('aro', P2.set(q.x, q.y + 0.07, q.z), acuesta(q), E.set(1, 1, 1));
    }
    flechas.offset.y = -((t * 1.1) % 0.5);
    for (const q of HB.tiras)
      if (q.s > cs - 20 && q.s < cs + 200) pon('tira', P.set(q.x, q.y + 0.05, q.z), acuesta(q), E.set(1, 1, 1));
    for (const q of HB.aceites) {
      const e = min(1, (28.3 - q.t) * 4, q.t);
      pon('aceite', P.set(q.x, q.y + 0.06, q.z), acuesta(q), E.set(e, 1, e));
    }
    for (const q of HB.cocos) {
      if (q.x === undefined) continue;
      Q.setFromEuler(eu.set(q.a * 14, q.h, 0, 'YXZ'));
      pon('coco', P.set(q.x, q.y, q.z), Q, E.set(1, 1, 1));
      if (Math.random() < dt * 50)
        fire.add(
          q.x + rr(0.2),
          q.y + 0.5,
          q.z + rr(0.2),
          rr(2),
          1 + Math.random() * 2,
          rr(2),
          0.25,
          0xffc060,
          0.3,
          0.05,
        );
    }
    [EST.b, ...EST.riv].forEach((c, i) => {
      const m = i ? EST.rm[i - 1] : EST.me;
      if (!m || (i && !m.root.visible)) return;
      if (c.esc > 0 && !(c === EST.b && EST.cabina)) {
        const e = min(1, c.esc * 3) * (c.esc < 1.5 ? 0.97 + 0.05 * sin(t * 30) : 1);
        P.copy(c.rP || c.P).y += 0.1;
        pon('burbuja', P, c.rQ || c.Q, E.set(1.55 * e, 1.25 * e, 2.75 * e), AZUL);
      }
      if (c.ima > 0) {
        P.copy(c.rP || c.P).y += 0.1;
        pon('burbuja', P, c.rQ || c.Q, E.setScalar(1.3 + ((t * 2) % 1) * 1.6).multiply(P2.set(1, 0.5, 1.5)), ORO);
      }
      if (c.tur > 0 && Math.random() < dt * 40) flama(c, m.escape);
      if (c.dcar > 0.7 && !c.air && Math.random() < dt * 60) {
        const w = pt(c, Math.random() < 0.5 ? 0.76 : -0.76, 0.08, -1.3);
        fire.add(
          w.x,
          w.y,
          w.z,
          rr(3),
          1 + Math.random() * 2.5,
          rr(3),
          0.22,
          c.dcar > 1.5 ? 0xffa030 : 0x5ab4ff,
          0.24,
          0.04,
        );
      }
    });
    for (const q of HB.ondas) {
      const u = q.t / 0.45,
        r = 1.5 + 8 * (1 - (1 - u) ** 2);
      P.set(q.c.x, q.c.y + 0.3, q.c.z);
      pon('burbuja', P, Q.identity(), E.set(r, r * 0.45, r), C2.copy(ROJO).multiplyScalar(1 - u));
    }
    while (fx.length) {
      const f = fx.shift();
      if (abs(f.x - cam.position.x) + abs(f.z - cam.position.z) < 260) revienta(f);
    }
  } else fx.length = 0;
  for (const k in mallas) {
    const I = mallas[k],
      n = I.userData.n;
    I.visible = n > 0;
    I.count = n;
    if (!n) continue;
    I.instanceMatrix.needsUpdate = true;
    if (I.instanceColor) I.instanceColor.needsUpdate = true;
  }
};
const P2 = new T.Vector3();
const C2 = new T.Color();
/* para calentar los materiales antes de la salida: todo a la vista un instante */
export const muestraHab = (si) => {
  if (!EST.hab) return;
  if (!mallas.caja) armar();
  for (const k in mallas) {
    mallas[k].visible = si;
    mallas[k].count = si ? 1 : 0;
  }
};
