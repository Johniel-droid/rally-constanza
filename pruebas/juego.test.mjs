// con navegador: arranque, guardados, tramos, vehículos, física, pérdida de gráfica
import test, { before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { abrir, huella, navegador } from './comun.mjs';
import { revisar } from './pistas.mjs';

const F = process.env.JUEGO || 'dist/index.html';
let B;
before(async () => (B = await navegador()));
after(() => B.close());
afterEach(async () => {
  for (const c of B.contexts()) await c.close(); // si una falla, no deja la página abierta estorbando a las demás
});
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
  'números en texto': '{"mod":"2","c1":"rojo","level":"alto","cam":"x"}',
  'infinitos y nulos': '{"c1":1e999,"c2":null,"level":null,"stage":-1,"vol":{"motor":1e999},"cv":{"dist":-90}}',
  'tipos cambiados':
    '{"t":[],"reg":[1],"vol":5,"cv":"a","pc":[1],"lh":{},"nom":9,"n":{},"caja":"cohete","modo":"nada"}',
  'récords rotos':
    '{"t":{"r4-constanza":{"t":null},"r4-casabito":{"t":150,"rec":[[1,2],null],"spl":["a"]},"r4-bani":5}}',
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
    assert.equal(r.v, 10);
    assert.ok(Number.isFinite(r.s) && r.s > 0);
    if (!['texto vacío', 'nulo'].includes(n)) assert.equal(r.resp, g, 'el original debe quedar en el respaldo');
    await cerrar(pg);
  });

test('un guardado bueno se conserva entero', async () => {
  const g = {
    v: 10,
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
    level: 2,
    stage: 3,
    snd: false,
    caja: 'manual',
    coach: false,
    dano: 'suave',
    modo: 'race',
    cam: 2,
    guia: 1,
    cal: 3,
    aut2: 2,
    fps: true,
    copas: 6,
    les: 2,
    lh: [1, 0, 1],
    cv: { dist: 1.2, alt: 0.9, vib: 0.2 },
    vol: { motor: 0.1, efectos: 0.2, ambiente: 0.3, musica: 0.4, voz: 0.5 },
    t: { 'r4-constanza': rec },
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
      c1: 111,
      c2: 222,
      c3: 333,
      copas: 2,
      t: { 'r4-constanza': rec },
    }),
  });
  const sv = await pg.evaluate(() => rally.sv);
  assert.deepEqual([sv.c1, sv.c2, sv.c3, sv.copas, sv.v], [111, 222, 333, 2, 10]);
  assert.equal(sv.t['r4-constanza'].t, 171.5);
  await cerrar(pg);
});
test('llega la nieve: el tramo elegido sigue siendo el mismo, y solo cambia de colores quien llevaba los de serie', async () => {
  const pasa = async (g) => {
    const pg = await abrir(B, F, { guardado: JSON.stringify({ v: 9, fab: 2, ...g }) }),
      r = await pg.evaluate(() => [rally.sv.stage, rally.EST.STAGES[rally.sv.stage].id, rally.sv.c1, rally.sv.c2]);
    await cerrar(pg);
    return r;
  };
  const a = await pasa({ stage: 13, mod: 0, c1: 0x0b3b8c, c2: 0xffd700, c3: 0xf4efe2 });
  assert.equal(a[0], 17);
  assert.match(a[1], /manabao/);
  assert.notEqual(a[2], 0x0b3b8c);
  const b = await pasa({ stage: 8, mod: 0, c1: 77, c2: 0xffd700, c3: 0xf4efe2 });
  assert.deepEqual([b[0], b[2], b[3]], [8, 77, 0xffd700]);
});
test('quien jugaba en moto vuelve a su carro: colores, tiempos de carro y los de moto archivados', async () => {
  const pg = await abrir(B, F, {
    guardado: JSON.stringify({
      ...{ v: 4, fab: 2, mod: 3, veh: 1, mm: 77, md: 1, cas: 40, rcm: 7, c1: 9, c2: 8, c3: 7, stage: 2 },
      pc: { 0: [1, 2, 3] },
      t: { 'r4-constanza': rec, 'mx2-cerro-moto': { ...rec, t: 99 } },
    }),
  });
  const sv = await pg.evaluate(() => rally.sv);
  assert.deepEqual([sv.c1, sv.c2, sv.c3, sv.mod, sv.stage, sv.v], [1, 2, 3, 3, 8, 10]);
  assert.deepEqual(Object.keys(sv.t), ['r4-constanza']);
  assert.deepEqual([sv.ant['mx2-cerro-moto'].t, sv.ant['mx2-cerro-moto'].rec], [99, null]);
  for (const k of ['veh', 'mm', 'md', 'cas', 'rcm', 'pc']) assert.equal(k in sv, false, k);
  await cerrar(pg);
});
test('un récord con la grabación dañada conserva el tiempo', async () => {
  const pg = await abrir(B, F, {
    guardado: JSON.stringify({ v: 4, fab: 2, stage: 1, t: { 'r4-constanza': { ...rec, rec: [[NaN]] } } }),
  });
  const r = await pg.evaluate(() => (rally.start('tt'), rally.tick(1 / 60), rally.sv.t['r4-constanza']));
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
  const pg = await abrir(B, F, { guardado: '{"v":7,"fab":2,"cal":1}' });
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
  for (const [t, modo] of [
    [5, 'race'],
    [1, 'tt'],
  ]) {
    await pg.evaluate(
      ([t, m]) => {
        rally.cambiar(t);
        rally.start(m);
        rally.D.auto = 0.9;
        for (let i = 0; i < 600; i++) rally.tick(1 / 60);
      },
      [t, modo],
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
    if (t === 5) {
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
    // al soltar algo de la gráfica anterior (por ejemplo, un rival que se abolla) el navegador anota un error suelto.
    // Uno de dibujo saldría en todos los cuadros: se exige que haya tramos seguidos sin ninguno
    const err = await pg.evaluate(() => {
      const g = rally.R.getContext();
      let e = 1;
      for (let k = 0; k < 8 && e; k++) {
        while (g.getError());
        for (let i = 0; i < 5; i++) (rally.tick(1 / 60), rally.render());
        e = g.getError();
      }
      return e;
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

test('39 cambios de tramo no aumentan la memoria gráfica', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":7,"fab":2,"cal":1}' });
  const r = await pg.evaluate(() => {
    const o = [];
    for (let k = 0; k < 39; k++) {
      rally.cambiar(k % 13);
      rally.start((k % 13) % 2 ? 'race' : 'tt');
      for (let i = 0; i < 20; i++) rally.tick(1 / 60);
      rally.render();
      o.push(rally.censo());
    }
    return o;
  });
  // cada 13 cambios se repite el mismo tramo y modo; pasada la primera vuelta, que crea lo compartido, tiene que ocupar exactamente lo mismo
  for (let k = 26; k < 39; k++) assert.deepEqual(r[k], r[k - 13], 'cambio ' + k);
  // antes de la salida se suben también las de los vidrios rotos y la chapa abollada (render/calentar.js)
  assert.ok(Math.max(...r.map((q) => q.texturas)) < 80, 'pico: ' + Math.max(...r.map((q) => q.texturas)));
  await cerrar(pg);
});
test('20 cambios de carro no dejan restos', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":7,"fab":2,"cal":1,"nom":"JOHNIEL","emb":3}' });
  const r = await pg.evaluate(() => {
    const o = [];
    for (let k = 0; k < 20; k++) {
      rally.sv.mod = k % 7;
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

test('misma semilla, misma carrera', async () => {
  const una = async () => {
    const pg = await abrir(B, F),
      o = [];
    for (const [t, m] of [
      [1, 'race'],
      [5, 'race'],
      [12, 'tt'],
    ])
      o.push(await huella(pg, t, m, 40));
    await cerrar(pg);
    return o;
  };
  assert.deepEqual(await una(), await una());
});
test('la física da lo mismo a 30, 60 y 144 cuadros', async () => {
  const pg = await abrir(B, F);
  const t = await pg.evaluate(() =>
    [30, 60, 144].map((hz) => {
      rally.cambiar(8);
      rally.start('tt');
      rally.D.auto = 0.93;
      let n = 0;
      while (rally.info()[0] !== 'done' && n++ < hz * 400) rally.tick(1 / hz);
      return rally.sv.t['r4-constanza'] && rally.info()[1];
    }),
  );
  assert.ok(Math.max(...t) - Math.min(...t) < 0.2, t.join(' '));
  // y la salida: cada rival arranca en el mismo instante, también los que se adelantan
  const r = await pg.evaluate(() =>
    [30, 60, 144].map((hz) => {
      rally.semilla = 12;
      rally.sv.level = 3;
      rally.D.auto = 0.93;
      rally.start('race');
      for (let i = 0; i < hz * 9; i++) rally.tick(1 / hz);
      return [rally.b, ...rally.riv].map((q) => q.s);
    }),
  );
  for (const q of r) q.forEach((s, i) => assert.ok(Math.abs(s - r[0][i]) < 0.6, `carro ${i}: ${s} y ${r[0][i]}`));
  await cerrar(pg);
});

test('menús, garaje, escuela, pausa y repetición responden', async () => {
  const pg = await abrir(B, F);
  await pg.evaluate(() => {
    const c = (i) => document.getElementById(i).click();
    c('md-race');
    c('md-champ');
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

test('los récords de los trazados anteriores se archivan, no se borran', async () => {
  const pg = await abrir(B, F, {
    guardado: JSON.stringify({ v: 3, fab: 2, t: { 'r3-constanza': rec, 'mx1-cerro': { ...rec, t: 99 } } }),
  });
  const sv = await pg.evaluate(() => rally.sv);
  assert.deepEqual(Object.keys(sv.t), []);
  assert.equal(sv.ant['r3-constanza'].t, 171.5);
  assert.equal(sv.ant['mx1-cerro'].t, 99);
  assert.equal(await visible(pg, 'avi'), false);
  await cerrar(pg);
});
test('cada piso frena, acelera y agarra distinto', async () => {
  const pg = await abrir(B, F);
  const r = await pg.evaluate(() =>
    Object.fromEntries(
      ['asfalto', 'asfaltoM', 'tierra', 'grava', 'barro', 'hierba', 'escarcha'].map((p) => [
        p,
        JSON.parse(rally.banco(p)),
      ]),
    ),
  );
  const f = (p) => r[p].freno100,
    g = (p) => r[p].v14.g;
  assert.ok(f('asfaltoM') > f('asfalto') * 1.2, 'mojado frena peor que seco');
  assert.ok(f('tierra') > f('asfalto') * 1.2);
  assert.ok(f('grava') > f('tierra') * 1.15);
  assert.ok(f('escarcha') > f('grava') * 1.25);
  assert.ok(g('hierba') < g('tierra') * 0.8, 'la hierba agarra menos que la pista');
  assert.ok(r.barro.c100 > r.tierra.c100 * 1.25, 'el barro cuesta para acelerar');
  await cerrar(pg);
});
for (const T of [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
  [11, 12, 13, 14],
  [15, 16, 17, 18],
  [19, 20, 21],
  [22, 23, 24],
  [25, 26, 27],
])
  test(`tramos ${T.join(', ')}: se recorren enteros, sin nada fijo en el camino y con varios pisos`, async () => {
    const pg = await abrir(B, F, { guardado: '{"v":7,"fab":2,"cal":4,"dano":"suave"}' });
    for (const t of T) {
      const r = await revisar(pg, t);
      assert.deepEqual(r.dentro, [], r.nombre + ': obstáculos en el camino');
      assert.ok(r.escalon < 0.7, `${r.nombre}: escalón de ${r.escalon}`);
      const q = await pg.evaluate(() => {
        rally.semilla = 5;
        rally.start('tt');
        rally.D.auto = 0.95;
        let i = 0,
          hondo = 0;
        while (rally.info()[0] !== 'done' && i++ < 60 * 600) {
          rally.tick(1 / 60);
          const b = rally.b;
          hondo = Math.min(hondo, b.P.y - 0.52 - rally.terreno(b.P.x, b.P.z, b.i).y);
        }
        return {
          fin: rally.info()[0],
          hondo,
          pen: rally.b.pen,
          pisos: new Set(rally.sectores().map((x) => x[1])).size,
        };
      });
      assert.equal(q.fin, 'done', r.nombre);
      assert.equal(q.pen, 0, r.nombre + ': pidió ayuda');
      assert.ok(q.hondo > -0.35, `${r.nombre}: se hundió ${q.hondo}`);
      assert.ok(q.pisos >= 2, r.nombre + ': pisos ' + q.pisos);
    }
    await cerrar(pg);
  });
test('fuera de la pista y trabado siempre se ofrece volver, y funciona', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":7,"fab":2,"cal":4,"dano":"suave"}' });
  for (const [t, s, d] of [
    [6, 809, -13],
    [8, 1974, 14],
    [9, 1529, -11],
    [5, 2694, 12],
    [2, 986, 14],
    [3, 913, 14],
    [10, 840, -13],
    [12, 3602, 14],
  ]) {
    const r = await pg.evaluate(
      ([t, s, d]) => {
        rally.cambiar(t);
        rally.start('tt');
        for (let i = 0; i < 240; i++) rally.tick(1 / 60);
        const c = rally.lanzar(s, d, 3);
        for (const k of ['P', 'Q', 'V', 'A']) rally.b[k].copy(c[k]);
        rally.b.i = c.i;
        rally.b.s = c.s;
        rally.b.d = c.d;
        const v = document.getElementById('volv');
        rally.keys.gas = true; // el jugador intenta salir a gas
        let i = 0;
        while (v.hidden && Math.abs(rally.b.d) > 5 && i++ < 60 * 12) rally.tick(1 / 60);
        const visto = !v.hidden;
        rally.keys.gas = false;
        if (visto) v.click();
        rally.tick(1 / 60);
        return [visto || Math.abs(rally.b.d) <= 5, !visto || Math.abs(rally.b.d) < 2.5, i];
      },
      [t, s, d],
    );
    assert.ok(r[0] && r[1], `tramo ${t} en ${s}: ${r}`);
  }
  await cerrar(pg);
});

test('los diez carros son distintos, enteros, con ventanas abiertas y caben en su caja de choque', async () => {
  const pg = await abrir(B, F);
  const l = await pg.evaluate(() => {
    const o = [];
    for (let m = 0; m < 10; m++) {
      rally.sv.mod = m;
      rally.serie();
      for (let i = 0; i < 3; i++) rally.tick(1 / 60);
      const q = rally.me,
        g = q.cuerpo.geometry,
        P = g.attributes.position.array,
        N = g.attributes.normal.array,
        cv = q.pin.g.map.image,
        x = cv.getContext('2d'),
        U = g.attributes.uv,
        mira = (z, y) => {
          // alfa de la pintura en el costado, en ese punto
          const u = (2.32 - z) / 4.64,
            v = (1.6 - y) / 6.62;
          return x.getImageData(Math.round(u * cv.width), Math.round(v * cv.height), 1, 1).data[3];
        };
      let malo = 0,
        a = 0,
        l0 = 0,
        l1 = 0,
        t = 0;
      for (let i = 0; i < P.length; i += 3) {
        if (![P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2]].every(isFinite)) malo++;
        a = Math.max(a, Math.abs(P[i]));
        l0 = Math.min(l0, P[i + 2]);
        l1 = Math.max(l1, P[i + 2]);
      }
      q.root.traverseVisible((o) => {
        if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      });
      o.push({
        malo,
        a,
        l0,
        l1,
        t,
        uv: U.count === P.length / 3,
        puerta: mira(0.35, 0.55),
        vidrio: mira(0.15, 1.12),
        piezas: Object.keys(q.piezas).length,
      });
    }
    return o;
  });
  console.log('   triángulos', l.map((c) => Math.round(c.t / 100) / 10).join(' '));
  for (const c of l) {
    assert.equal(c.malo, 0);
    assert.ok(c.uv);
    assert.ok(c.a > 0.86 && c.a < 1.03, 'ancho ' + c.a);
    assert.ok(c.l0 > -2.2 && c.l1 < 2.2, 'largo ' + [c.l0, c.l1]);
    assert.equal(c.puerta, 255, 'la puerta va pintada');
    assert.equal(c.vidrio, 0, 'la ventana va abierta');
    assert.equal(c.piezas, 6);
    assert.ok(c.t < 54000, 'triángulos ' + c.t);
  }
  assert.equal(new Set(l.map((c) => (c.l1 - c.l0).toFixed(2) + c.a.toFixed(2))).size, 10, 'siluetas distintas');
  await cerrar(pg);
});

test('ríos, charcos y salinas quedan acostados en el terreno, nunca en el aire', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":7,"fab":2,"cal":4}' });
  const r = await pg.evaluate(() => {
    const mal = [],
      cuenta = { rios: 0, charcos: 0, salinas: 0 };
    for (const modo of ['tt', 'race'])
      for (let t = 1; t < rally.STAGES.length; t++) {
        rally.EST.mode = modo;
        rally.cambiar(t);
        const { X, Z } = rally.arreglos(),
          n = rally.STAGES[t].name + ' ' + modo;
        const piso = (x, z) => {
          let b = 1e18,
            j = 0;
          for (let i = 0; i < X.length; i++) {
            const q = (x - X[i]) ** 2 + (z - Z[i]) ** 2;
            if (q < b) {
              b = q;
              j = i;
            }
          }
          return rally.terreno(x, z, j);
        };
        const mira = (que, x, y, z, alto) => {
          const g = piso(x, z);
          if (y - g.y > alto)
            mal.push(`${n}: ${que} a ${(y - g.y).toFixed(2)} m, km ${g.s | 0}, lado ${g.d.toFixed(0)}`);
          return g;
        };
        rally.ver(true);
        rally.EST.W.traverse((m) => {
          const q = m.material;
          if (!q || !m.geometry) return;
          if (q.customProgramCacheKey && q.customProgramCacheKey() === 'agua') {
            const a = m.geometry.attributes.position;
            cuenta.rios++;
            // de cada cuatro puntos, los de los extremos son las orillas
            for (let i = 0; i < a.count; i++) {
              const o = i % 4 === 0 || i % 4 === 3,
                x = a.getX(i),
                z = a.getZ(i);
              if (Math.abs(piso(x, z).d) < 5.2 && !(piso(x, z).y < a.getY(i))) continue; // bajo el puente
              mira(o ? 'orilla' : 'agua', x, a.getY(i), z, o ? 0.12 : 1.6);
            }
          } else if (m.isInstancedMesh && m.geometry.type === 'CircleGeometry') {
            const M = m.instanceMatrix.array,
              a = m.geometry.attributes.position;
            for (let k = 0; k < m.count; k++) {
              cuenta.charcos++;
              const e = M.subarray(k * 16, k * 16 + 16);
              for (let i = 1; i < a.count; i += 2) {
                const x = a.getX(i),
                  z = a.getZ(i),
                  w = [0, 1, 2].map((c) => e[c] * x + e[8 + c] * z + e[12 + c]);
                mira('charco', ...w, 0.14);
              }
            }
          }
        });
        for (const l of rally.llanos)
          for (const u of [-39, -20, 0, 20, 39])
            for (const v of [-27, 0, 27]) {
              cuenta.salinas++;
              mira('salina', l.x + u, l.y + 0.05, l.z + v, 0.12);
            }
      }
    return { mal: mal.slice(0, 25), n: mal.length, cuenta };
  });
  assert.deepEqual(r.mal, [], r.n + ' puntos en el aire');
  assert.ok(r.cuenta.rios >= 20 && r.cuenta.charcos > 50 && r.cuenta.salinas > 0, JSON.stringify(r.cuenta));
  console.log('  ', JSON.stringify(r.cuenta));
  await cerrar(pg);
});

test('el fogonazo y el humo salen por la boca del escape de cada carro', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":7,"fab":2,"cal":4,"stage":1}' });
  const r = await pg.evaluate(() =>
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((mod) => {
      rally.sv.mod = mod;
      rally.vestir();
      const e = rally.me.escape,
        // el tubo es lo que más atrás queda a esa altura y ese lado: la boca tiene que tocarlo
        m = rally.me.root;
      m.position.set(0, 0, 0);
      m.quaternion.set(0, 0, 0, 1);
      rally.me.caja.position.set(0, 0, 0); // las medidas del carro van desde el suelo
      rally.me.caja.rotation.set(0, 0, 0);
      m.updateMatrixWorld(true);
      let cerca = 9;
      m.traverse((o) => {
        if (!o.isMesh || !o.geometry.attributes.position) return;
        const a = o.geometry.attributes.position,
          M = o.matrixWorld.elements;
        for (let i = 0; i < a.count; i++) {
          const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)],
            p = [0, 1, 2].map((c) => M[c] * x + M[4 + c] * y + M[8 + c] * z + M[12 + c]);
          cerca = Math.min(cerca, Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]));
        }
      });
      return [e[0], cerca < 0.12];
    }),
  );
  for (const [i, [, toca]] of r.entries()) assert.ok(toca, 'carro ' + i);
  assert.ok(new Set(r.map((q) => q[0])).size > 6, 'cada uno tiene el escape en su sitio');
  await cerrar(pg);
});

test('al llegar los seis tramos nuevos, el que tenías elegido sigue siendo el mismo lugar', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":8,"fab":2,"cal":4,"stage":9}' });
  const r = await pg.evaluate(() => [rally.sv.v, rally.STAGES[rally.sv.stage].id, rally.STAGES.length]);
  assert.deepEqual(r, [10, 'r4-jarabacoa', 28]);
  await cerrar(pg);
});
test('las luces de atrás son rojas, suben al frenar y dejan resplandor', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":9,"fab":2,"cal":4,"stage":12,"modo":"race"}' });
  const r = await pg.evaluate(() => {
    const o = [];
    rally.start('race');
    rally.D.auto = 0.8;
    for (let i = 0; i < 600; i++) rally.tick(1 / 60);
    for (let mod = 0; mod < 10; mod++) {
      const ver = (fr) => {
        rally.EST.state = 'pause';
        rally.b.fre = fr;
        rally.tick(1 / 60);
        return rally.me.stop.map((s) => s.material.color.toArray());
      };
      rally.sv.mod = mod;
      rally.vestir();
      o.push([ver(0), ver(1)]);
    }
    return o;
  });
  for (const [n, f] of r) {
    assert.equal(n.length, 3, 'dos faroles y la tercera luz');
    for (const [a, b] of n.map((q, i) => [q, f[i]])) {
      assert.ok(a[0] > 0.7 && a[1] < a[0] * 0.05 && a[2] < a[0] * 0.05, 'encendida en rojo: ' + a);
      assert.ok(b[0] > a[0] * 2, 'al frenar sube');
    }
  }
  await cerrar(pg);
});
test('cada carro tiene su interior, con relojes que se mueven y todo por dentro de la cabina', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":9,"fab":2,"cal":3,"stage":2,"cam":2}' });
  const r = await pg.evaluate(() => {
    const o = [];
    rally.start('tt');
    rally.EST.camM = 2;
    rally.D.auto = 0.8;
    for (let i = 0; i < 400; i++) rally.tick(1 / 60);
    for (let mod = 0; mod < 10; mod++) {
      rally.sv.mod = mod;
      rally.vestir();
      const m = rally.me,
        leer = () => {
          m.tT = 0;
          rally.tick(1 / 60);
          const c = m.tab.g.canvas,
            d = m.tab.g.getImageData(0, 0, c.width, c.height).data;
          let h = 7;
          for (let i = 0; i < d.length; i += 52) h = (h * 31 + d[i]) | 0;
          return h;
        },
        a = leer();
      for (let i = 0; i < 90; i++) rally.tick(1 / 60);
      const b = leer();
      // nada del interior asoma por encima del techo
      m.root.position.set(0, 0, 0);
      m.root.quaternion.set(0, 0, 0, 1);
      m.caja.position.set(0, 0, 0);
      m.caja.rotation.set(0, 0, 0);
      m.root.updateMatrixWorld(true);
      let alto = 0,
        ancho = 0;
      m.In.traverse((q) => {
        // la malla grande: tablero, butacas, jaula y copiloto (el retrovisor va aparte)
        if (!q.isMesh || q.parent !== m.In || q.geometry.attributes.position.count < 4000) return;
        q.geometry.computeBoundingBox();
        const x = q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld);
        alto = Math.max(alto, x.max.y);
        ancho = Math.max(ancho, x.max.x);
      });
      o.push([m.tab.tipo, a !== b, m.S.E.cab.yr.reduce((t, v) => Math.max(t, v[1]), 0) - alto, ancho]);
    }
    return o;
  });
  assert.ok(new Set(r.map((q) => q[0])).size === 5, 'cinco clases de relojes');
  for (const [t, se, libre, ancho] of r) {
    assert.ok(se, t + ': los relojes se mueven');
    assert.ok(libre > 0.005, 'el interior asoma por el techo: ' + libre);
    assert.ok(ancho < 0.86, 'el interior asoma por la puerta: ' + ancho);
  }
  await cerrar(pg);
});

test('el piloto hace lo que se oye y se ve: paletas, palanca, bocina y agua', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":10,"fab":2,"cal":3,"stage":5,"cam":2,"caja":"semi","inr":{"cm":1}}' });
  const r = await pg.evaluate(() => {
    const o = {},
      an = (n) => {
        for (let i = 0; i < n; i++) rally.tick(1 / 60);
      },
      mano = (e) => rally.EST.me.manos.find((q) => q.e === e).G.position.clone(),
      // lo más lejos que llegó cada mano y lo más que se movió algo durante el gesto
      mira = (n, f) => {
        const a = [mano(1), mano(-1)],
          m = [0, 0, 0];
        for (let i = 0; i < n; i++) {
          rally.tick(1 / 60);
          m[0] = Math.max(m[0], mano(1).distanceTo(a[0]));
          m[1] = Math.max(m[1], mano(-1).distanceTo(a[1]));
          m[2] = Math.max(m[2], f ? Math.abs(f()) : 0);
        }
        return m.map((x) => +x.toFixed(3));
      },
      entra = () => {
        rally.start('tt');
        rally.D.auto = 0.5;
        an(60 * 6);
        rally.D.auto = 0;
        an(50);
      };
    entra();
    const me = () => rally.EST.me,
      lev = (e) => () => me().lev.find((l) => l.e === e).G.rotation.y;
    o.nada = mira(20);
    rally.b.m.g++;
    o.sube = mira(16, lev(-1));
    o.otra = lev(1)();
    an(20);
    rally.b.m.g--;
    o.baja = mira(16, lev(1));
    an(20);
    document.getElementById('boc').dispatchEvent(new PointerEvent('pointerdown', { cancelable: true }));
    o.boc = mira(14);
    an(60);
    o.vuelve = [mano(1), mano(-1)].map((v) => v.distanceTo(me().vol.position) < 0.2);
    const pb = me().pb;
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN' }));
    an(4);
    o.antes = pb.lava > 0; // todavía no llegó la mano
    o.agua = mira(20, () => me().stk.rotation.z);
    o.luego = pb.lava > 0;
    // con palanca se mueve la mano entera
    rally.sv.inr = { cm: 0 };
    rally.vestir();
    entra();
    rally.b.m.g++;
    o.palanca = mira(16, () => me().pal.rotation.x);
    o.sinPaletas = me().lev.length;
    return o;
  });
  assert.ok(r.sube[2] > 0.08 && Math.abs(r.otra) < 0.01, 'sube con la paleta derecha ' + JSON.stringify(r));
  assert.ok(r.baja[2] > 0.08, 'baja con la izquierda');
  assert.ok(r.sube[1] < 0.1, 'con paletas la mano no suelta el aro: ' + r.sube);
  assert.ok(r.boc[0] > 0.1 && r.boc[1] < 0.1, 'la izquierda va a la bocina: ' + r.boc);
  assert.deepEqual(r.vuelve, [true, true]);
  assert.deepEqual([r.antes, r.luego], [false, true], 'el agua sale cuando llega la mano');
  assert.ok(r.agua[1] > 0.05 && r.agua[2] > 0.15, 'la derecha baja la palanquita: ' + r.agua);
  assert.ok(
    r.palanca[1] > 0.15 && r.palanca[2] > 0.15 && r.sinPaletas === 0,
    'con palanca va la mano entera: ' + r.palanca,
  );
  await cerrar(pg);
});

test('el interior se arma a gusto, se guarda, y lo dañado se descarta', async () => {
  const pg = await abrir(B, F);
  const r = await pg.evaluate(() => {
    const $ = (i) => document.getElementById(i),
      o = {};
    $('gar').click();
    document.querySelector('#gat [data-k=interior]').click();
    for (let i = 0; i < 20; i++) rally.tick(1 / 60);
    o.filas = [...document.querySelectorAll('#gii .fil')].map((f) => {
      const b = f.querySelectorAll('button')[1],
        v = new Set();
      for (let i = 0; i < 9; i++) {
        b.click();
        rally.tick(1 / 60);
        v.add(f.querySelector('output').textContent);
      }
      return v.size;
    });
    rally.render();
    o.inr = { ...rally.sv.inr };
    return o;
  });
  assert.ok(r.filas.length >= 8, r.filas.join());
  for (const n of r.filas) assert.ok(n >= 2, r.filas.join());
  await pg.waitForTimeout(400);
  assert.deepEqual(await pg.evaluate(() => JSON.parse(localStorage.getItem('rally-constanza-2')).inr), r.inr);
  assert.deepEqual(pg.errores || [], []);
  await cerrar(pg);
  const p2 = await abrir(B, F, { guardado: JSON.stringify({ v: 10, inr: { re: 99, as: 2, ct: 'x', cf: 0x112233 } }) });
  const q = await p2.evaluate(() => ({ ...rally.sv.inr }));
  assert.deepEqual([q.re, q.as, q.ct, q.cf], [undefined, 2, undefined, 0x112233]);
  await cerrar(p2);
});

test('el piloto se viste en el garaje, se guarda, se revisa y se baja del carro para verse', async () => {
  const pg = await abrir(B, F, { guardado: '{"v":10,"fab":2,"cal":1}' });
  const r = await pg.evaluate(() => {
    const $ = (i) => document.getElementById(i),
      avanza = (n) => {
        for (let i = 0; i < n; i++) rally.tick(1 / 60);
        rally.render();
      },
      depie = () => rally.S.children.filter((o) => o.userData.piloto && o.visible).length,
      o = {};
    avanza(3);
    o.casa = [depie(), rally.EST.me.casco.visible];
    $('gar').click();
    avanza(3);
    o.antes = [depie(), rally.EST.me.casco.visible];
    document.querySelector('#gat [data-k=piloto]').click();
    avanza(20);
    o.durante = [depie(), rally.EST.me.casco.visible];
    // todas las opciones de cada fila, y todos los colores de cada parte
    o.filas = [...document.querySelectorAll('#gpi .fil')].map((f) => {
      const b = f.querySelectorAll('button')[1],
        v = new Set();
      for (let i = 0; i < 11; i++) {
        b.click();
        avanza(1);
        v.add(f.querySelector('output').textContent);
      }
      return v.size;
    });
    [...$('gpp').children].forEach((b, i) => {
      b.click();
      $('gps').children[i % 5].click();
    });
    o.partes = Object.keys(rally.sv.pi).length;
    const c = [rally.sv.c1, rally.sv.mod];
    $('azar').click();
    o.igual = c.join() === [rally.sv.c1, rally.sv.mod].join(); // al azar, aquí, solo toca al piloto
    avanza(5);
    o.pi = { ...rally.sv.pi };
    document.querySelector('#gat [data-k=colores]').click();
    avanza(3);
    o.despues = [depie(), rally.EST.me.casco.visible];
    return o;
  });
  assert.deepEqual(r.casa, [1, false], 'en el menú espera al lado de su carro');
  assert.deepEqual(r.antes, [0, true]);
  assert.deepEqual(r.durante, [1, false]);
  assert.deepEqual(r.despues, [0, true]);
  assert.deepEqual(r.filas, [4, 10, 5, 8, 3, 3, 3]);
  assert.equal(r.partes, 13);
  assert.ok(r.igual);
  await pg.waitForTimeout(400);
  const gu = await pg.evaluate(() => JSON.parse(localStorage.getItem('rally-constanza-2')).pi);
  assert.deepEqual(gu, r.pi);
  await cerrar(pg);
  // lo que no existe se descarta y el resto se respeta
  const p2 = await abrir(B, F, { guardado: JSON.stringify({ v: 9, pi: { ca: 99, cd: 3, k1: 'rojo', t1: 0x123456 } }) });
  const pi = await p2.evaluate(() => ({ ...rally.sv.pi }));
  assert.equal(pi.cd, 3);
  assert.equal(pi.t1, 0x123456);
  assert.ok(pi.ca === undefined || pi.ca < 4);
  assert.ok(pi.k1 === undefined || typeof pi.k1 === 'number');
  await cerrar(p2);
});
