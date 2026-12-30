import { navegador, abrir, huella } from './comun.mjs';
const B = await navegador(),
  arch = process.argv[2] || 'dist/index.html';
const pg = await abrir(B, arch, { red: 'three' });
const o = {};
for (const v of [0, 1])
  for (const w of [1, 2, 3, 4, 5])
    for (const m of ['tt', 'race']) o[`${v ? 'moto' : 'carro'}-${w}-${m}`] = await huella(pg, v, w, m);
console.log(JSON.stringify(o, null, 1));
if (pg.errores.length) console.error('ERRORES', [...new Set(pg.errores)]);
await B.close();
