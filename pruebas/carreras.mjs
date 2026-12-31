// carreras seguidas en una misma página, sin recargar: node pruebas/carreras.mjs [cuántas] [archivo]
import { abrir, navegador } from './comun.mjs';
const [N = '100', F = 'dist/index.html'] = process.argv.slice(2);
const B = await navegador();
const pg = await abrir(B, F, { ancho: 640, alto: 360, guardado: '{"cal":1}' });
await pg.evaluate(() => {
  const g = rally.R.getContext();
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {};
});
const R = [];
const t0 = Date.now();
for (let n = 0; n < +N; n++) {
  const r = await pg.evaluate((n) => {
    const veh = n % 2,
      t = (n >> 1) % 6,
      modo = n % 5 === 4 ? 'tt' : 'race';
    window.semilla(1000 + n);
    rally.sv.dano = n % 3 ? 'suave' : 'real';
    rally.sv.mod = n % 6;
    rally.sv.mm = n % 6;
    if ((document.body.dataset.veh === 'moto') !== !!veh) rally.ponerVeh(veh);
    else rally.vestir();
    rally.cambiar(t);
    rally.start(modo);
    rally.D.auto = 0.88 + (n % 7) * 0.02;
    let i = 0,
      malo = '';
    const lim = 60 * 420;
    while (rally.info()[0] !== 'done' && i < lim) {
      rally.tick(1 / 60);
      if (++i % 600 === 0) rally.render();
      if (i % 30 === 0)
        for (const c of [rally.b, ...rally.riv])
          if (!isFinite(c.P.x + c.P.y + c.P.z + c.V.x + c.Q.w)) malo = 'valor no finito en ' + i;
      if (malo) break;
      if (rally.info()[0] !== 'run' && rally.info()[0] !== 'count' && rally.info()[0] !== 'done') break; // abandono por daños
    }
    for (let k = 0; k < 120; k++) rally.tick(1 / 60);
    rally.render();
    const q = rally.info();
    const o = {
      n,
      veh,
      t,
      modo,
      fin: q[0],
      seg: +(i / 60).toFixed(0),
      malo: malo || (i >= lim ? 'no terminó' : ''),
      ...rally.censo(),
      hijos: rally.S.children.length,
    };
    document.querySelector('[data-home]').click();
    if (window.gc) gc();
    o.mb = Math.round(performance.memory.usedJSHeapSize / 1e6);
    return o;
  }, n);
  R.push(r);
  if (r.malo) console.log('FALLO', JSON.stringify(r));
  if (n % 10 === 9)
    console.log(
      n + 1,
      'carreras ·',
      Math.round((Date.now() - t0) / 1000),
      's · texturas',
      r.texturas,
      '· geometrías',
      r.geometrias,
      '· objetos',
      r.hijos,
      '· memoria',
      r.mb,
      'MB',
    );
}
const mal = R.filter((r) => r.malo);
const fin = {};
for (const r of R) fin[r.fin] = (fin[r.fin] || 0) + 1;
console.log(
  'total',
  R.length,
  '· con fallo',
  mal.length,
  '· errores de página',
  pg.errores.length,
  pg.errores.slice(0, 3),
  '· finales',
  fin,
);
console.log(
  'texturas máx por mitad:',
  Math.max(...R.slice(0, R.length / 2).map((r) => r.texturas)),
  Math.max(...R.slice(R.length / 2).map((r) => r.texturas)),
  '· geometrías:',
  Math.max(...R.slice(0, R.length / 2).map((r) => r.geometrias)),
  Math.max(...R.slice(R.length / 2).map((r) => r.geometrias)),
);
await B.close();
process.exit(mal.length || pg.errores.length ? 1 : 0);
