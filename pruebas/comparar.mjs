// dos versiones, mismos instantes: node pruebas/comparar.mjs a.html b.html carpeta
import { mkdirSync, writeFileSync } from 'node:fs';
import { abrir, navegador } from './comun.mjs';
const [A, C, dir = '/tmp/comparar'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const B = await navegador();
const CASOS = [
  [0, 1, 'race', 6, 0],
  [0, 2, 'race', 20, 0],
  [0, 3, 'race', 40, 1],
  [0, 4, 'race', 8, 2],
  [0, 5, 'race', 30, 0],
  [1, 1, 'race', 5, 0],
  [1, 3, 'race', 12, 0],
];
const L = [];
for (const [k, f] of [A, C].entries()) {
  const pg = await abrir(B, f, { ancho: 960, alto: 540, guardado: '{"cal":0}' });
  for (const [i, [veh, t, m, s, cam]] of CASOS.entries()) {
    await pg.evaluate(
      ([veh, t, m, s, cam]) => {
        window.semilla(3);
        if ((document.body.dataset.veh === 'moto') !== !!veh) rally.ponerVeh(veh);
        rally.cambiar(t);
        window.semilla(9);
        rally.start(m);
        window.semilla(9);
        rally.D.auto = 0.93;
        while ((rally.sv.cam | 0) !== cam) document.getElementById('cam').click();
        for (let j = 0; j < s * 60; j++) rally.tick(1 / 60);
        rally.render();
      },
      [veh, t, m, s, cam],
    );
    const p = `${dir}/${i}_${k ? 'despues' : 'antes'}.png`;
    await pg.screenshot({ path: p });
    (L[i] = L[i] || []).push(await pg.evaluate(() => rally.b.s));
  }
  if (pg.errores.length) console.log(f, pg.errores);
}
console.log(L.map((q) => q.map((v) => v.toFixed(3)).join(' = ')).join('\n'));
await B.close();
