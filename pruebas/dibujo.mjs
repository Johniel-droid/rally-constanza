// llamadas de dibujo y triángulos en carrera, tramo por tramo:  node pruebas/dibujo.mjs [archivo] [calidad] [veh]
import { abrir, navegador } from './comun.mjs';
const [F = 'dist/index.html', cal = '0', veh = '0'] = process.argv.slice(2);
const B = await navegador();
const pg = await abrir(B, F, { red: 'three', ancho: 768, alto: 432, guardado: JSON.stringify({ cal: +cal }) });
// contar no exige pintar: se anula el dibujo y queda la cuenta de Three.js
await pg.evaluate(() => {
  const g = rally.R.getContext();
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {};
});
const TR = process.env.TRAMOS ? process.env.TRAMOS.split(',').map(Number) : [0, 1, 2, 3, 4, 5];
for (const t of TR) {
  const r = await pg.evaluate(
    ([t, veh]) => {
      const R = rally.R;
      window.semilla(3);
      if ((document.body.dataset.veh === 'moto') !== !!veh) rally.ponerVeh(veh);
      rally.cambiar(t);
      rally.start('race');
      rally.D.auto = 0.93;
      R.info.autoReset = false;
      const c = [],
        tr = [];
      for (let i = 0; i < 60 * 150 && rally.info()[0] !== 'done'; i++) {
        rally.tick(1 / 60);
        if (i % 60 === 0) {
          R.info.reset();
          rally.render();
          c.push(R.info.render.calls);
          tr.push(R.info.render.triangles);
        }
      }
      R.info.autoReset = true;
      const m = c.indexOf(Math.max(...c)),
        o = [...c].sort((a, b) => a - b);
      return { max: c[m], seg: m, mediana: o[o.length >> 1], tri: Math.max(...tr) };
    },
    [t, +veh],
  );
  console.log(`tramo ${t}: máx ${r.max} (s ${r.seg}) · mediana ${r.mediana} · triángulos máx ${r.tri}`);
}
await B.close();
