// fotos de un tramo en varios puntos: node pruebas/fotos.mjs veh tramo salida.png [fracciones] [cámara] [calidad]
import { writeFileSync } from 'node:fs';
import { abrir, navegador } from './comun.mjs';
const [veh = '0', t = '1', sal = '/tmp/f.png', fr = '0.05,0.2,0.35,0.5,0.65,0.8', cam = '0', cal = '1'] =
  process.argv.slice(2);
const B = await navegador();
const pg = await abrir(B, 'dist/index.html', {
  ancho: 960,
  alto: 540,
  guardado: JSON.stringify({ cal: +cal, cam: +cam }),
});
if (pg.errores.length) console.log(pg.errores);
const F = fr.split(',').map(Number);
const lienzo = await pg.evaluate(
  async ([veh, t, F]) => {
    if (veh) rally.ponerVeh(1);
    rally.cambiar(t);
    rally.start('tt');
    rally.D.auto = 0.9;
    const N = rally.arreglos().base.length,
      col = 2,
      c = document.createElement('canvas');
    c.width = 960 * col;
    c.height = 540 * Math.ceil(F.length / col);
    const g = c.getContext('2d');
    let i = 0,
      s0 = 0;
    for (const [k, f] of F.entries()) {
      while (rally.b.s < f * N && i++ < 60 * 400) rally.tick(1 / 60);
      rally.render();
      g.drawImage(rally.R.domElement, (k % col) * 960, Math.floor(k / col) * 540, 960, 540);
      g.fillStyle = '#fff';
      g.font = 'bold 22px sans-serif';
      g.fillText(
        `${f} · ${rally.b.s | 0} m · ${rally.pisoEn(rally.b.s, 0)} · ${(rally.b.v * 3.6) | 0} km/h · ${rally.R.info.render.calls}`,
        (k % col) * 960 + 14,
        Math.floor(k / col) * 540 + 528,
      );
    }
    return c.toDataURL('image/jpeg', 0.85);
  },
  [+veh, +t, F],
);
writeFileSync(sal, Buffer.from(lienzo.split(',')[1], 'base64'));
if (pg.errores.length) console.log(pg.errores);
await B.close();
