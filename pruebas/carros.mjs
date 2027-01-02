// cifras de cada carro en llano y tiempos en cada tramo con el mismo piloto:  node pruebas/carros.mjs [archivo] [tramos]
import { abrir, navegador } from './comun.mjs';
const B = await navegador();
const pg = await abrir(B, process.argv[2] || 'dist/index.html', { guardado: '{"v":7,"fab":2,"cal":4}' });
const n = ['Cordillera', 'Jíbaro', 'Huracán', 'Yaque', 'Cibao', 'Ciclón', 'Colibrí', 'Conuco', 'Malecón', 'Cometa'];
for (let i = 0; i < n.length; i++) {
  const a = JSON.parse(await pg.evaluate((i) => rally.banco('asfalto', i), i)),
    t = JSON.parse(await pg.evaluate((i) => rally.banco('tierra', i), i));
  console.log(
    n[i].padEnd(11),
    `0-60 ${a.c60} · 0-100 ${a.c100} · 0-140 ${a.c140} · punta ${a.punta} · frena ${a.freno100} m · asfalto ${a.v22.g} g · tierra ${t.v22.g} g, 0-100 ${t.c100}, frena ${t.freno100} m, deriva ${t.v14.deriva}° · gira en ${a.v22.giro15grados} s`,
    JSON.stringify(a.fin),
  );
}
if (process.argv[3]) {
  const L = process.argv[3] === 'todos' ? null : process.argv[3].split(',').map(Number);
  const r = await pg.evaluate((L) => {
    const o = [];
    for (let k = 1; k < rally.STAGES.length; k++)
      if (!L || L.includes(k)) o.push([rally.STAGES[k].name, rally.cronos(k)]);
    return o;
  }, L);
  const g = n.map(() => 0);
  for (const [nom, t] of r) {
    const m = Math.min(...t);
    t.forEach((x, i) => (g[i] += x));
    console.log(nom.padEnd(16), t.map((x) => x.toFixed(1).padStart(6) + (x === m ? '*' : ' ')).join(' '));
  }
  console.log('suma'.padEnd(16), g.map((x) => x.toFixed(1).padStart(6) + ' ').join(' '));
}
await B.close();
