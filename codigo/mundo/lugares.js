import * as T from 'three';
import { band, inst } from './bandas.js';
import { bushG } from './plantas.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, cos, floor, hsh, max, min, rng, sin } from '../nucleo/mate.js';
import { ST, START, TH, Y, at, bump, hole, near, obstacles, place } from '../pistas/pista.js';
import { S, anim, cam, col, mix } from '../render/escena.js';
import { bola, box, cyl, jig, merge, pegar, tex } from '../render/geometria.js';
import { M } from '../render/materiales.js';

/* ───────── LUGARES: lo que hace reconocible cada tramo ───────── */
export let vivos = [];
export const lugares = () => {
  vivos = [];
  const r = rng(ST.seed + 7),
    tm = ST.tema,
    pon = (P, s, d, o = {}) => {
      const w = place(s, d),
        n = near(w.x, w.z);
      if (abs(n.d) < abs(d) * 0.7 || at(hole, n.s) > 0) return null;
      const m = new T.Mesh(merge(P), o.m || M.plain);
      m.position.set(w.x, Y(w.x, w.z) + (o.y || 0), w.z);
      m.rotation.y = w.h + (o.r || 0);
      m.castShadow = m.receiveShadow = true;
      band(m, w.z - 14, w.z + 14);
      const q = o.q || (abs(d) < 34 && abs(d) > 10 ? 2.4 : 0);
      if (q) obstacles.push({ x: w.x, z: w.z, s: n.s, y: m.position.y, rr: q, alto: 3, k: 'casa' });
      return m;
    },
    luz = (g, c) => ({ g, c: new T.Color(...c) });
  const casa = (c, t) => {
    const P = [
      { g: box(5, 2.6, 4, 0, 1.2, 0), c },
      { g: box(5.05, 0.3, 4.05, 0, 0.05, 0), c: 0x8d8478 },
      { g: box(0.9, 1.9, 0.1, -0.9, 1, 2.02), c: 0x5a3a24 },
      { g: box(5.4, 0.1, 1.6, 0, 2.35, 2.7), c: t },
    ];
    for (const e of [-1, 1]) {
      P.push(
        { g: box(5.8, 0.09, 2.7, 0, 3.1, e * 1.18, e * 0.5), c: t },
        { g: cyl([e * 2.5, 0, 3.3], [e * 2.5, 2.3, 3.3], 0.06, 0.06, 5), c: 0xf3eee2 },
      );
      P.push({ g: box(0.9, 0.9, 0.1, 0.6 + e * 0.75 + 0.5, 1.45, 2.02), c: e > 0 ? 0x2e4a58 : 0xf3eee2 });
    }
    for (let i = 0; i < 9; i++) P.push({ g: box(0.03, 2.4, 0.02, -2.4 + i * 0.6, 1.25, 2.02), c: mix(c, 0, 0.25) });
    P.push({
      g: new T.CylinderGeometry(0.01, 2.02, 0.95, 3, 1)
        .rotateY(PI / 2)
        .scale(1.23, 1, 1)
        .translate(0, 2.9, 0),
      c,
    });
    return P;
  };
  // camioneta y banderas en las zonas de público
  const cam4 = (c) => {
    const P = [
      { g: box(1.85, 0.55, 4.6, 0, 0.85, 0), c },
      { g: box(1.7, 0.62, 1.7, 0, 1.42, 0.2), c },
      { g: box(1.74, 0.42, 1.3, 0, 1.45, 0.2), c: 0x1c2a33 },
      { g: box(1.5, 0.42, 1.74, 0, 1.45, 0.2), c: 0x1c2a33 },
      { g: box(1.6, 0.3, 1.9, 0, 1.1, -1.3), c: 0x24272b },
      { g: box(1.9, 0.18, 0.12, 0, 0.68, 2.32), c: 0x2b2f33 },
      { g: box(0.35, 0.16, 0.06, 0.62, 0.95, 2.31), c: 0xfff3c8 },
      { g: box(0.35, 0.16, 0.06, -0.62, 0.95, 2.31), c: 0xfff3c8 },
    ];
    for (const e of [-1, 1])
      for (const z of [-1.45, 1.45])
        P.push(
          { g: new T.CylinderGeometry(0.41, 0.41, 0.28, 14).rotateZ(PI / 2).translate(e * 0.85, 0.41, z), c: 0x191817 },
          { g: new T.CylinderGeometry(0.2, 0.2, 0.3, 8).rotateZ(PI / 2).translate(e * 0.85, 0.41, z), c: 0xb9bec2 },
        );
    return P;
  };
  [START + 30, EST.FIN - 28, EST.FIN + 22].concat(EST.lips.map((l) => l.s - 8)).forEach((s, i) =>
    pon(cam4([0xe9e4d6, 0xb5342a, 0x2f5f8f, 0x3f6b45, 0xd9a62e][i % 5]), s, (i % 2 ? 1 : -1) * (14.5 + r() * 2), {
      r: (r() - 0.5) * 1.4 + PI / 2,
      m: M.world,
      q: 1.5,
    }),
  );
  const fm = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.8,
    map: tex(180, 120, (g) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 180, 120);
      g.fillStyle = '#17346e';
      g.fillRect(0, 0, 76, 46);
      g.fillRect(104, 74, 76, 46);
      g.fillStyle = '#c4202c';
      g.fillRect(104, 0, 76, 46);
      g.fillRect(0, 74, 76, 46);
    }),
  });
  fm.onBeforeCompile = (q) => {
    q.uniforms.tm = anim;
    q.vertexShader =
      'uniform float tm;\n' +
      q.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.z+=sin(position.x*3.2-tm*6.)*.16*(position.x+.9);',
      );
  };
  for (const [s, d] of [
    [START + 14, -7.4],
    [START + 14, 7.4],
    [EST.FIN + 5, -7.4],
    [EST.FIN + 5, 7.4],
  ]) {
    const p = pon([{ g: cyl([0, -0.5, 0], [0, 6.2, 0], 0.05, 0.035, 6), c: 0xe6e6e2 }], s, d, { m: M.world });
    if (p) {
      const f = new T.Mesh(new T.PlaneGeometry(1.8, 1.2, 12, 2), fm);
      f.position.set(0.95, 5.5, 0);
      f.castShadow = true;
      p.add(f);
      p.rotation.y = -0.5;
    }
  }
  if (tm === 'tierra') {
    // siembras, invernaderos y casitas de madera
    const c = [],
      tr = [];
    for (let k = 0; k < 9; k++) {
      const e = k % 2 ? 1 : -1,
        w = place(110 + (k * (EST.N - 260)) / 9, e * (36 + r() * 8));
      if (abs(near(w.x, w.z).d) < 26) continue;
      const cc2 = [0x6fae3a, 0xb3cf4a, 0x8a3f6a, 0x4f9a48][k % 4];
      for (let i = 0; i < 11; i++)
        for (let j = 0; j < 15; j++) {
          const x = w.x + (i - 5) * 1.7,
            z = w.z + (j - 7) * 1.35;
          c.push({ x, y: Y(x, z) + 0.05, z, k: 0.5 + r() * 0.18, ry: r() * 6, c: cc2 });
        }
    }
    inst(bushG[0], M.hoja, c, false, true);
    for (let k = 0; k < (ST.reg && !ST.mx ? 0 : 6); k++) {
      const P = [];
      for (let i = 0; i < 3; i++) {
        P.push({
          g: new T.CylinderGeometry(3, 3, 20, 12, 1, true, -PI / 2, PI).rotateX(-PI / 2).translate(i * 6.2, 0.2, 0),
          c: 0xe9efe8,
        });
        for (let j = 0; j < 6; j++)
          P.push({ g: new T.TorusGeometry(3.03, 0.06, 4, 12, PI).translate(i * 6.2, 0.2, -10 + j * 4), c: 0xaab4b4 });
      }
      pon(P, 170 + (k * (EST.N - 330)) / 6, (k % 2 ? -1 : 1) * (60 + r() * 10), { r: r() * 0.5 });
    }
    for (let k = 0; k < 7; k++)
      pon(
        casa([0x3f9b93, 0xe07b3a, 0xd9b23a, 0xc4566a, 0x4f82b8][k % 5], 0x9aa3a6),
        140 + (k * (EST.N - 280)) / 7,
        (k % 2 ? 1 : -1) * (24 + r() * 5),
        { r: ((k % 2 ? -1 : 1) * PI) / 2 + (r() - 0.5) * 0.6, m: M.plain },
      );
  }
  if (tm === 'arena') {
    // molinos de viento, salinas y ranchos de cana
    for (let k = 0; k < 9; k++) {
      const w = place(120 + (k * (EST.N - 100)) / 9, (k % 2 ? 1 : -1) * (70 + r() * 45)),
        g = new T.Group(),
        t = new T.Mesh(
          merge([
            { g: cyl([0, -4, 0], [0, 34, 0], 0.95, 0.5, 10), c: 0xf4f4ef },
            { g: box(1.3, 1.3, 3.4, 0, 34.4, 0.3), c: 0xf4f4ef },
          ]),
          M.plain,
        ),
        P = [{ g: bola(0.7, 0, 0, 0), c: 0xf4f4ef }];
      for (let i = 0; i < 3; i++)
        P.push({
          g: box(0.9, 15, 0.16, 0.15, 7.9, 0).applyMatrix4(new T.Matrix4().makeRotationZ((i * 2 * PI) / 3)),
          c: 0xfafaf5,
        });
      const b = new T.Mesh(merge(P), M.plain);
      b.position.set(0, 34.4, 2.2);
      t.castShadow = b.castShadow = true;
      g.add(t, b);
      g.position.set(w.x, Y(w.x, w.z), w.z);
      g.rotation.y = PI + 0.5;
      band(g, w.z - 16, w.z + 16);
      vivos.push((dt) => (b.rotation.z += dt * (1.1 + k * 0.05)));
    }
    for (let k = 0; k < 7; k++) {
      const P = [{ g: new T.ConeGeometry(3, 2.1, 8).translate(0, 3.2, 0), c: 0xa98a52 }];
      for (let i = 0; i < 6; i++)
        P.push({
          g: cyl([cos(i) * 2.1, -0.4, sin(i) * 2.1], [cos(i) * 2.1, 2.4, sin(i) * 2.1], 0.08, 0.08, 5),
          c: 0x7a5a3a,
        });
      P.push({ g: box(1.8, 0.1, 1.1, 0, 0.9, 0), c: 0x8a6a45 });
      pon(P, 150 + (k * (EST.N - 280)) / 7, (k % 2 ? -1 : 1) * (21 + r() * 7));
    }
    for (let k = 0; k < 8; k++)
      pon(
        [
          { g: jig(new T.ConeGeometry(3.2, 2.6, 9), 0.3, k).translate(0, 1, 0), c: 0xfbfaf5 },
          { g: jig(new T.ConeGeometry(2.3, 1.9, 9), 0.3, k + 4).translate(4, 0.7, 1), c: 0xf2f1ec },
        ],
        200 + (k * (EST.N - 330)) / 8,
        (k % 2 ? 1 : -1) * (42 + r() * 14),
      );
  }
  if (tm === 'lodo' || tm === 'asfalto') {
    // cabañas en A, parapentes y charcos
    for (let k = 0; k < 7; k++) {
      const P = [{ g: box(4.2, 0.3, 6, 0, 0.2, 0), c: 0x6b4a30 }];
      for (const e of [-1, 1]) P.push({ g: box(0.16, 6, 6.2, e * 1.45, 2.7, 0, 0, 0, e * 0.51), c: 0x8c3a2c });
      P.push(
        {
          g: new T.CylinderGeometry(0.01, 2.95, 4.9, 3, 1).rotateY(PI).scale(1, 1, 0.05).translate(0, 2.6, 2.6),
          c: 0xb98350,
        },
        { g: box(1.1, 1.9, 0.1, 0, 1.2, 2.95), c: 0x4a2f1f },
      );
      pon(P, 140 + (k * (EST.N - 280)) / 7, (k % 2 ? 1 : -1) * (25 + r() * 6), {
        r: ((k % 2 ? -1 : 1) * PI) / 2 + (r() - 0.5) * 0.7,
      });
    }
    for (let k = 0; k < 4; k++) {
      const g = new T.Group(),
        c = [0xf2b61c, 0xe8431c, 0x2f7fd0, 0xf4efe4][k],
        P = [];
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.2;
        P.push({ g: box(1.05, 0.16, 2, sin(a) * 5, cos(a) * 5 - 1.2, 0, 0, 0, -a), c: i % 2 ? c : 0xffffff });
      }
      for (const e of [-4, -1, 1, 4])
        P.push({ g: cyl([sin(e * 0.2) * 5, cos(e * 0.2) * 5 - 1.3, 0], [0, -3.4, 0], 0.015, 0.015, 3), c: 0x333333 });
      P.push({ g: bola(0.4, 0, -3.8, 0, 0.7, 1.3, 0.7, 6), c: 0x26303f });
      g.add(new T.Mesh(merge(P), M.plain));
      const q = place(((k + 0.6) * EST.N) / 4.3, 0);
      EST.W.add(g);
      vivos.push((dt, t) => {
        const a = t * 0.09 + k * 2;
        g.position.set(q.x + cos(a) * 52, Y(q.x, q.z) + 38 + k * 5 + sin(t * 0.4 + k) * 3, q.z + sin(a) * 52);
        g.rotation.set(0, -a + PI, 0.22);
        g.visible = abs(g.position.z - cam.position.z) < 260;
      });
    }
    const cm = new T.MeshStandardMaterial({
      color: col(0x4a3524),
      roughness: 0.08,
      metalness: 0.1,
      envMap: EST.env,
      envMapIntensity: 0.55,
      transparent: true,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    charcos = [];
    let junta = [];
    const echar = () => {
      if (!junta.length) return;
      const m = new T.Mesh(pegar(junta), cm);
      m.receiveShadow = true;
      band(m, 0, 0);
      junta = [];
    };
    for (let k = 0; k < (tm === 'lodo' ? 46 : 0); k++) {
      const s = 60 + r() * (EST.N - 160),
        d = (r() - 0.5) * 5.4,
        i = floor(s);
      if (bump[i] > 0.02 || hole[i] > 0 || hole[min(EST.N - 1, i + 4)] > 0) continue;
      const w = place(s, d),
        g = new T.CircleGeometry(1, 16).rotateX(-PI / 2),
        A = g.attributes.position,
        rx = 0.6 + r() * 0.9,
        rz = 0.9 + r() * 1.9;
      let top = -1e9;
      for (let q = 0; q < A.count; q++) {
        const j = 0.75 + 0.5 * hsh(q % 16, k),
          x = w.x + A.getX(q) * rx * j,
          z = w.z + A.getZ(q) * rz * j;
        A.setXYZ(q, x, Y(x, z) + 0.045, z);
      }
      g.computeVertexNormals();
      const N2 = g.attributes.normal;
      for (let q = 0; q < N2.count; q++) N2.setXYZ(q, 0, 1, 0);
      junta.push(g);
      if (junta.length === 6) echar();
      charcos.push({ x: w.x, z: w.z, r: max(rx, rz) * 0.8 });
    }
    echar();
  }
  if (tm === 'escarcha') {
    // pirámides, cabañas encendidas, fogatas y bombillas
    const hot = [2.6, 1.5, 0.5];
    for (let k = 0; k < (ST.reg ? 0 : 4); k++)
      pon(
        [
          { g: new T.ConeGeometry(6.5, 8.5, 4).rotateY(PI / 4).translate(0, 3.2, 0), c: 0x9aa3ab },
          { g: box(10, 0.7, 10, 0, -0.4, 0), c: 0x7a828a },
          { g: box(1.3, 2, 0.3, 0, 1, 4.4, -0.0), c: 0x2b2f36 },
        ],
        240 + (k * (EST.N - 300)) / 4,
        (k % 2 ? 1 : -1) * 36,
        { r: 0.4, m: M.world },
      );
    for (let k = 0; k < 7; k++) {
      const s = 130 + (k * (EST.N - 260)) / 7,
        d = (k % 2 ? -1 : 1) * (23 + r() * 5),
        ry = ((k % 2 ? 1 : -1) * PI) / 2 + (r() - 0.5) * 0.6;
      const m = pon(casa(0x6b4a34, 0xc9d3da), s, d, { r: ry });
      if (m) {
        const v = new T.Mesh(
          merge([luz(box(0.8, 0.8, 0.06, 0.35, 1.45, 2.08), hot), luz(box(0.8, 0.8, 0.06, 1.85, 1.45, 2.08), hot)]),
          new T.MeshBasicMaterial({ vertexColors: true }),
        );
        m.add(v);
      }
    }
    const bu = [],
      fz = EST.notes
        .filter((q) => q.f === 'cresta' || q.f === 'salto' || q.f === 'vado')
        .map((q) => q.s + 20)
        .concat([START + 6, EST.FIN - 4]);
    for (const z of fz)
      for (const e of [-1, 1])
        for (let k = 0; k < 26; k++) {
          const s = z - 19 + k * 1.5,
            t = (k % 6) / 6,
            w = place(s, e * 7.2);
          if (at(hole, s) > 0 || s < 3 || s > EST.N - 3) continue;
          bu.push({
            x: w.x,
            y: Y(w.x, w.z) + 2.5 - 0.5 * 4 * t * (1 - t),
            z: w.z,
            c: new T.Color(2.8, 1.55 + 0.5 * (k % 2), 0.5 + 0.5 * (k % 2)),
          });
        }
    inst(new T.IcosahedronGeometry(0.085, 0), new T.MeshBasicMaterial({ color: 0xffffff }), bu, false);
    fogatas = fz.map((z, i) => {
      const w = place(z + 3, (i % 2 ? -1 : 1) * 11);
      return { x: w.x, y: Y(w.x, w.z), z: w.z };
    });
    inst(
      merge(
        [0, 1, 2].map((i) => ({
          g: cyl([cos(i * 2) * 0.5, 0, sin(i * 2) * 0.5], [-cos(i * 2) * 0.3, 0.5, -sin(i * 2) * 0.3], 0.08, 0.06, 5),
          c: 0x3b2417,
        })),
      ),
      M.world,
      fogatas,
    );
  } else fogatas = [];
  if (tm !== 'lodo') charcos = [];
  // bandada de aves
  if (!TH.night) {
    const P = [];
    for (let i = 0; i < 9; i++)
      for (const e of [-1, 1]) {
        const x = (i % 2 ? 1 : -1) * i * 0.95,
          z = -i * 0.8;
        P.push(x, 0, z + 0.22, x, 0, z - 0.22, x + e * 1.05, 0.16, z - 0.12);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col(0x2a2f33), side: T.DoubleSide }));
    m.material.onBeforeCompile = (q) => {
      q.uniforms.tm = anim;
      q.vertexShader =
        'uniform float tm;\n' +
        q.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nif(position.y>.1)transformed.y+=sin(tm*9.+position.z*2.)*.62;',
        );
    };
    m.frustumCulled = false;
    EST.W.add(m);
    vivos.push((dt, t) => {
      const a = t * 0.13;
      m.position.set(
        cam.position.x + cos(a) * 46,
        cam.position.y + 24 + sin(t * 0.3) * 3,
        cam.position.z + 55 + sin(a) * 34,
      );
      m.rotation.y = -a;
    });
  }
};
let charcos = [];
export let fogatas = [];
export const fogL = new T.PointLight(0xff8a3a, 0, 22, 1.6);
S.add(fogL);
