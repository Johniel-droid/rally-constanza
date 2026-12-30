import { comun } from '../render/recursos.js';
import CARTELES from '../../arte/carteles.jpg';
import * as T from 'three';
import { band, inst } from './bandas.js';
import { EST } from '../nucleo/estado.js';
import { abs, min } from '../nucleo/mate.js';
import { K, hole, place, riel, surf } from '../pistas/pista.js';
import { col } from '../render/escena.js';
import { box, merge, std, tex } from '../render/geometria.js';
import { M } from '../render/materiales.js';

export const malla = (p, c, u, ix, m, no) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  if (c) g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  if (u) g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  if (no) g.setAttribute('normal', new T.Float32BufferAttribute(no, 3));
  else g.computeVertexNormals();
  const o = new T.Mesh(g, m);
  o.receiveShadow = true;
  return o;
};
export const letrero = (w, h, txt, bg, fg, px = 128) =>
  tex(Math.round((px * w) / h), px, (g, W2, H2) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W2, H2);
    g.fillStyle = fg;
    let f = H2 * 0.66;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    do {
      g.font = `italic 900 ${f}px Kanit,Arial`;
      f -= 2;
    } while (g.measureText(txt).width > W2 * 0.88);
    g.fillText(txt, W2 / 2, H2 / 2 + H2 * 0.04);
  });
/* carteles de los patrocinadores (arte hecho con ForgeGUI): una hoja con cuatro franjas */
export const CART = [0, 1, 2, 3].map(
  () => new T.MeshStandardMaterial({ roughness: 0.75, side: T.DoubleSide, color: 0xffffff }),
);
{
  const im = new Image();
  im.onload = () =>
    CART.forEach((m, i) => {
      const h = im.height / 4;
      m.map = m.emissiveMap = tex(1024, 144, (g, w, H2) => g.drawImage(im, 0, i * h + 1, im.width, h - 2, 0, 0, w, H2));
      m.emissive.setScalar(0.3);
      m.needsUpdate = true;
    });
  im.src = CARTELES;
}
/* carretera: rayas pintadas y barandas */
export const rayas = () => {
  const tira = (d0, w, on, c, y0, alto) => {
    for (let c0 = 0; c0 < EST.N - 2; c0 += 60) {
      const p = [],
        k = [],
        ix = [];
      for (let i = c0; i < min(EST.N - 2, c0 + 60); i++) {
        if (!on(i)) continue;
        const b = p.length / 3;
        for (const s of [i, i + 1])
          for (const e of alto ? [0, 1] : [-1, 1]) {
            const a = place(s, d0 + (alto ? 0 : e * w));
            p.push(a.x, surf(s, d0 + (alto ? 0 : e * w)) + y0 + (alto ? e * alto : 0), a.z);
            k.push(c.r, c.g, c.b);
          }
        ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      }
      if (ix.length) {
        const z = place(c0, 0).z,
          o = malla(p, k, null, ix, alto ? RI : M.plain);
        o.castShadow = !!alto;
        band(o, z - 20, z + 80);
      }
    }
  };
  const am = col(0xe0a92a),
    bl = col(0xd9d9d2),
    seco = (i) => !(hole[i] > 0.05);
  tira(0.0, 0.07, (i) => seco(i) && (abs(K[i]) > 0.012 || i % 9 < 4), am, 0.035);
  for (const e of [-1, 1]) tira(e * 3.32, 0.055, seco, bl, 0.035);
  const ps = [];
  for (const e of [-1, 1]) {
    const on = (i) => !!(riel[i] & (e > 0 ? 1 : 2));
    tira(e * 5.5, 0, on, col(0xc2c8ca), 0.42, 0.32);
    for (let i = 0; i < EST.N; i += 3)
      if (on(i)) {
        const a = place(i, e * 5.58);
        ps.push({ x: a.x, y: surf(i, e * 5.58) + 0.3, z: a.z, ry: a.h });
      }
  }
  inst(merge([{ g: box(0.09, 1, 0.12), c: 0x8d9496 }]), M.world, ps);
};
const RI = std({ side: T.DoubleSide, roughness: 0.4, metalness: 0.55, flatShading: false });
comun([RI, CART]);
