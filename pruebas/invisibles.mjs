// cada obstáculo fijo debe tener algo dibujado en su sitio: node pruebas/invisibles.mjs
import { abrir, navegador } from './comun.mjs';
const B = await navegador();
const pg = await abrir(B, process.argv[2] || 'dist/index.html', { guardado: '{"v":7,"fab":2,"cal":0}' });
for (let t = 1; t < 13; t++)
  console.log(
    await pg.evaluate(
      ([t]) => {
        rally.cambiar(t);
        rally.ver(true);
        const m = {},
          tot = {};
        for (const o of rally.obstacles) {
          if (o.k === 'paca') continue;
          tot[o.k] = (tot[o.k] || 0) + 1;
          if (!rally.dibujado(o.x, o.z, o.k === 'arbol' ? 0.9 : (o.rr || 0.35) * 1.05 + 0.1))
            (m[o.k] = m[o.k] || []).push(
              `${o.s | 0}/${rally.terreno(o.x, o.z, o.s | 0).d.toFixed(0)}/${o.rr}/${o.alto || ''}`,
            );
        }
        return `${rally.STAGES[t].name}: ${JSON.stringify(tot)} · invisibles ${JSON.stringify(m).slice(0, 300)}`;
      },
      [t],
    ),
  );
await B.close();
