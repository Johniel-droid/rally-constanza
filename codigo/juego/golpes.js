import { agachar, sfx } from '../audio/mezcla.js';
import { volando } from '../camara/piloto.js';
import { esPov } from '../camara/vista.js';
import { vibrar } from '../entradas/vibrar.js';
import { CGY } from '../fisica/base.js';
import { say } from '../interfaz/avisos.js';
import { EST } from '../nucleo/estado.js';
import { $, clamp, max, min, rr } from '../nucleo/mate.js';
import { anim, cam } from '../render/escena.js';
import { chispas, clod, dust, pt } from '../render/particulas.js';
import { abollar } from '../vehiculos/danos.js';
import { romperCabina } from '../vehiculos/rotura.js';

/* ── choques: sonido, abolladuras, chispas y daño en el marcador ── */
/* lo que ve el piloto: destello, se le va la vista y vuelve por partes */
EST.cPOV = () => (esPov() ? EST.b : null);
export const pintarDano = () =>
  EST.zona.forEach((v, i) => {
    const e = $('z' + i);
    e.style.fill = v < 0.06 ? '#fff3da' : v < 0.3 ? '#ffd05a' : v < 0.8 ? '#ff7d1f' : '#e5321f';
  });
export const golpear = (c, m, k) => {
  while (c.golpes.length) {
    const g = c.golpes.shift(),
      mio = k < 0,
      ya = anim.value - (c.gT || -9) < 0.09 && g.vi < (c.gV || 0) * 1.3;
    if (ya) continue;
    c.gT = anim.value;
    c.gV = g.vi;
    const mue = mio && k === -1 && !!c.muerto && !m.fat;
    if (mue) m.fat = 1;
    abollar(m, g, c);
    if (mio) {
      if (k === -2) {
        g.n = g.n.clone();
      }
      romperCabina(m, g, c, mue);
      if (mue && !EST.panel) {
        EST.golpeT = volando() ? 8.95 : 0;
        sfx('pitido', { v: 0.5 });
        sfx('vapor', { v: 0.55, t: 0.35, eco: 0.1 });
        agachar(0.8);
        for (let i = 0; i < 16; i++) {
          const w = pt(c, rr(0.9), 1, 1.1 + Math.random() * 0.5);
          dust.add(
            w.x,
            w.y,
            w.z,
            c.vx * 0.2 + rr(1.6),
            1.4 + Math.random() * 2,
            c.vz * 0.2 + rr(1.6),
            1.1 + Math.random() * 1.3,
            0xe6e9e8,
            0.35,
            2.6,
          );
        }
      } else if (g.sev > 0.25 && g.tipo !== 'paca') EST.golpeT = max(EST.golpeT, 9 - g.sev);
    }
    if (EST.state === 'run' || EST.state === 'done')
      EST.gol.push({
        t: EST.t * 10,
        k,
        p: g.p.clone().setY(g.p.y - CGY),
        n: g.n,
        sev: g.sev,
        vi: g.vi,
        tipo: g.tipo,
        rueda: g.rueda,
        fuera: g.fuera,
      });
    const w = pt(c, g.p.x, g.p.y, g.p.z),
      h = clamp((g.vi - 1.5) / 12, 0.12, 1),
      ds = mio ? 0 : w.distanceTo(cam.position),
      v = h / (1 + (ds / 10) ** 1.6),
      pa2 = mio ? clamp(-g.p.x * 0.6, -0.6, 0.6) : 0;
    if (g.vi > 8.5 && g.tipo !== 'paca')
      for (let i = 0; i < 22; i++)
        clod.add(
          w.x + rr(0.7),
          w.y + 0.5 + Math.random() * 0.5,
          w.z + rr(0.7),
          c.vx * 0.35 + rr(7),
          1.5 + Math.random() * 4,
          c.vz * 0.35 + rr(7),
          0.9,
          Math.random() < 0.5 ? 0xe4f1f3 : 0x9fb8c0,
          0.05,
          0.03,
        );
    if (g.tipo === 'riel' || g.tipo === 'carro' || g.tipo === 'piedra') chispas(w, c, (6 + h * 22) | 0);
    if (g.tipo === 'paca') {
      sfx('golpe', { v: v * 1.1 + 0.1, r: 0.8, pan: pa2 });
      for (let i = 0; i < 14; i++)
        clod.add(
          w.x,
          w.y + 0.3,
          w.z,
          c.vx * 0.4 + rr(6),
          2 + Math.random() * 4,
          c.vz * 0.4 + rr(6),
          1.1,
          0xd8b05a,
          0.09,
          0.06,
        );
    } else {
      if (h > 0.42) {
        sfx('choqueG', { v: v * 1.25, r: 0.9 + Math.random() * 0.2, pan: pa2, eco: 0.35 });
        if (mio) sfx('sub', { v: h });
      } else sfx('choque', { v: v * 1.3 + 0.05, r: 0.8 + Math.random() * 0.4, pan: pa2 });
      if (h > 0.2) sfx('chapa', { v: v * 0.8, r: 0.7 + Math.random() * 0.5, t: 0.05, pan: pa2, eco: 0.25 });
    }
    if (mio) {
      EST.shake = max(EST.shake, h * 0.55);
      vibrar(h, 120 + h * 260);
      const i = g.p.z > 1 ? 0 : g.p.z < -1 ? 1 : g.p.x > 0 ? 2 : 3;
      EST.zona[i] = min(1, EST.zona[i] + g.sev * 0.8);
      pintarDano();
      if (h > 0.55 && !EST.b.muerto && !esPov()) {
        EST.animo = 1;
        say(h > 0.85 ? '¡Qué golpe!' : '¡Choque!', 1);
      }
      agachar(0.15 + h * 0.2);
    }
  }
};
