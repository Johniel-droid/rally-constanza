import { R } from './escena.js';

/* ═════════ RECURSOS DE LA GRÁFICA ═════════
   Regla única: lo que cuelga de un objeto muere con él. `soltar(objeto)` lo quita de la escena y libera sus
   geometrías, materiales, texturas y lienzos. Lo que varios objetos comparten (el asfalto, las hojas, la
   pintura) se marca una vez con `comun(...)` y no se toca nunca. */
const COMUN = new WeakSet();
export const comun = (x) => {
  if (!x || typeof x !== 'object') return x;
  if (x.isMaterial || x.isBufferGeometry || x.isTexture) COMUN.add(x);
  else for (const v of Object.values(x)) comun(v);
  return x;
};
const texturas = (m) => {
  const l = Object.values(m).filter((v) => v && v.isTexture);
  for (const u of Object.values(m.uniforms || {})) if (u && u.value && u.value.isTexture) l.push(u.value);
  return l;
};
const tirarMaterial = (m) => {
  if (!m || COMUN.has(m)) return;
  // el mapa de reflejos es de la escena, no del material
  for (const t of texturas(m)) if (t !== m.envMap && !COMUN.has(t)) t.dispose();
  m.dispose();
};
export const soltar = (raiz) => {
  if (!raiz) return;
  if (raiz.parent) raiz.parent.remove(raiz);
  raiz.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.skeleton) o.skeleton.dispose();
    if (o.geometry && !COMUN.has(o.geometry)) o.geometry.dispose();
    if (o.material) [].concat(o.material).forEach(tirarMaterial);
  });
};
/* lo que ocupa ahora mismo la gráfica; las pruebas comprueban que no crezca */
export const censo = () => ({
  texturas: R.info.memory.textures,
  geometrias: R.info.memory.geometries,
  programas: R.info.programs.length,
});
