// pantalla táctil, cabina, retos por enlace, estrellas y modo foto
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { LISTO, navegador } from './comun.mjs';

const F = process.env.JUEGO || 'dist/index.html';
let B;
before(async () => (B = await navegador()));
after(() => B.close());
const abrir = async (w, h, tactil, g = {}, hash = '') => {
  const c = await B.newContext({ viewport: { width: w, height: h }, isMobile: tactil, hasTouch: tactil });
  const p = await c.newPage();
  p.errores = [];
  p.on('pageerror', (e) => p.errores.push(e.message));
  await p.addInitScript(
    (x) => localStorage.getItem('rally-constanza-2') || localStorage.setItem('rally-constanza-2', x),
    JSON.stringify({ v: 4, fab: 2, stage: 1, cal: 4, ...g }),
  );
  await p.goto('file://' + resolve(F) + hash);
  await p.waitForFunction(LISTO, null, { timeout: 90000 });
  await p.evaluate('rally.D.hold=true');
  await p.waitForFunction(() => !document.getElementById('carga'), null, { timeout: 9000 });
  return p;
};
const cerrar = async (p) => {
  assert.deepEqual(p.errores, []);
  await p.context().close();
};
/* cajas visibles de una lista de selectores */
const cajas = (p, l) =>
  p.evaluate(
    (l) =>
      l.flatMap((s) =>
        [...document.querySelectorAll(s)].flatMap((e) => {
          const r = e.getBoundingClientRect(),
            c = getComputedStyle(e);
          return r.width > 1 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05
            ? [
                {
                  s: s + (e.id ? '' : ' ' + (e.dataset.k || e.dataset.s || '')),
                  x: r.x,
                  y: r.y,
                  X: r.right,
                  Y: r.bottom,
                },
              ]
            : [];
        }),
      ),
    l,
  );
const TAM = [
  [844, 390],
  [667, 375],
  [932, 430],
  [390, 844],
  [360, 740],
];
for (const [w, h] of TAM)
  test(`en ${w}×${h} se arranca sin deslizar y nada se pisa en carrera`, async () => {
    const p = await abrir(w, h, true);
    const dentro = async (id) => {
      const [r] = await cajas(p, ['#' + id]);
      assert.ok(r && r.x >= -4 && r.y >= 0 && r.X <= w + 4 && r.Y <= h + 1, `${id} fuera: ${JSON.stringify(r)}`);
    };
    await dentro('jugar');
    await dentro('aju');
    await p.evaluate(() => document.getElementById('jugar').click());
    for (const m of ['tt', 'race', 'champ']) {
      await p.evaluate((m) => document.getElementById('md-' + m).click(), m);
      await dentro('go');
    }
    for (const [tac, caja, gasa] of [
      ['volante', 'auto', false],
      ['botones', 'manual', false],
      ['inclina', 'semi', true],
    ]) {
      await p.evaluate(
        ([tac, caja]) => {
          document.getElementById('tc-' + tac).click();
          rally.ponerCaja(caja);
          document.body.dataset.gasa = 0;
        },
        [tac, caja],
      );
      if (gasa) await p.evaluate(() => (document.body.dataset.gasa = 1));
      await p.evaluate(() => {
        rally.semilla = 5;
        rally.start('race');
        rally.D.auto = 0.9;
        for (let i = 0; i < 60 * 11; i++) rally.tick(1 / 60);
      });
      await p.evaluate(() => (document.getElementById('note').style.opacity = 1));
      await p.waitForTimeout(260);
      const l = await cajas(p, [
        '#pos',
        '#gaps',
        '#note',
        '#sp',
        '#cam',
        '#pause',
        '#mini',
        '#aro',
        '#ret2',
        '#touch button',
      ]);
      assert.ok(l.length > 7, 'faltan controles: ' + l.map((q) => q.s));
      for (const q of l)
        assert.ok(q.x >= -1 && q.y >= -1 && q.X <= w + 1 && q.Y <= h + 1, `${q.s} se sale en ${tac}/${caja}`);
      for (let i = 0; i < l.length; i++)
        for (let j = i + 1; j < l.length; j++) {
          const a = l[i],
            b = l[j],
            ox = Math.min(a.X, b.X) - Math.max(a.x, b.x),
            oy = Math.min(a.Y, b.Y) - Math.max(a.y, b.y);
          assert.ok(ox < 3 || oy < 3, `${a.s} pisa ${b.s} (${ox.toFixed(0)}×${oy.toFixed(0)}) en ${tac}/${caja}`);
        }
      await p.evaluate(() => {
        rally.D.auto = 0;
        document.getElementById('pause').click();
      });
      await dentro('again');
      await p.evaluate(() => document.querySelector('#end [data-home]').click());
    }
    await cerrar(p);
  });

test('deslizar gira en proporción, con el gas pisado a la vez, y al soltar se endereza', async () => {
  const p = await abrir(844, 390, true);
  const r = await p.evaluate(() => {
    rally.start('tt');
    for (let i = 0; i < 60 * 5; i++) rally.tick(1 / 60);
    const z = document.getElementById('zona'),
      ev = (e, t, x, id) =>
        e.dispatchEvent(
          new PointerEvent(t, { pointerId: id, clientX: x, clientY: 300, bubbles: true, cancelable: true }),
        ),
      o = [];
    ev(document.querySelector('#touch .gas'), 'pointerdown', 780, 2);
    for (let i = 0; i < 60; i++) rally.tick(1 / 60);
    o.push(rally.b.v);
    ev(z, 'pointerdown', 150, 1);
    ev(z, 'pointermove', 180, 1);
    o.push(rally.tac.steer);
    ev(z, 'pointermove', 400, 1);
    o.push(rally.tac.steer);
    ev(z, 'pointermove', 316, 1); // 84 px de vuelta: ya está en el centro
    o.push(rally.tac.steer);
    ev(z, 'pointerup', 316, 1);
    o.push(rally.tac.steer);
    return o;
  });
  assert.ok(r[0] > 5, 'el gas no aceleró');
  assert.ok(r[1] > 0.1 && r[1] < 0.6, 'giro parcial ' + r[1]);
  assert.equal(r[2], 1);
  assert.ok(Math.abs(r[3]) < 0.05, 'no volvió al centro ' + r[3]);
  assert.equal(r[4], 0);
  await cerrar(p);
});

test('inclinar gira hacia el lado correcto con el celular acostado de los dos lados y parado', async () => {
  const p = await abrir(844, 390, true, { tac: 'volante' });
  const r = await p.evaluate(async () => {
    DeviceOrientationEvent.requestPermission = async () => 'granted';
    document.getElementById('tc-inclina').click();
    await new Promise((s) => setTimeout(s, 60));
    const o = [];
    // ángulo de la pantalla y [beta, gamma] de una inclinación de 15° hacia la derecha
    for (const [a, b, g0] of [
      [90, 15, -89.9],
      [270, -15, 89.9],
      [0, 89.9 - 25, 0],
    ]) {
      Object.defineProperty(screen.orientation, 'angle', { value: a, configurable: true });
      const g = a ? g0 : 0;
      for (let i = 0; i < 20; i++)
        dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: b, gamma: g }));
      o.push(rally.tac.steer);
    }
    return o;
  });
  assert.ok(r[0] > 0.3 && r[0] < 0.9, 'acostado a la izquierda ' + r[0]);
  assert.ok(Math.abs(r[0] - r[1]) < 0.02, 'acostado a la derecha ' + r[1]);
  assert.ok(Math.abs(r[2]) < 0.05, 'derecho no debe girar ' + r[2]);
  await cerrar(p);
});

test('los retrovisores dibujan en las calidades altas y se apagan en la mínima', async () => {
  const p = await abrir(1100, 620, false, { cam: 2, cal: 1 });
  const r = await p.evaluate(() => {
    rally.semilla = 7;
    rally.start('race');
    rally.D.auto = 0.95;
    for (let i = 0; i < 60 * 12; i++) rally.tick(1 / 60);
    const l = rally.me.lunas,
      o = {};
    for (const c of [0, 1, 2, 3, 4]) {
      rally.calidad(c);
      for (let i = 0; i < 3; i++) (rally.tick(1 / 60), rally.render());
      o[c] = !!l[0][0].material.map;
    }
    o.ven = l.length + ':' + l.filter((q) => q[0].visible).length;
    document.getElementById('cam').click();
    document.getElementById('cam').click();
    rally.tick(1 / 60);
    o.fuera = l.filter((q) => q[0].visible).length;
    return o;
  });
  assert.deepEqual(r, { 0: true, 1: true, 2: true, 3: true, 4: false, ven: '3:3', fuera: 0 });
  await cerrar(p);
});

test('un reto viaja en el enlace y el fantasma llega igual, en carro y en moto', async () => {
  for (const [veh, stage, pide] of [
    [0, 1, 'Constanza, en carro'],
    [1, 2, 'La Cantera, en moto'],
  ]) {
    const p = await abrir(1000, 600, false, { veh, stage, nom: 'ANA' });
    const a = await p.evaluate(
      async ([k, tr]) => {
        rally.start('tt');
        rally.D.auto = 0.93;
        for (let i = 0; i < 60 * 40; i++) rally.tick(1 / 60);
        const rec = rally.rec.map((f) => f.slice(0, 3));
        return { txt: await rally.cifrar({ v: 1, k, tr, t: 171.5, n: 'ANA' }, rally.rec), rec };
      },
      [veh, stage],
    );
    await cerrar(p);
    assert.ok(a.txt.length < 1200, 'enlace largo: ' + a.txt.length);
    const q = await abrir(1000, 600, false, {}, '#reto=' + a.txt);
    await q.waitForFunction(() => !document.getElementById('reto').hidden);
    const t = await q.evaluate(() => document.getElementById('rep1').textContent);
    assert.ok(t.includes('ANA hizo 2:51.500') && t.includes(pide), t);
    await q.click('#rea');
    await q.waitForFunction('rally.reto', null, { timeout: 60000 });
    const g = await q.evaluate(() => rally.reto.rec.map((f) => f.slice(0, 3)));
    const e = a.rec.slice(0, g.length).map((f, i) => Math.hypot(f[0] - g[i][0], f[1] - g[i][1], f[2] - g[i][2]));
    e.sort((x, y) => x - y);
    assert.ok(e[e.length >> 1] < 0.12, 'error típico ' + e[e.length >> 1]);
    assert.ok(e.at(-1) < 3, 'error máximo ' + e.at(-1));
    await cerrar(q);
  }
});

test('un reto cortado o con basura no rompe nada', async () => {
  const p = await abrir(1000, 600, false);
  const r = await p.evaluate(async () => {
    const b = (o) => btoa(JSON.stringify(o)),
      l = [
        '',
        'x',
        'x.y',
        b({ v: 1 }) + '.AAAA',
        b({ v: 1, tr: 99, t: 100 }) + '.AAAA',
        b({ v: 1, tr: 1, t: 1e9 }) + '.AAAA',
      ];
    l.push(b({ v: 1, tr: 0, t: 100, n: '<img src=x onerror=alert(1)>', z: 0 }) + '.' + btoa('a'.repeat(80)));
    l.push(b({ v: 1, tr: 1, t: 100, z: 1 }) + '.' + btoa('no es comprimido'), 'a'.repeat(30000));
    const o = [];
    for (const x of l) o.push(await rally.descifrar(x));
    const bueno = await rally.descifrar(b({ v: 1, tr: 1, t: 100, n: '<b>Ana</b>', z: 0 }) + '.' + btoa('a'.repeat(80)));
    return [o.every((x) => x === null), bueno.n];
  });
  assert.deepEqual(r, [true, 'bAna/b']);
  await p.evaluate(() => (location.hash = '#reto=cortado.xx'));
  await p.waitForFunction(() => document.getElementById('ret').textContent === 'Enlace incompleto');
  assert.equal(await p.evaluate(() => document.getElementById('rea').hidden), true);
  await cerrar(p);
});

test('las estrellas se ganan una sola vez y el acabado cerrado no se aplica', async () => {
  const p = await abrir(1000, 600, false, { aca: 4, es: { 'r4-bani': 7, malo: 99, 'mx2-rodeo': 1 } });
  const r = await p.evaluate(() => {
    const o = [rally.me.pin.g.metalness < 0.1, JSON.stringify(rally.sv.es)];
    rally.start('tt');
    o.push(rally.premiar(10).length, rally.premiar(10).length, rally.sv.es['r4-constanza']);
    return o;
  });
  assert.deepEqual(r, [true, '{"r4-bani":7,"mx2-rodeo":1}', 2, 0, 5]);
  await cerrar(p);
});

test('modo foto: se abre en pausa, gira, toma la foto y vuelve a la carrera', async () => {
  const p = await abrir(1000, 600, false, { cam: 2, cal: 3 });
  await p.evaluate(() => {
    rally.start('tt');
    rally.D.auto = 0.9;
    for (let i = 0; i < 60 * 12; i++) rally.tick(1 / 60);
    document.getElementById('pause').click();
  });
  const t0 = await p.evaluate(() => rally.info()[1]);
  await p.click('#fot');
  const pos = () => p.evaluate(() => (rally.tick(1 / 60), rally.render(), rally.cam.position.toArray()));
  const a = await pos();
  await p.mouse.move(500, 250);
  await p.mouse.down();
  await p.mouse.move(300, 250, { steps: 3 });
  await p.mouse.up();
  const b = await pos();
  assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 2, 'la cámara no giró');
  await p.click('#fod');
  await p.waitForFunction(() => !document.getElementById('fov1').hidden);
  const f = await p.evaluate(async () => {
    const i = document.getElementById('foi');
    await i.decode();
    return [i.naturalWidth, i.src.length];
  });
  assert.ok(f[0] >= 1500 && f[1] > 60000, 'foto ' + f);
  await p.click('#foo');
  await p.click('#fos');
  await p.click('#again');
  assert.deepEqual(await p.evaluate(() => [rally.info()[0], rally.info()[1], document.getElementById('hud').hidden]), [
    'run',
    t0,
    false,
  ]);
  await cerrar(p);
});

test('la bocina abre paso al de adelante, no afecta al de atrás ni al que no te oye', async () => {
  const p = await abrir(1000, 600, false, { level: 0 });
  const r = await p.evaluate(() => {
    rally.semilla = 4;
    rally.start('race');
    rally.D.auto = 0.9;
    for (let i = 0; i < 60 * 9; i++) rally.tick(1 / 60);
    const q = rally.riv,
      s = rally.b.s;
    q.forEach(
      (c, i) => ((c.sordo = 0), (c.cede = 0), (c.d = rally.b.d), (c.s = s + [12, -8, 60, 300, 310, 320, 330][i])),
    );
    Math.random = () => 0.1;
    rally.tocar();
    const o = [q[0].cede > 0, q[1].cede > 0, q[2].cede > 0, rally.b.s === s];
    q[0].cede = 0;
    rally.tocar(); // enseguida: ni suena ni insiste
    return [...o, q[0].cede > 0];
  });
  assert.deepEqual(r, [true, false, false, true, false]);
  await cerrar(p);
});

test('el espejo en pantalla sale solo con alguien detrás, y se puede quitar', async () => {
  const p = await abrir(1000, 600, false, { cal: 1 });
  const r = await p.evaluate(() => {
    rally.start('race');
    rally.D.auto = 0.9;
    for (let i = 0; i < 60 * 9; i++) rally.tick(1 / 60);
    const e = document.getElementById('ret2'),
      ve = (d) => {
        for (let k = 0; k < 130; k++) {
          rally.tick(1 / 60);
          if (d != null) rally.riv.forEach((c) => (c.s = rally.b.s - d));
          if (k % 10 === 9) rally.render();
        }
        return !e.hidden;
      },
      o = [ve(12)];
    rally.riv.forEach((c) => (c.muerto = { tipo: '', kmh: 0 }));
    o.push(ve(null));
    rally.riv.forEach((c) => (c.muerto = null));
    rally.sv.esp = false;
    o.push(ve(12));
    return o;
  });
  assert.deepEqual(r, [true, false, false]);
  await cerrar(p);
});
