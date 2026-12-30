// cuánta variedad hay en cada trazado: node herramientas/variedad.mjs [archivo]
import { abrir, navegador } from '../pruebas/comun.mjs';
const B = await navegador();
const pg = await abrir(B, process.argv[2] || 'dist/index.html');
for (const veh of [0, 1])
  for (let t = 0; t < 6; t++)
    console.log(
      await pg.evaluate(
        ([veh, t]) => {
          rally.sv.cal = 4;
          if ((document.body.dataset.veh === 'moto') !== !!veh) rally.ponerVeh(veh);
          rally.cambiar(t);
          const A = rally.arreglos(),
            N = A.base.length,
            n = rally.notes,
            c = [0, 0, 0, 0, 0, 0],
            f = {};
          for (const q of n) q.a ? c[q.r < 20 ? 0 : q.r < 29 ? 1 : q.r < 38 ? 2 : q.r < 54 ? 3 : q.r < 72 ? 4 : 5]++ : (f[q.f] = (f[q.f] || 0) + 1);
          let sub = 0,
            baj = 0,
            pend = 0,
            recta = 0,
            m = 0;
          for (let i = 1; i < N; i++) {
            const d = A.base[i] - A.base[i - 1];
            d > 0 ? (sub += d) : (baj -= d);
            pend = Math.max(pend, Math.abs(d));
            m = Math.abs(A.K[i]) < 0.008 ? m + 1 : 0;
            recta = Math.max(recta, m);
          }
          return `${rally.STAGES[t].name}: ${N} m · curvas 1-6 [${c}] · recta ${recta} m · sube ${sub | 0} baja ${baj | 0} pend máx ${(pend * 100).toFixed(0)} % · ancho ${(Math.min(...A.anc) * 7.4).toFixed(1)}-${(Math.max(...A.anc) * 7.4).toFixed(1)} m · ${JSON.stringify(f)}`;
        },
        [veh, t],
      ),
    );
await B.close();
