// vuelo de cada salto de motocross, a tres ritmos: node pruebas/saltos.mjs
import { abrir, navegador } from './comun.mjs';
const B = await navegador();
const pg = await abrir(B, process.argv[2] || 'dist/index.html', { guardado: '{"cal":4,"dano":"suave"}' });
await pg.evaluate(() => rally.ponerVeh(1));
for (let t = 1; t < 6; t++)
  console.log(
    await pg.evaluate((t) => {
      rally.cambiar(t);
      const out = [];
      for (const ritmo of [0.8, 0.95, 1.08]) {
        rally.semilla = 5;
        rally.start('tt');
        rally.D.auto = ritmo;
        const V = {};
        let i = 0,
          ult = null,
          hondo = 0,
          caidas = 0;
        while (rally.info()[0] !== 'done' && i++ < 60 * 400) {
          const antes = rally.b.air;
          rally.tick(1 / 60);
          const b = rally.b,
            y = rally.terreno(b.P.x, b.P.z, b.i).y;
          hondo = Math.min(hondo, b.P.y - 0.52 - y);
          if (b.air && !antes) ult = { s: b.s, v: b.vel, h: 0 };
          if (b.air && ult) ult.h = Math.max(ult.h, b.P.y - 0.52 - y);
          if (!b.air && antes && ult && b.s - ult.s > 5) {
            const n = [...rally.notes].reverse().find((q) => q.f && q.s <= ult.s + 3);
            if (n) (V[n.f] = V[n.f] || []).push([b.s - ult.s, ult.h, b.hit || 0]);
            ult = null;
          }
          caidas = b.caidas || 0;
        }
        out.push(
          `  ritmo ${ritmo}: ${rally.info()[0]} ${rally.info()[1]} s · caídas ${caidas} · hundimiento ${hondo.toFixed(2)} m · ` +
            Object.entries(V)
              .map(
                ([k, l]) =>
                  `${k} ×${l.length} ${Math.max(...l.map((q) => q[0])).toFixed(0)} m, alto ${Math.max(...l.map((q) => q[1])).toFixed(1)}`,
              )
              .join('; '),
        );
      }
      return rally.STAGES[t].name + '\n' + out.join('\n');
    }, t),
  );
console.log(pg.errores);
await B.close();
