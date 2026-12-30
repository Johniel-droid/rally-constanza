import { chromium } from 'playwright';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
/* navegador: variable CHROMIUM, el de /opt/pw-browsers o el que instale Playwright */
const raiz = '/opt/pw-browsers';
const buscar = (d, n = 0) =>
  existsSync(d) && n < 3
    ? readdirSync(d, { withFileTypes: true }).flatMap((q) =>
        q.isDirectory()
          ? buscar(`${d}/${q.name}`, n + 1)
          : /^(chrome|headless_shell|chrome-headless-shell)$/.test(q.name)
            ? [`${d}/${q.name}`]
            : [],
      )
    : [];
const exe = process.env.CHROMIUM || buscar(raiz).sort((a, b) => /headless/.test(b) - /headless/.test(a))[0];
const three = existsSync('three.min.js') ? readFileSync('three.min.js', 'utf8') : '';
export const LISTO = "window.rally&&!document.getElementById('go').disabled";
export async function navegador() {
  return chromium.launch({
    executablePath: exe,
    args: [
      '--use-gl=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
      '--enable-precise-memory-info',
      '--js-flags=--expose-gc ' + (process.env.JS || ''),
    ],
  });
}
/* abre el juego con azar fijo, para que dos corridas iguales den lo mismo */
export async function abrir(
  B,
  archivo = 'dist/index.html',
  { guardado, red = 'no', ancho = 1100, alto = 700, esperar = true } = {},
) {
  const ctx = await B.newContext({ viewport: { width: ancho, height: alto } });
  const pg = await ctx.newPage();
  pg.errores = [];
  pg.pedidos = [];
  pg.on('pageerror', (e) => pg.errores.push(process.env.PILA ? e.stack : e.message));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith('file') || u.startsWith('data') || u.startsWith('blob')) return r.continue();
    pg.pedidos.push(u);
    return red === 'three' && u.includes('three')
      ? r.fulfill({ body: three, contentType: 'text/javascript' })
      : r.abort();
  });
  await pg.addInitScript(() => {
    let a = 1;
    Math.random = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    window.semilla = (s) => {
      a = s >>> 0;
    };
  });
  if (guardado !== undefined)
    await pg.addInitScript((g) => {
      if (!sessionStorage.getItem('puesto')) {
        localStorage.setItem('rally-constanza-2', g);
        sessionStorage.setItem('puesto', '1');
      }
    }, guardado);
  await pg.goto('file://' + resolve(archivo));
  if (esperar) {
    await pg.waitForFunction(LISTO, null, { timeout: 90000 });
    await pg.evaluate('rally.D.hold=true');
  }
  return pg;
}
export const huella = (pg, veh, tramo, modo, seg = 45) =>
  pg.evaluate(
    ([veh, tramo, modo, seg]) => {
      window.semilla(3);
      if (rally.sv.cal !== 2) {
        rally.sv.cal = 2;
        rally.calidad(2);
      }
      if ((document.body.dataset.veh === 'moto') !== !!veh) rally.ponerVeh(veh);
      rally.cambiar(tramo);
      window.semilla(7 + tramo);
      rally.semilla = 7 + tramo; // la carrera tiene su propio azar
      rally.start(modo);
      window.semilla(99);
      rally.D.auto = 0.93;
      let h = 0;
      const m = (v) => {
        const x = Math.round(v * 1e6) | 0;
        h = (Math.imul(h ^ x, 16777619) + 1) | 0;
      };
      for (let i = 0; i < seg * 60; i++) {
        rally.tick(1 / 60);
        if (i % 30 === 0)
          for (const c of [rally.b, ...rally.riv]) {
            m(c.P.x);
            m(c.P.y);
            m(c.P.z);
            m(c.V.x);
          }
      }
      return h + ':' + rally.b.s.toFixed(4);
    },
    [veh, tramo, modo, seg],
  );
