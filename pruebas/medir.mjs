/* Mide como en un equipo lento: node pruebas/medir.mjs archivo calidad tramo [pintar]
   Sin «pintar»: solo procesador, con freno de 6 veces. Con «pintar»: lo que tarda un cuadro con gráfica por programa. */
import { resolve } from 'node:path';
import { LISTO, navegador } from './comun.mjs';

const [f, cal = '4', tr = '6', pintar] = process.argv.slice(2);
const B = await navegador();
const c = await B.newContext({ viewport: pintar ? { width: 1280, height: 600 } : { width: 760, height: 360 } });
const p = await c.newPage();
p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.addInitScript(
  ([g, mudo]) => {
    localStorage.setItem('rally-constanza-2', g);
    if (!mudo) return;
    for (const K of [WebGL2RenderingContext, WebGLRenderingContext])
      for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
        if (K.prototype[k]) K.prototype[k] = () => {};
  },
  [JSON.stringify({ v: process.env.V ? +process.env.V : 9, fab: 2, stage: +tr, cal: +cal, modo: 'race' }), !pintar],
);
if (!pintar) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 6 });
let t = Date.now();
await p.goto('file://' + resolve(f));
await p.waitForFunction(LISTO, null, { timeout: 200000 });
const carga = Date.now() - t;
const r = await p.evaluate((pintar) => {
  rally.D.hold = true;
  rally.semilla = 5;
  let t = performance.now();
  rally.start('race');
  const arranque = Math.round(performance.now() - t);
  rally.D.auto = 0.85;
  for (let i = 0; i < 460; i++) rally.tick(1 / 60);
  // los carros se juntan y se simplifican uno por cuadro, durante la cuenta
  for (let i = 0; i < 40; i++) {
    rally.tick(1 / 60);
    rally.render();
  }
  const g = rally.R.getContext(),
    b = new Uint8Array(4),
    L = [],
    n = pintar ? 25 : 360;
  // los espejos se dibujan aparte: se cuenta el cuadro completo
  rally.R.info.autoReset = false;
  let ll = 0,
    tri = 0;
  for (let k = 0; k < n; k++) {
    rally.R.info.reset();
    if (pintar) for (let i = 0; i < 6; i++) rally.tick(1 / 60);
    t = performance.now();
    if (!pintar) rally.tick(1 / 30);
    rally.render();
    if (pintar) g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b);
    L.push(performance.now() - t);
    ll += rally.R.info.render.calls;
    tri += rally.R.info.render.triangles;
  }
  L.sort((x, y) => x - y);
  return {
    arranque,
    cuadro: +L[n >> 1].toFixed(1),
    p95: +L[(n * 0.95) | 0].toFixed(1),
    llamadas: (ll / n) | 0,
    triangulos: (tri / n) | 0,
  };
}, !!pintar);
console.log(`calidad ${cal} tramo ${tr}`, JSON.stringify({ carga, ...r }));
await B.close();
