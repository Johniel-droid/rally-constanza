// revisión de las pistas: obstáculos, escalones, regreso desde fuera y saltos a fondo:  node pruebas/pistas.mjs
import { abrir, navegador } from './comun.mjs';
export const revisar = (pg, veh, t) =>
  pg.evaluate(
    ([veh, t]) => {
      if ((document.body.dataset.veh === 'moto') !== !!veh) rally.ponerVeh(veh);
      rally.cambiar(t);
      const A = rally.arreglos(),
        N = A.base.length,
        P = rally.pasos(),
        o = {
          nombre: rally.STAGES[t].name,
          dentro: [],
          escalon: 0,
          enEscalon: 0,
          vuelve: 0,
          noVuelve: [],
          salto: [],
          paso: 1 / 120,
        };
      // 1. nada fijo dentro del camino
      for (const q of rally.obstacles) {
        const n = rally.terreno(q.x, q.z, 0);
        const m = rally.terreno(q.x, q.z, Math.round(q.s));
        const d = Math.abs(m.d) * 1,
          libre = Math.abs(m.d) - (q.rr || 0.35) / Math.max(0.6, P.anc[m.i] || 1);
        if (q.k !== 'paca' && libre < 4.1 && Math.abs(m.i - q.s) < 14)
          o.dentro.push(`${q.k} s=${m.i} d=${m.d.toFixed(1)}`);
      }
      // 2. escalones a lo largo y a lo ancho del camino
      for (let s = 50; s < N - 60; s++)
        for (const d of [-3, 0, 3]) {
          const h = (u) => {
            const x = A.X[u] - Math.cos(A.H[u]) * d * P.anc[u],
              z = A.Z[u] + Math.sin(A.H[u]) * d * P.anc[u];
            return rally.terreno(x, z, u).y;
          };
          const e = Math.abs(h(s + 1) - h(s));
          if (e > o.escalon) ((o.escalon = e), (o.enEscalon = s));
        }
      // 3. volver al camino desde fuera, a los dos lados
      const sale = (c, seg, gasFijo) => {
        let rv = 0,
          tr = 0,
          nr = 0;
        for (let i = 0; i < seg * 120; i++) {
          let inp = gasFijo ? { gas: 1, steer: 0 } : rally.bot(c, 0.8);
          if (!gasFijo) {
            // como una persona: si se traba, da reversa con el volante al revés y vuelve a intentar
            if (c.vel < 0.7 && !(rv > 0)) tr++;
            else if (!(rv > 0)) tr = 0;
            if (tr > 90) ((rv = 260), (tr = 0), nr++);
            if (rv > 0) (rv--, (inp = { steer: -inp.steer, gas: 0, brake: 1 }));
          }
          c.ev = null;
          rally.paso1(c, inp);
          c.golpes.length = 0;
          if (!isFinite(c.P.x)) return 'NaN';
          if (!gasFijo && Math.abs(c.d) < 3 && c.vel > 3) return 'bien'; // ya está en el camino y rodando
          if (gasFijo && c.cae > 0) return 'cae';
          if (gasFijo && !c.air && i > 60 && c.s > gasFijo) return 'bien';
        }
        return Math.abs(c.d) < 4.8 && c.vel > 3 ? 'bien' : 'fuera';
      };
      rally.start('tt');
      for (let k = 0; k < 40; k++) {
        const s = 90 + ((k * 0.618) % 1) * (N - 260),
          d = (k % 2 ? 1 : -1) * (7 + ((k * 7) % 8)),
          c = rally.lanzar(s, d, 4);
        c.duro = 0.3;
        const r = sale(c, 22);
        if (r === 'bien') o.vuelve++;
        else {
          const g = rally.terreno(c.P.x, c.P.z, c.i).y - A.base[c.i];
          o.noVuelve.push(
            `${s | 0}/${d.toFixed(0)} → d=${c.d.toFixed(1)} v=${c.vel.toFixed(1)}desnivel ${g.toFixed(1)}`,
          );
        }
      }
      // 4. saltos de moto a cuatro velocidades, con el gas a fondo
      if (veh) {
        const v2 = new Set();
        for (const n of rally.notes.filter((q) => q.f && !q.a && q.s < N / 2)) {
          const r = [];
          for (const v of [11, 14, 17, 20]) {
            const c = rally.lanzar(n.s - 5, 0, v);
            c.modo = 'auto';
            r.push(sale(c, 5, n.s + 48));
          }
          v2.add(`${n.f}@${n.s | 0}: ${r.join(' ')}`);
        }
        o.salto = [...v2].filter((q) => /cae|NaN|fuera/.test(q));
        o.saltos = v2.size;
      }
      return o;
    },
    [veh, t],
  );
if (process.argv[1].endsWith('pistas.mjs')) {
  const B = await navegador();
  const pg = await abrir(B, process.argv[2] || 'dist/index.html', { guardado: '{"cal":4,"dano":"suave"}' });
  for (const veh of (process.env.V || '0,1').split(',').map(Number))
    for (let t = 1; t < 6; t++) {
      const r = await revisar(pg, veh, t);
      console.log(
        `${r.nombre}: fijos dentro ${r.dentro.length} ${r.dentro.slice(0, 5).join(', ')} · mayor escalón ${r.escalon.toFixed(2)} m/m en ${r.enEscalon} · vuelven ${r.vuelve}/40 ${r.noVuelve.slice(0, 12).join('; ')}${veh ? ` · saltos ${r.saltos}, con caída: ${r.salto.join(' | ')}` : ''}`,
      );
    }
  console.log(pg.errores);
  await B.close();
}
