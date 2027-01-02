// cómo se comporta cada piso con el Cordillera 4 en llano:  node pruebas/banco.mjs
import { abrir, navegador } from './comun.mjs';
const B = await navegador();
const pg = await abrir(B, process.argv[2] || 'dist/index.html', { guardado: '{"v":7,"fab":2,"cal":4}' });
for (const p of [
  'asfalto',
  'asfaltoM',
  'tierra',
  'suelta',
  'humeda',
  'grava',
  'arena',
  'escarcha',
  'nieve',
  'hielo',
  'barro',
  'hierba',
]) {
  const r = JSON.parse(await pg.evaluate((p) => rally.banco(p), p));
  console.log(
    p.padEnd(10),
    `0-100 ${r.c100} s · frenado ${r.freno100} m · lateral ${r.v14.g} g a 50, ${r.v22.g} g a 80 · deriva ${r.v14.deriva}°`,
  );
}
await B.close();
