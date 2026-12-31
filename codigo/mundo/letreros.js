import { comun } from '../render/recursos.js';
import CARTELES from '../../arte/carteles.jpg';
import * as T from 'three';
import { band, inst } from './bandas.js';
import { EST } from '../nucleo/estado.js';
import { abs, min } from '../nucleo/mate.js';
import { K, TH, hole, place, riel, rios, surf } from '../pistas/pista.js';
import { dato } from '../pistas/piso.js';
import { col } from '../render/escena.js';
import { box, merge, std, tex } from '../render/geometria.js';
import { M } from '../render/materiales.js';

export const malla = (p, c, u, ix, m, no) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  if (c) g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  if (u) g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setIndex(ix.length !== undefined && ix.BYTES_PER_ELEMENT ? new T.BufferAttribute(ix, 1) : ix);
  if (no) g.setAttribute('normal', new T.Float32BufferAttribute(no, 3));
  else g.computeVertexNormals();
  const o = new T.Mesh(g, m);
  o.receiveShadow = true;
  o.matrixAutoUpdate = false; // va en coordenadas del mundo y no se mueve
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
  const am = col(0xe0a92a),
    bl = col(0xd9d9d2),
    ri = col(0xc2c8ca),
    seco = (i) => !(hole[i] > 0.05) && dato('asf', i) > 0.85,
    hay = (e) => (i) => !!TH.riel && !!(riel[i] & (e > 0 ? 1 : 2)) && !rios.some((q) => abs(q.s - i) < 15),
    // [distancia al centro, medio ancho, dónde va, color, altura, alto]
    PINTURA = [
      [0, 0.07, (i) => seco(i) && (abs(K[i]) > 0.012 || i % 9 < 4), am, 0.035, 0],
      [-3.32, 0.055, seco, bl, 0.035, 0],
      [3.32, 0.055, seco, bl, 0.035, 0],
    ],
    BARANDAS = [
      [-5.5, 0, hay(-1), ri, 0.42, 0.32],
      [5.5, 0, hay(1), ri, 0.42, 0.32],
    ];
  // una malla por cada 120 m para toda la pintura y otra para las barandas de los dos lados
  for (let c0 = 0; c0 < EST.N - 2; c0 += 120)
    for (const l of [PINTURA, BARANDAS]) {
      const p = [],
        k = [],
        ix = [];
      for (const [d0, w, on, c, y0, alto] of l)
        for (let i = c0; i < min(EST.N - 2, c0 + 120); i++) {
          if (!on(i)) continue;
          const b = p.length / 3;
          for (const s of [i, i + 1])
            for (const e of alto ? [0, 1] : [-1, 1]) {
              const d = d0 + (alto ? 0 : e * w),
                a = place(s, d);
              p.push(a.x, surf(s, d) + y0 + (alto ? e * alto : 0), a.z);
              k.push(c.r, c.g, c.b);
            }
          ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
        }
      if (!ix.length) continue;
      const o = malla(p, k, null, ix, l === BARANDAS ? RI : M.plain);
      o.castShadow = l === BARANDAS;
      band(o, 0, 0);
    }
  const ps = [];
  for (const e of [-1, 1])
    for (let i = 0; i < EST.N; i += 3)
      if (hay(e)(i)) {
        const a = place(i, e * 5.58);
        ps.push({ x: a.x, y: surf(i, e * 5.58) + 0.3, z: a.z, ry: a.h });
      }
  inst(merge([{ g: box(0.09, 1, 0.12), c: 0x8d9496 }]), M.world, ps);
};
const RI = std({ side: T.DoubleSide, roughness: 0.4, metalness: 0.55, flatShading: false });
comun([RI, CART]);
