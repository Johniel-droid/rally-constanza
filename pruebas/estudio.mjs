// carros en la pista, desde los ángulos de una foto: node pruebas/estudio.mjs salida.jpg [modelos] [ángulos] [ancho] [tramo]
import { writeFileSync } from 'node:fs';
import { abrir, navegador } from './comun.mjs';
const [sal = '/tmp/e.jpg', ms = '0,1,2,3,4', an = 'tres,lado,atras', W = '640', tr = '1', extra = '{}'] =
  process.argv.slice(2);
/* giro alrededor del carro, distancia, altura de la cámara, apertura */
const ANG = {
  tres: [0.62, 5.6, 0.95, 38],
  bajo: [0.5, 4.6, 0.62, 46],
  lado: [1.57, 6.2, 0.9, 36],
  frente: [0.02, 5.6, 0.85, 36],
  atras: [2.55, 5.6, 1.35, 38],
  alto: [0.7, 5.6, 3.2, 40],
  cerca: [0.45, 2.7, 0.75, 44],
};
const B = await navegador(),
  w = +W,
  h = Math.round(w * 0.6);
const pg = await abrir(B, process.env.JUEGO || 'dist/index.html', {
  ancho: w,
  alto: h,
  guardado: JSON.stringify({ v: 4, fab: 2, cal: 0, stage: +tr, ...JSON.parse(extra) }),
});
const L = await pg.evaluate(
  ([ms, A, w, h]) => {
    const c = document.createElement('canvas');
    c.width = w * A.length;
    c.height = h * ms.length;
    const g = c.getContext('2d');
    ms.forEach((m, j) => {
      rally.sv.mod = m;
      rally.serie();
      for (let i = 0; i < 40; i++) rally.tick(1 / 60);
      const r = rally.me.root,
        p = r.position,
        q = rally.b.h;
      A.forEach(([a, d, y, f], i) => {
        const cam = rally.cam;
        cam.position.set(p.x + Math.sin(q + a) * d, p.y - 0.5 + y, p.z + Math.cos(q + a) * d);
        cam.fov = f;
        cam.updateProjectionMatrix();
        cam.lookAt(p.x, p.y + 0.12, p.z);
        rally.render();
        g.drawImage(rally.R.domElement, i * w, j * h, w, h);
      });
    });
    return c.toDataURL('image/jpeg', 0.9);
  },
  [ms.split(',').map(Number), an.split(',').map((k) => ANG[k]), w, h],
);
writeFileSync(sal, Buffer.from(L.split(',')[1], 'base64'));
if (pg.errores.length) console.log(pg.errores);
await B.close();
