import * as T from 'three';
import { comun } from '../render/recursos.js';
import { S, cam } from '../render/escena.js';

/* ═════════ MENOS LLAMADAS DE DIBUJO, MISMO CARRO ═════════
   Un rival son unas 45 mallas. Mientras nadie lo toca se dibuja como una sola malla por material, con los mismos
   vértices. Al chocar vuelve a sus piezas sueltas, para que se abolle y las pierda, y se junta de nuevo ya abollado. Las ruedas de todos los rivales van en una tanda por modelo de rin. */
const CAPA = 0;
const inv = new T.Matrix4();
const rel = new T.Matrix4();
const v3 = new T.Vector3();
const nm = new T.Matrix3();
/* focos y testigos: colores fijos, así que el color va en los vértices y comparten material */
const LUCES = comun(new T.MeshBasicMaterial({ vertexColors: true }));
const esLuz = (m, o) => o.material.isMeshBasicMaterial && !o.material.map && !m.stop.includes(o);
const LEJOS = 90; // metros: más allá no se distinguen los asientos ni las calcomanías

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
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i)
        .applyMatrix4(rel)
        .toArray(P, (a + i) * 3);
      if (n)
        v3.fromBufferAttribute(n, i)
          .applyMatrix3(nm)
          .normalize()
          .toArray(N, (a + i) * 3);
      if (C && mat === LUCES) o.material.color.toArray(C, (a + i) * 3);
      else if (C) {
        C[(a + i) * 3] = c ? c.getX(i) : 1;
        C[(a + i) * 3 + 1] = c ? c.getY(i) : 1;
        C[(a + i) * 3 + 2] = c ? c.getZ(i) : 1;
      }
      if (U && u) {
        U[(a + i) * 2] = u.getX(i);
        U[(a + i) * 2 + 1] = u.getY(i);
      }
    }
    const k = g.index ? g.index.count : p.count;
    for (let i = 0; i < k; i++) I[b + i] = a + (g.index ? g.index.getX(i) : i);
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
};
export const separar = (m) => {
  const F = m.fus;
  if (!F) return;
  if (!F.on) return;
  F.on = false;
  F.l.forEach((o) => o.layers.enable(CAPA));
  vaciar(m);
};
/* prepara un carro para dibujarse junto; `aparte` son las piezas que se mueven o cambian y siguen sueltas */
export const fundir = (m, aparte = []) => {
  if (m.moto) return;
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
    I.castShadow = true;
    I.frustumCulled = false;
    I.count = 0;
    TANDA.set(o.geometry, I);
    S.add(I);
  }
  o.layers.disable(CAPA);
  if (I.count < MAXR) I.setMatrixAt(I.count++, o.matrixWorld);
};
/* una vez por cuadro, con todos ya en su sitio */
export const agrupar = (carros) => {
  for (const I of TANDA.values()) I.count = 0;
  let turno = true; // juntar cuesta unos milisegundos: uno por cuadro
  for (const m of carros) {
    if (!m.root.visible) continue;
    if (m.moto) {
      for (const G of [m.front, m.rear]) {
        G.updateWorldMatrix(true, false);
        for (const o of G.children) (o.updateWorldMatrix(false, false), rueda(o));
      }
      continue;
    }
    const F = m.fus;
    if (!F) continue;
    if (F.on && F.noche !== m.pod.visible) separar(m);
    if (!F.on && turno) {
      juntar(m);
      turno = false;
    }
    const cerca = m.mio || m.root.position.distanceTo(cam.position) < LEJOS;
    for (const o of F.G.children) o.visible = cerca || o.castShadow || o.material.transparent;
    for (const r of m.rus) {
      if (!r.G.visible) continue;
      r.G.updateWorldMatrix(true, true);
      for (const o of r.Gi.children) rueda(o);
    }
  }
  for (const I of TANDA.values()) {
    I.visible = I.count > 0;
    I.instanceMatrix.needsUpdate = true;
  }
};
