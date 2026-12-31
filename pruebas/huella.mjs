import { navegador, abrir, huella } from './comun.mjs';
const B = await navegador(),
  arch = process.argv[2] || 'dist/index.html';
const pg = await abrir(B, arch, { red: 'three' });
const o = {};
for (const w of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  for (const m of ['tt', 'race']) o[`${w}-${m}`] = await huella(pg, w, m);
console.log(JSON.stringify(o, null, 1));
if (pg.errores.length) console.error('ERRORES', [...new Set(pg.errores)]);
await B.close();
