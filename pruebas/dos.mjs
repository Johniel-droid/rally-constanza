// dos personas de verdad: dos navegadores separados que solo se hablan por un servidor de mensajes simulado
import { resolve } from 'node:path';
import { LISTO } from './comun.mjs';

/* servidor MQTT mínimo dentro de la prueba, con atraso, variación y pérdida a gusto */
export class Servidor {
  constructor({ atraso = 60, varia = 25, pierde = 0 } = {}) {
    Object.assign(this, { atraso, varia, pierde, C: new Set(), n: 0, vistos: [], cortado: false });
  }
  conecta(ws) {
    const c = { ws, tema: null };
    this.C.add(c);
    const dice = (l) => {
      try {
        ws.send(Buffer.from(l));
      } catch (e) {}
    };
    ws.onMessage((m) => {
      if (this.cortado) return;
      const b = Buffer.from(m);
      let k = 1,
        l = 0,
        q = 1,
        x;
      do {
        x = b[k++];
        l += (x & 127) * q;
        q *= 128;
      } while (x & 128);
      const t = b[0] >> 4,
        d = b.subarray(k, k + l);
      if (t === 1) dice([0x20, 2, 0, 0]);
      else if (t === 8) {
        const n = d.readUInt16BE(2);
        c.tema = d.subarray(4, 4 + n).toString();
        dice([0x90, 3, d[0], d[1], 0]);
      } else if (t === 12) dice([0xd0, 0]);
      else if (t === 3) {
        const n = d.readUInt16BE(0),
          tema = d.subarray(2, 2 + n).toString();
        this.n++;
        if (this.vistos.length < 400) this.vistos.push(d.subarray(2 + n));
        for (const o of this.C)
          if (o.tema === tema && Math.random() >= this.pierde)
            setTimeout(
              () => {
                if (!this.cortado)
                  try {
                    o.ws.send(b);
                  } catch (e) {}
              },
              this.atraso + Math.random() * this.varia,
            );
      }
    });
    ws.onClose(() => this.C.delete(c));
  }
}
export async function persona(B, srv, { enlace = '', guardado, directo = false, archivo = 'dist/index.html' } = {}) {
  const ctx = await B.newContext({ viewport: { width: 900, height: 620 } }),
    pg = await ctx.newPage();
  pg.errores = [];
  pg.on('pageerror', (e) => pg.errores.push(e.stack || e.message));
  await pg.routeWebSocket(/^wss:/, (ws) => srv.conecta(ws));
  await pg.addInitScript(
    ([g, directo]) => {
      if (!directo) delete window.RTCPeerConnection;
      if (g && !localStorage.getItem('rally-constanza-2')) localStorage.setItem('rally-constanza-2', g);
    },
    [guardado && JSON.stringify(guardado), directo],
  );
  await pg.goto('file://' + resolve(archivo) + enlace);
  await pg.waitForFunction(LISTO, null, { timeout: 90000 });
  await conduce(pg);
  return pg;
}
/* sin dibujar (aquí no hay gráfica): la física corre a tiempo real y se apunta por dónde va cada quien */
export const conduce = (pg) =>
  pg.evaluate(() => {
    rally.D.hold = true;
    rally.D.auto = 0;
    window.diario = [];
    let a = performance.now();
    setInterval(() => {
      const n = performance.now(),
        dt = Math.min(0.05, (n - a) / 1000);
      a = n;
      rally.tick(dt);
      const D = rally.DU,
        q = rally.riv[0];
      if (D.sala && rally.info()[0] === 'run' && diario.length < 20000)
        diario.push([
          D.sala.ahora(),
          rally.b.P.x,
          rally.b.P.y,
          rally.b.P.z,
          q ? q.P.x : 0,
          q ? q.P.y : 0,
          q ? q.P.z : 0,
          rally.b.s,
          q ? q.s : 0,
        ]);
    }, 16);
  });
export const toca = (pg, id) => pg.evaluate((i) => document.getElementById(i).click(), id);
export const dice = (pg, id) => pg.evaluate((i) => document.getElementById(i).textContent, id);
export const espera = (pg, f, t = 30000, a) => pg.waitForFunction(f, a, { timeout: t, polling: 100 });
/* cuánto se aleja lo que veo del otro de donde él está de verdad en ese instante (m) */
export const desvio = (yo, otro) => {
  const e = [];
  let j = 0;
  for (const m of yo) {
    while (j < otro.length - 2 && otro[j + 1][0] < m[0]) j++;
    const a = otro[j],
      b = otro[j + 1];
    if (!b || m[0] < a[0] || m[0] > b[0]) continue;
    const u = (m[0] - a[0]) / (b[0] - a[0]),
      p = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * u);
    e.push(Math.hypot(m[4] - p[0], m[5] - p[1], m[6] - p[2]));
  }
  e.sort((x, y) => x - y);
  const q = (f) => +(e[Math.floor(e.length * f)] || 0).toFixed(2);
  return { n: e.length, medio: q(0.5), p95: q(0.95), max: q(0.999) };
};
