import * as T from 'three';
import { muestraHab } from './habil.js';
import { ruedaLM } from '../vehiculos/fusion.js';
import { LISO } from '../vehiculos/lejano.js';
import { EST } from '../nucleo/estado.js';
import { vidrioRoto } from '../vehiculos/danos.js';
import { cal, precalentar } from './calidad.js';
import { ST } from '../pistas/pista.js';
import { S } from './escena.js';

/* ═════════ TODO LISTO ANTES DE LA SALIDA ═════════
   La gráfica prepara cada material la primera vez que lo dibuja, y eso detiene el juego un momento. Los de la chapa
   abollada, el vidrio roto o el polvo salían por primera vez en pleno choque: ahí daba el tirón.
   Aquí se dibuja todo una vez, en una imagen de 64 puntos que nadie ve: lo escondido, lo que está fuera de cuadro y los
   materiales que todavía no usa nadie. */
let hecho = '';
export const calentar = () => {
  const k = [EST.pistaK, ST.id, EST.rmK, cal, EST.me.root.uuid].join();
  if (k === hecho) return;
  hecho = k;
  const deja = [],
    tri = new T.BufferGeometry(),
    G = new T.Group();
  tri.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3));
  tri.setAttribute('normal', new T.BufferAttribute(new Float32Array(9), 3));
  tri.setAttribute('color', new T.BufferAttribute(new Float32Array(9), 3));
  const pon = (m, sombra) => {
    if (!m) return;
    const o = new T.Mesh(tri, m);
    o.receiveShadow = sombra;
    G.add(o);
  };
  for (const m of [EST.me, ...EST.rm]) for (const q in m.pin) if (m.pin[q] && m.pin[q].isMaterial) pon(m.pin[q], true);
  pon(LISO, false);
  muestraHab(true);
  const rl = new T.InstancedMesh(tri, ruedaLM, 1);
  rl.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3), 3);
  G.add(rl);
  pon(vidrioRoto, true);
  pon(vidrioRoto, false);
  S.add(G);
  // las luces apagadas siguen apagadas: encenderlas cambiaría los materiales de todos
  const luces = [];
  S.traverseVisible((o) => o.isLight && luces.push(o));
  S.traverse((o) => {
    if (o === S) return;
    deja.push([o, o.visible, o.frustumCulled]);
    o.visible = !o.isLight || luces.includes(o);
    o.frustumCulled = false;
  });
  try {
    precalentar();
  } finally {
    for (const [o, v, f] of deja) {
      o.visible = v;
      o.frustumCulled = f;
    }
    S.remove(G);
    rl.dispose();
    muestraHab(false);
    tri.dispose();
  }
};
