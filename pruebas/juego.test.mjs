// con navegador: arranque, guardados, tramos, vehículos, física, pérdida de gráfica
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { abrir, huella, navegador } from './comun.mjs';

const F = process.env.JUEGO || 'dist/index.html';
let B;
before(async () => (B = await navegador()));
after(() => B.close());
const cerrar = async (pg) => {
  assert.deepEqual(pg.errores, [], 'errores en la página');
  await pg.context().close();
};
const visible = (pg, id) => pg.evaluate((i) => !document.getElementById(i).hidden, id);

test('carga sin red, sin errores y sin pedir nada fuera', async () => {
  const pg = await abrir(B, F);
  assert.deepEqual(pg.pedidos, []);
  assert.equal(await visible(pg, 'fallo'), false);
  assert.equal(await pg.evaluate(() => document.fonts.check('italic 900 40px Kanit')), true);
  await cerrar(pg);
});

const rec = { t: 171.5, rec: [Array(17).fill(0), Array(17).fill(1)], spl: [40, 80, 120] };
const RAROS = {
  'texto roto': '{"mod":3,"t":{',
  'texto vacío': '',
  nulo: 'null',
  lista: '[1,2,3]',
  número: '7',
  'modelo que no existe': '{"mod":99,"dis":-4,"rn":1e9}',
  'tramo que no existe': '{"stage":50}',
  'moto que no existe': '{"veh":1,"mm":77,"cas":40}',
  'números en texto': '{"mod":"2","c1":"rojo","level":"alto","cam":"x"}',
  'infinitos y nulos': '{"c1":1e999,"c2":null,"level":null,"stage":-1,"vol":{"motor":1e999},"cv":{"dist":-90}}',
  'tipos cambiados': '{"t":[],"vol":5,"cv":"a","pc":[1],"lh":{},"nom":9,"n":{},"caja":"cohete","modo":"nada"}',
  'récords rotos':
    '{"t":{"r3-constanza":{"t":null},"r3-casabito":{"t":150,"rec":[[1,2],null],"spl":["a"]},"r3-bani":5}}',
  'claves peligrosas': '{"__proto__":{"mod":9},"constructor":1,"t":{"__proto__":{"t":100}}}',
};
for (const [n, g] of Object.entries(RAROS))
  test('guardado dañado: ' + n, async () => {
    const pg = await abrir(B, F, { guardado: g });
    const r = await pg.evaluate(() => {
      rally.start('tt');
      rally.D.auto = 0.9;
      for (let i = 0; i < 300; i++) rally.tick(1 / 60);
      rally.render();
      return {
        v: rally.sv.v,
        s: rally.b.s,
        mod: rally.sv.mod,
        resp: localStorage.getItem('rally-constanza-2-respaldo'),
      };
    });
    assert.equal(r.v, 3);
    assert.ok(Number.isFinite(r.s) && r.s > 0);
    if (!['texto vacío', 'nulo'].includes(n)) assert.equal(r.resp, g, 'el original debe quedar en el respaldo');
    await cerrar(pg);
  });

test('un guardado bueno se conserva entero', async () => {
  const g = {
    v: 3,
    fab: 2,
    mod: 4,
    dis: 3,
    ale: 2,
    rn: 1,
    vd: 2,
    emb: 4,
    pat: 3,
    far: 1,
    nom: 'JOHNIEL',
    n: '07',
    c1: 1,
    c2: 2,
    c3: 3,
    rc: 4,
    rcm: 5,
    level: 2,
    stage: 3,
    snd: false,
    caja: 'manual',
    coach: false,
    dano: 'suave',
    veh: 0,
    mm: 4,
    md: 2,
    cas: 3,
    modo: 'race',
    cam: 2,
    guia: 1,
    cal: 3,
    aut2: 2,
    fps: true,
    copas: 6,
    les: 2,
    lh: [1, 0, 1],
    pc: { 0: [1, 2, 3], 1: [4, 5, 6] },
    cv: { dist: 1.2, alt: 0.9, vib: 0.2 },
    vol: { motor: 0.1, efectos: 0.2, ambiente: 0.3, musica: 0.4, voz: 0.5 },
    t: { 'r3-constanza': rec },
    futuro: { algo: 1 },
  };
  const pg = await abrir(B, F, { guardado: JSON.stringify(g) });
  const [sv, resp, avi] = await pg.evaluate(() => [
    rally.sv,
    localStorage.getItem('rally-constanza-2-respaldo'),
    !document.getElementById('avi').hidden,
  ]);
  for (const k in g) if (k !== 'aut2') assert.deepEqual(sv[k], g[k], k);
  assert.equal(resp, null);
  assert.equal(avi, false);
  await cerrar(pg);
});
test('migra un guardado anterior sin perder tiempos ni colores propios', async () => {
  const pg = await abrir(B, F, {
    guardado: JSON.stringify({
      mod: 2,
      mm: 2,
      c1: 111,
      c2: 222,
      c3: 333,
      veh: 0,
      copas: 2,
      t: { 'r3-constanza': rec },
    }),
  });
  const sv = await pg.evaluate(() => rally.sv);
  assert.equal(sv.mm, 5);
  assert.deepEqual([sv.c1, sv.c2, sv.c3, sv.copas, sv.v], [111, 222, 333, 2, 3]);
  assert.equal(sv.t['r3-constanza'].t, 171.5);
  await cerrar(pg);
});
test('un récord con la grabación dañada conserva el tiempo', async () => {
  const pg = await abrir(B, F, {
    guardado: JSON.stringify({ v: 3, fab: 2, stage: 1, t: { 'r3-constanza': { ...rec, rec: [[NaN]] } } }),
  });
  const r = await pg.evaluate(() => (rally.start('tt'), rally.tick(1 / 60), rally.sv.t['r3-constanza']));
  assert.equal(r.t, 171.5);
  assert.equal(r.rec, null);
  assert.equal(await visible(pg, 'avi'), true);
  await cerrar(pg);
});
test('sin espacio para guardar, avisa y sigue', async () => {
  const pg = await abrir(B, F, { esperar: false });
  await pg.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('lleno', 'QuotaExceededError');
    };
  });
  await pg.reload();
  await pg.waitForFunction("window.rally&&!document.getElementById('go').disabled", null, { timeout: 90000 });
  assert.equal(await visible(pg, 'avi'), true);
  await cerrar(pg);
});

test('sin WebGL sale un mensaje que se entiende', async () => {
  const pg = await abrir(B, F, { esperar: false });
  await pg.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = ((g) =>
      function (t, ...a) {
        return /webgl/.test(t) ? null : g.call(this, t, ...a);
      })(HTMLCanvasElement.prototype.getContext);
  });
  await pg.reload();
  await pg.waitForFunction("!document.getElementById('fallo').hidden", null, { timeout: 30000 });
  assert.match(await pg.textContent('#fallo'), /WebGL/);
  assert.equal(await pg.isVisible('#fallo button'), true);
  await pg.context().close();
});
test('si el código falla al arrancar, no se queda cargando', async () => {
  const h = readFileSync(F, 'utf8'),
    i = h.lastIndexOf('<script>');
  const roto = '/tmp/juego-roto.html';
  writeFileSync(roto, h.slice(0, i) + '<script>noExiste()</script></body></html>');
  const pg = await abrir(B, roto, { esperar: false });
  await pg.waitForFunction("!document.getElementById('fallo').hidden", null, { timeout: 10000 });
  assert.match(await pg.textContent('#fallo'), /no pudo arrancar/);
  assert.equal(await pg.isVisible('#fallo button'), true);
  await pg.context().close();
});

test('perder la gráfica en carrera: pausa, avisa, vuelve igual y sigue', async () => {
  const pg = await abrir(B, F, { guardado: '{"cal":1}' });
  const lum = () =>
    pg.evaluate(() => {
      rally.render();
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 40;
      const g = c.getContext('2d');
      g.drawImage(rally.R.domElement, 0, 0, 64, 40);
      return [...g.getImageData(0, 0, 64, 40).data];
    });
  for (const [veh, modo] of [
    [0, 'race'],
    [1, 'tt'],
  ]) {
    await pg.evaluate(
      ([v, m]) => {
        rally.ponerVeh(v);
        rally.cambiar(1);
        rally.start(m);
        rally.D.auto = 0.9;
        for (let i = 0; i < 600; i++) rally.tick(1 / 60);
      },
      [veh, modo],
    );
    const a = await lum(),
      s = await pg.evaluate(() => rally.b.s);
    await pg.evaluate(() => {
      window.x = window.x || rally.R.getContext().getExtension('WEBGL_lose_context');
      x.loseContext();
    });
    await pg.waitForFunction("!document.getElementById('fallo').hidden");
    assert.equal(await pg.evaluate(() => rally.info()[0]), 'pause');
    await pg.waitForTimeout(400);
    await pg.evaluate(() => x.restoreContext());
    await pg.waitForFunction("document.getElementById('fallo').hidden", null, { timeout: 60000 });
    if (veh === 0) {
      const b = await lum();
      const dif = a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / a.length;
      assert.ok(dif < 2.5, 'la imagen cambió: ' + dif.toFixed(2));
    }
    const s2 = await pg.evaluate(() => {
      document.getElementById('again').click();
      for (let i = 0; i < 300; i++) rally.tick(1 / 60);
      rally.render();
      return rally.b.s;
    });
    assert.ok(s2 > s + 5, 'la carrera no siguió: ' + s + ' → ' + s2);
    // al soltar lo de la gráfica anterior el navegador anota un error; después no debe aparecer ninguno
    const err = await pg.evaluate(() => {
      const g = rally.R.getContext();
      while (g.getError());
      for (let i = 0; i < 5; i++) (rally.tick(1 / 60), rally.render());
      return g.getError();
    });
    assert.equal(err, 0);
  }
  await cerrar(pg);
});
test('si la gráfica no vuelve, ofrece recargar', async () => {
  const pg = await abrir(B, F);
  await pg.evaluate(() => rally.R.getContext().getExtension('WEBGL_lose_context').loseContext());
  await pg.waitForFunction("/no volvió/.test(document.getElementById('fallo').textContent)", null, { timeout: 15000 });
  assert.equal(await pg.isVisible('#fallo button'), true);
  await cerrar(pg);
});

test('36 cambios de tramo no aumentan la memoria gráfica', async () => {
  const pg = await abrir(B, F, { guardado: '{"cal":1}' });
  const r = await pg.evaluate(() => {
    const o = [];
    for (let k = 0; k < 36; k++) {
      if (k % 6 === 0) rally.ponerVeh((k / 6) % 2);
      rally.cambiar(k % 6);
      rally.start(k % 2 ? 'race' : 'tt');
      for (let i = 0; i < 20; i++) rally.tick(1 / 60);
      rally.render();
      o.push(rally.censo());
    }
    return o;
  });
  // cada 12 cambios se repite el mismo tramo, vehículo y modo: tiene que ocupar exactamente lo mismo
  for (let k = 24; k < 36; k++) assert.deepEqual(r[k], r[k - 12], 'cambio ' + k);
  assert.ok(Math.max(...r.map((q) => q.texturas)) < 60, 'pico: ' + Math.max(...r.map((q) => q.texturas)));
  await cerrar(pg);
});
test('20 cambios de carro y moto no dejan restos', async () => {
  const pg = await abrir(B, F, { guardado: '{"cal":1,"nom":"JOHNIEL","emb":3}' });
  const r = await pg.evaluate(() => {
    const o = [];
    for (let k = 0; k < 20; k++) {
      rally.sv.mod = k % 7;
      rally.sv.mm = k % 6;
      rally.vestir();
      rally.tick(1 / 60);
      rally.render();
      o.push([rally.censo().texturas, rally.censo().geometrias, rally.S.children.length]);
    }
    return o;
  });
  assert.deepEqual(r[7], r[14]);
  assert.equal(r[3][2], r[19][2]);
  await cerrar(pg);
});

test('misma semilla, misma carrera (carro y moto)', async () => {
  const una = async () => {
    const pg = await abrir(B, F),
      o = [];
    for (const [v, t, m] of [
      [0, 1, 'race'],
      [1, 4, 'race'],
      [1, 5, 'tt'],
    ])
      o.push(await huella(pg, v, t, m, 40));
    await cerrar(pg);
    return o;
  };
  assert.deepEqual(await una(), await una());
});
test('la física da lo mismo a 30, 60 y 144 cuadros', async () => {
  const pg = await abrir(B, F);
  const t = await pg.evaluate(() =>
    [30, 60, 144].map((hz) => {
      rally.cambiar(1);
      rally.start('tt');
      rally.D.auto = 0.93;
      let n = 0;
      while (rally.info()[0] !== 'done' && n++ < hz * 400) rally.tick(1 / hz);
      return rally.sv.t['r3-constanza'] && rally.info()[1];
    }),
  );
  assert.ok(Math.max(...t) - Math.min(...t) < 0.2, t.join(' '));
  await cerrar(pg);
});

test('menús, garaje, escuela, pausa y repetición responden', async () => {
  const pg = await abrir(B, F);
  await pg.evaluate(() => {
    const c = (i) => document.getElementById(i).click();
    c('jugar');
    c('ve-m');
    c('md-race');
    c('ve-c');
    c('md-tt');
    rally.show('garage');
    document.querySelectorAll('#gmo button,#gfi button').forEach((b) => b.click());
    c('azar');
    c('ser');
    rally.show('home');
    c('esc');
    for (let i = 0; i < 60; i++) rally.tick(1 / 60);
    if (rally.ESC.q.on !== true) throw Error('la escuela no abrió');
    rally.ESC.cerrar();
    rally.show('home');
    rally.start('tt');
    rally.D.auto = 0.93;
    let n = 0;
    while (rally.info()[0] !== 'done' && n++ < 24000) rally.tick(1 / 60);
    for (let i = 0; i < 900; i++) rally.tick(1 / 60);
    c('replay');
    for (let i = 0; i < 300; i++) rally.tick(1 / 60);
    rally.render();
  });
  await cerrar(pg);
});
