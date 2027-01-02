import * as T from 'three';
import { comun } from '../render/recursos.js';
import { EST } from '../nucleo/estado.js';
import { R, S, cam, col, sun } from '../render/escena.js';
import { rebajar } from './lejano.js';

/* ═════════ MENOS LLAMADAS DE DIBUJO, MISMO CARRO ═════════
   Un rival son unas 45 mallas. Mientras nadie lo toca se dibuja como una sola malla por material, con los mismos
   vértices. Al chocar vuelve a sus piezas sueltas, para que se abolle y las pierda, y se junta de nuevo ya abollado. Las ruedas de todos los rivales van en una tanda por modelo de rin. */
const CAPA = 0;
const inv = new T.Matrix4();
const rel = new T.Matrix4();
const nm = new T.Matrix3();
/* focos y testigos: colores fijos, así que el color va en los vértices y comparten material */
const LUCES = comun(new T.MeshBasicMaterial({ vertexColors: true }));
const esLuz = (m, o) => o.material.isMeshBasicMaterial && !o.material.map && !m.stop.includes(o);

const colgado = (o, m) => {
  for (let p = o; p && p !== m.caja; p = p.parent) if (!p.visible) return false;
  return true;
};
const fuentes = (m) => {
  const l = [],
    fuera = new Set([...m.rus.map((r) => r.G), ...m.manos.flatMap((q) => [q.G, q.br]), ...m.fus.aparte]);
  const ir = (o) => {
    if (fuera.has(o)) return;
    if (o.isMesh && !o.isInstancedMesh && colgado(o, m)) l.push(o);
    for (const h of o.children) ir(h);
  };
  for (const h of m.caja.children) if (h !== m.fus.G) ir(h);
  return l;
};
const unir = (l, mat) => {
  const conColor = !!mat.vertexColors,
    conUv = !!mat.map;
  let nv = 0,
    ni = 0;
  for (const o of l) {
    const g = o.geometry;
    nv += g.attributes.position.count;
    ni += g.index ? g.index.count : g.attributes.position.count;
  }
  const P = new Float32Array(nv * 3),
    N = new Float32Array(nv * 3),
    C = conColor ? new Float32Array(nv * 3) : null,
    U = conUv ? new Float32Array(nv * 2) : null,
    I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let a = 0,
    b = 0;
  for (const o of l) {
    const g = o.geometry,
      p = g.attributes.position,
      n = g.attributes.normal,
      c = g.attributes.color,
      u = g.attributes.uv;
    rel.multiplyMatrices(inv, o.matrixWorld);
    nm.getNormalMatrix(rel);
    // cuentas directas sobre los números: esto corre en plena carrera cada vez que un rival choca y se vuelve a juntar
    const e = rel.elements,
      f = nm.elements,
      A = p.array,
      B = n && n.array,
      liso = p.itemSize === 3 && !p.isInterleavedBufferAttribute && !(n && n.isInterleavedBufferAttribute);
    if (!liso) throw new Error('fusión: geometría con otro formato');
    for (let i = 0, q = 0, w = a * 3; i < p.count; i++, q += 3, w += 3) {
      const x = A[q],
        y = A[q + 1],
        z = A[q + 2];
      P[w] = e[0] * x + e[4] * y + e[8] * z + e[12];
      P[w + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      P[w + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (!B) continue;
      const u0 = B[q],
        v0 = B[q + 1],
        w0 = B[q + 2],
        nx = f[0] * u0 + f[3] * v0 + f[6] * w0,
        ny = f[1] * u0 + f[4] * v0 + f[7] * w0,
        nz = f[2] * u0 + f[5] * v0 + f[8] * w0,
        L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      N[w] = nx / L;
      N[w + 1] = ny / L;
      N[w + 2] = nz / L;
    }
    if (C) {
      const k = mat === LUCES ? o.material.color : null,
        cc = !k && c && c.itemSize === 3 && !c.normalized && !c.isInterleavedBufferAttribute ? c.array : null;
      if (cc) C.set(cc.subarray(0, p.count * 3), a * 3);
      else
        for (let i = 0, w = a * 3; i < p.count; i++, w += 3) {
          C[w] = k ? k.r : c ? c.getX(i) : 1;
          C[w + 1] = k ? k.g : c ? c.getY(i) : 1;
          C[w + 2] = k ? k.b : c ? c.getZ(i) : 1;
        }
    }
    if (U && u)
      for (let i = 0, w = a * 2; i < p.count; i++, w += 2) {
        U[w] = u.getX(i);
        U[w + 1] = u.getY(i);
      }
    const k = g.index ? g.index.count : p.count;
    const ix = g.index && g.index.array;
    for (let i = 0; i < k; i++) I[b + i] = a + (ix ? ix[i] : i);
    a += p.count;
    b += k;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(N, 3));
  if (C) g.setAttribute('color', new T.BufferAttribute(C, 3));
  if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2));
  g.setIndex(new T.BufferAttribute(I, 1));
  g.computeBoundingSphere();
  const o = new T.Mesh(g, mat);
  o.castShadow = l[0].castShadow;
  o.receiveShadow = l[0].receiveShadow;
  o.renderOrder = l[0].renderOrder;
  return o;
};
const vaciar = (m) => {
  for (const o of m.fus.G.children.slice()) {
    o.geometry.dispose();
    m.fus.G.remove(o);
  }
  m.fus.lejos = m.fus.sombra = null;
  m.fus.junto = 0;
};
const juntar = (m) => {
  const F = m.fus;
  vaciar(m);
  m.root.updateMatrixWorld(true);
  inv.copy(m.caja.matrixWorld).invert();
  F.l = fuentes(m);
  // las dos luces de freno cambian a la vez: comparten material
  if (m.stop.length > 1) m.stop.forEach((s) => (s.material = m.stop[0].material));
  const por = new Map();
  for (const o of F.l) {
    const mat = esLuz(m, o) ? LUCES : o.material,
      k = mat.uuid + (o.castShadow ? 's' : '');
    if (!por.has(k)) por.set(k, { mat, l: [] });
    por.get(k).l.push(o);
  }
  for (const q of por.values()) F.G.add(unir(q.l, q.mat));
  F.l.forEach((o) => o.layers.disable(CAPA));
  F.noche = m.pod.visible;
  F.on = true;
  if (m.mio) return;
  // las piezas sueltas de un rival (más de cien) salen del árbol: ni se recorren ni se recalculan mientras va junto
  F.hijos = m.caja.children;
  m.caja.children = [F.G];
};
export const separar = (m) => {
  const F = m.fus;
  if (!F) return;
  if (!F.on) return;
  F.on = false;
  if (F.hijos) {
    m.caja.children = F.hijos;
    F.hijos = null;
    m.caja.updateMatrixWorld(true);
  }
  F.l.forEach((o) => o.layers.enable(CAPA));
  vaciar(m);
};
/* prepara un carro para dibujarse junto; `aparte` son las piezas que se mueven o cambian y siguen sueltas */
export const fundir = (m, aparte = []) => {
  if (m.tab && !m.mio) m.tab.o.visible = false; // la pantalla del tablero solo se enciende en el carro del jugador
  m.fus = { G: new T.Group(), aparte: aparte.filter(Boolean), l: [], on: false, noche: false };
  m.caja.add(m.fus.G);
};

/* ── ruedas ── */
const TANDA = new Map();
const MAXR = 32;
export const soltarRuedas = () => {
  for (const I of TANDA.values()) {
    S.remove(I);
    I.dispose();
  }
  TANDA.clear();
};
const rueda = (o) => {
  let I = TANDA.get(o.geometry);
  if (!I) {
    I = new T.InstancedMesh(o.geometry, o.material, MAXR);
    I.castShadow = false; // la sombra la da `ruedaS`
    I.frustumCulled = false;
    I.count = 0;
    TANDA.set(o.geometry, I);
    S.add(I);
  }
  o.layers.disable(CAPA);
  if (I.count < MAXR) I.setMatrixAt(I.count++, o.matrixWorld);
};
/* de lejos: una rueda redonda sin tacos ni rayos, con el color de su rin. Todas en una sola llamada */
const ruedaL = comun(
  (() => {
    const g = new T.LatheGeometry(
        [
          [0.02, -0.09],
          [0.19, -0.09],
          [0.2, -0.105],
          [0.32, -0.09],
          [0.32, 0.09],
          [0.2, 0.105],
          [0.19, 0.09],
          [0.02, 0.09],
        ].map(([r, x]) => new T.Vector2(r, x)),
        12,
      ).rotateZ(Math.PI / 2),
      p = g.attributes.position,
      c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(Math.hypot(p.getY(i), p.getZ(i)) < 0.195 ? 0.8 : 0.012, i * 3, i * 3 + 3);
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    return g;
  })(),
);
export const ruedaLM = comun(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
const RC = new Map();
const ruedaLejos = (Gi, rc) => {
  let I = TANDA.get(ruedaL);
  if (!I) {
    I = new T.InstancedMesh(ruedaL, ruedaLM, MAXR);
    I.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAXR * 3), 3);
    I.castShadow = true;
    I.frustumCulled = false;
    I.count = 0;
    TANDA.set(ruedaL, I);
    S.add(I);
  }
  if (I.count >= MAXR) return;
  let c = RC.get(rc);
  if (!c) RC.set(rc, (c = col(rc)));
  I.setColorAt(I.count, c);
  I.instanceColor.needsUpdate = true;
  I.setMatrixAt(I.count++, Gi.matrixWorld);
};
/* ── figuras que solo hacen sombra ── no se pintan: el dibujo sale de las piezas de verdad, y la sombra de una
   versión sencilla. En el suelo no se distinguen, y antes cada rueda se dibujaba otra vez con todos sus tacos */
const SOLO = comun(new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
SOLO.visible = false; // solo existe mientras se calcula el mapa de sombras
{
  const sombras = R.shadowMap.render;
  R.shadowMap.render = (...a) => {
    SOLO.visible = true;
    sombras(...a);
    SOLO.visible = false;
  };
}
const ruedaSG = comun(new T.CylinderGeometry(0.325, 0.325, 0.2, 12).rotateZ(Math.PI / 2));
const ruedaS = (Gi) => {
  let I = TANDA.get(ruedaSG);
  if (!I) {
    I = new T.InstancedMesh(ruedaSG, SOLO, MAXR);
    I.castShadow = true;
    I.frustumCulled = false;
    I.count = 0;
    TANDA.set(ruedaSG, I);
    S.add(I);
  }
  if (I.count < MAXR) I.setMatrixAt(I.count++, Gi.matrixWorld);
};
const gemelas = (F) => {
  F.sombra = F.lejos
    .filter((o) => o.castShadow)
    .map((o) => {
      const q = new T.Mesh(o.geometry, SOLO);
      q.castShadow = true;
      q.userData.sombra = true;
      F.G.add(q);
      return q;
    });
  F.dan = F.G.children.filter((o) => o.castShadow && !o.userData.lejos && !o.userData.sombra);
  for (const o of F.dan) o.castShadow = false;
};
/* una vez por cuadro, con todos ya en su sitio */
export const agrupar = (carros) => {
  for (const I of TANDA.values()) I.count = 0;
  let turno = true; // juntar y simplificar cuestan unos milisegundos: uno por cuadro
  for (const m of carros) {
    if (!m.root.visible) continue;
    const F = m.fus;
    if (!F) continue;
    if (F.on && F.noche !== m.pod.visible) separar(m);
    if (!F.on && turno) {
      juntar(m);
      turno = false;
    }
    let cerca = !F.on || m.mio;
    if (!cerca) {
      // con un margen, para que en el límite no cambie de una a otra a cada rato
      const d = m.root.position.distanceTo(cam.position) * cam.zoom;
      cerca = d < EST.lod * (F.cerca ? 1.12 : 1);
      if (!cerca && !F.lejos) {
        if (turno) {
          F.lejos = rebajar(m, F.G.children);
          for (const o of F.lejos) F.G.add(o);
          turno = false;
        } else cerca = true;
      }
    }
    F.cerca = cerca;
    // en la cuenta se hace de una vez; en carrera se espera, porque a quien están chocando se le separa enseguida
    if (!m.mio && F.on && sun.castShadow && !F.sombra && ++F.junto > (EST.state === 'run' ? 40 : 0) && turno) {
      if (!F.lejos) {
        F.lejos = rebajar(m, F.G.children);
        for (const o of F.lejos) F.G.add(o);
      }
      gemelas(F);
      turno = false;
    }
    if (F.lejos) for (const o of F.G.children) o.visible = !!o.userData.lejos !== cerca;
    for (const r of m.rus) {
      if (!r.G.visible) continue;
      if (cerca) {
        r.G.updateWorldMatrix(true, true);
        for (const o of r.Gi.children) rueda(o);
        ruedaS(r.Gi);
      } else {
        r.Gi.updateWorldMatrix(true, false);
        ruedaLejos(r.Gi, m.rc);
      }
    }
  }
  for (const I of TANDA.values()) {
    I.visible = I.count > 0;
    I.instanceMatrix.needsUpdate = true;
  }
};
