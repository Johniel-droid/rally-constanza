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
    JSON.stringify({ v: 7, fab: 2, stage: 5, cal: 4, ...g }),
  );
  await p.goto('file://' + resolve(F) + hash);
  await p.waitForFunction(LISTO, null, { timeout: 90000 });
  await p.evaluate('rally.D.hold=true');
  await p.waitForFunction(() => !document.getElementById('carga'), null, { timeout: 9000 });
  return p;
};
const cerrar = async (p) => {
  assert.deepEqual(p.errores, []);
  // aquí la gráfica va por programa: si quedan cuadros en cola, la página siguiente espera hasta que terminen
  await p.evaluate(() => {
    const c = document.getElementById('c'),
      g = c.getContext('webgl2') || c.getContext('webgl');
    g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
  });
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
  test(`en ${w}×${h} se arranca sin bajar y nada se pisa en carrera`, async () => {
    const p = await abrir(w, h, true);
    const dentro = async (id) => {
      const [r] = await cajas(p, ['#' + id]);
      assert.ok(r && r.x >= -4 && r.y >= 0 && r.X <= w + 4 && r.Y <= h + 1, `${id} fuera: ${JSON.stringify(r)}`);
    };
    for (const letra of [1, 3]) {
      await p.evaluate((l) => document.getElementById('let').children[l].click(), letra);
      for (const k of ['md-tt', 'md-race', 'md-champ', 'md-amigo', 'gar', 'aju']) await dentro(k);
      for (const m of ['tt', 'race', 'champ']) {
        await p.evaluate((m) => document.getElementById('md-' + m).click(), m);
        await dentro('go');
        await p.evaluate(() => document.querySelector('#tramo [data-home]').click());
      }
    }
    // los marcadores se revisan con la letra más grande en la mitad de los casos
    let vez = 0;
    for (const [tac, caja, gasa, tam, zur] of [
      ['volante', 'auto', false, 1, false],
      ['botones', 'manual', false, 2, false],
      ['botones', 'auto', false, 2, true],
      ['lados', 'semi', true, 2, false],
      ['palanca', 'manual', false, 2, false],
      ['palanca', 'semi', false, 0, true],
      ['timon', 'semi', false, 2, false],
      ['timon', 'auto', false, 1, true],
      ['inclina', 'semi', true, 1, false],
      ['botones', 'semi', false, 2, false],
      ['palanca', 'semi', false, 2, false],
      ['timon', 'manual', false, 1, true],
    ]) {
      await p.evaluate(
        ([tac, caja, tam, zur, letra]) => {
          rally.sv.tam = tam;
          rally.sv.zur = zur;
          document.getElementById('tc-' + tac).click();
          rally.ponerCaja(caja);
          document.body.dataset.gasa = 0;
          document.getElementById('let').children[letra].click();
        },
        [tac, caja, tam, zur, vez++ % 2 ? 3 : 1],
      );
      if (gasa) await p.evaluate(() => (document.body.dataset.gasa = 1));
      await p.evaluate(() => {
        rally.semilla = 5;
        rally.start('race');
        rally.D.auto = 0.9;
        for (let i = 0; i < 60 * 11; i++) rally.tick(1 / 60);
        rally.golpe(6);
        for (let i = 0; i < 12; i++) rally.tick(1 / 60);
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
        '#pal',
        '#tim',
        '#ret2',
        '#repb',
        '#touch button',
        '#hpl',
      ]);
      assert.ok(
        l.some((q) => q.s === '#repb'),
        'con el carro dañado sale Reparar',
      );
      assert.ok(l.length > 7, 'faltan controles: ' + l.map((q) => q.s));
      for (const q of l)
        assert.ok(
          q.x >= -1 && q.y >= -1 && q.X <= w + 1 && q.Y <= h + 1,
          `${q.s} se sale en ${tac}/${caja}/${tam}/${zur}`,
        );
      for (let i = 0; i < l.length; i++)
        for (let j = i + 1; j < l.length; j++) {
          const a = l[i],
            b = l[j],
            ox = Math.min(a.X, b.X) - Math.max(a.x, b.x),
            oy = Math.min(a.Y, b.Y) - Math.max(a.y, b.y);
          assert.ok(
            ox < 3 || oy < 3,
            `${a.s} pisa ${b.s} (${ox.toFixed(0)}×${oy.toFixed(0)}) en ${tac}/${caja}/${tam}/${zur}`,
          );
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

/* dedos de verdad, por el protocolo del navegador: [[id, x, y], ...] son los que quedan puestos */
const manos = async (p) => {
  const c = await p.context().newCDPSession(p),
    manda = (type, l) =>
      c.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([id, x, y]) => ({ id, x, y })) });
  let hay = [];
  return async (l) => {
    // en «touchEnd» van los que se levantan
    const van = hay.filter((q) => !l.some((r) => r[0] === q[0])),
      nuevos = l.some((r) => !hay.some((q) => q[0] === r[0]));
    if (van.length) await manda('touchEnd', van);
    if (l.length) await manda(nuevos ? 'touchStart' : 'touchMove', l);
    hay = l;
  };
};
const centro = (p, s) =>
  p.evaluate((s) => {
    const r = document.querySelector(s).getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  }, s);
const pisado = (p) =>
  p.evaluate(() =>
    Object.keys(rally.keys)
      .filter((k) => rally.keys[k])
      .sort()
      .join(),
  );
const enPista = async (g) => {
  const p = await abrir(844, 390, true, g);
  await p.evaluate(() => {
    rally.start('tt');
    for (let i = 0; i < 60 * 5; i++) rally.tick(1 / 60);
  });
  return [p, await manos(p), () => p.evaluate(() => rally.tac.steer)];
};
const IZQ = '#touch [data-k=left]',
  DER = '#touch [data-k=right]',
  GAS = '#touch .gas',
  FRE = '#touch .fre';

test('flechas: dos dedos a la vez, pasar de una a otra sin levantar, y nada queda pisado', async () => {
  const [p, m] = await enPista({});
  const [i, d, g, f] = [await centro(p, IZQ), await centro(p, DER), await centro(p, GAS), await centro(p, FRE)];
  await m([[1, ...g]]);
  assert.equal(await pisado(p), 'gas');
  await m([[1, ...g], [2, ...i]]); // prettier-ignore
  assert.equal(await pisado(p), 'gas,left');
  await m([[1, ...g], [2, ...d]]); // prettier-ignore
  assert.equal(await pisado(p), 'gas,right');
  // por encima de las flechas, sin acertarles, también dobla
  await m([[1, ...g], [2, i[0], i[1] - 90]]); // prettier-ignore
  assert.equal(await pisado(p), 'gas,left');
  await m([[1, ...f], [2, ...i]]); // prettier-ignore
  assert.equal(await pisado(p), 'brake,left', 'del gas al freno sin levantar el dedo');
  await m([[1, ...f]]);
  assert.equal(await pisado(p), 'brake');
  await m([]);
  assert.equal(await pisado(p), '');
  // cincuenta toques rápidos alternados
  for (let k = 0; k < 50; k++) {
    await m([[3, ...(k % 2 ? i : d)]]);
    await m([]);
  }
  assert.equal(await pisado(p), '');
  assert.equal(await p.evaluate(() => document.querySelectorAll('#touch .on').length), 0);
  await cerrar(p);
});

test('si se pierde el aviso de levantar el dedo, el siguiente toque lo suelta; y también al pausar o cambiar de aplicación', async () => {
  for (const tac of ['botones', 'volante', 'palanca', 'timon', 'lados']) {
    const [p, m, giro] = await enPista({ tac });
    const g = await centro(p, tac === 'lados' ? '#touch .man' : GAS);
    // se pierde el «touchend» del dedo que dobla: el juego no se entera de que se levantó
    await p.evaluate(() => {
      window.sordo = (e) => window.pierde && e.stopImmediatePropagation();
      for (const n of ['touchend', 'touchcancel']) window.addEventListener(n, window.sordo, true);
    });
    const dobla = async () => (await giro()) !== 0 || /left|right/.test(await pisado(p));
    await m([[1, 60, 300]]);
    await m([[1, 20, 260]]);
    assert.ok(await dobla(), tac + ' no dobla');
    await p.evaluate('window.pierde = true');
    await m([]);
    assert.ok(await dobla(), 'la prueba no reproduce el fallo');
    await p.evaluate('window.pierde = false');
    await m([[2, ...g]]);
    assert.ok(!(await dobla()), tac + ' se quedó pisado');
    await m([]);
    for (const corta of [
      () => document.getElementById('pause').click(),
      () => dispatchEvent(new Event('blur')),
      () => document.dispatchEvent(new Event('visibilitychange')),
    ]) {
      await m([[1, 60, 300]]);
      await m([[1, 20, 260]]);
      await p.evaluate(corta);
      await p.evaluate(() => rally.tick(1 / 60));
      assert.ok(!(await dobla()), tac + ' sigue doblando tras ' + corta);
      await m([]);
      await p.evaluate(() => rally.EST.panel && document.getElementById('again').click());
    }
    await cerrar(p);
  }
});

test('cada forma de doblar: hacia el lado correcto, en proporción y de vuelta al centro', async () => {
  let [p, m, giro] = await enPista({ tac: 'volante' });
  // pegado al borde: poner el dedo no dobla nada
  await m([[1, 8, 300]]);
  assert.equal(await giro(), 0, 'dobla con solo poner el dedo en el borde');
  await m([[1, 38, 300]]);
  let v = await giro();
  assert.ok(v > 0.1 && v < 0.6, 'giro parcial ' + v);
  await m([[1, 258, 300]]);
  assert.equal(await giro(), 1);
  await m([[1, 174, 300]]); // 84 px de vuelta: ya está en el centro
  assert.ok(Math.abs(await giro()) < 0.05);
  await m([]);
  assert.equal(await giro(), 0);
  await cerrar(p);

  [p, m, giro] = await enPista({ tac: 'palanca' });
  let [x, y] = await centro(p, '#pal');
  await m([[1, x, y]]);
  assert.equal(await giro(), 0);
  await m([[1, x - 30, y]]);
  v = await giro();
  assert.ok(v < -0.2 && v > -0.8, 'palanca ' + v);
  await m([[1, x + 90, y]]);
  assert.equal(await giro(), 1);
  await m([]);
  assert.equal(await giro(), 0);
  await cerrar(p);

  [p, m, giro] = await enPista({ tac: 'timon' });
  [x, y] = await centro(p, '#tim');
  const a = (g) => [[1, x + 55 * Math.sin(g), y - 55 * Math.cos(g)]];
  await m(a(0));
  assert.equal(await giro(), 0);
  await m(a(0.6));
  v = await giro();
  assert.ok(v > 0.2 && v < 0.6, 'volante ' + v);
  for (const g of [0.2, -0.4, -1, -1.6, -2]) await m(a(g));
  assert.equal(await giro(), -1);
  await m([]);
  assert.equal(await giro(), 0);
  await cerrar(p);

  [p, m] = await enPista({ tac: 'lados' });
  await p.evaluate(() => rally.tick(1 / 60));
  assert.equal(await pisado(p), 'gas', 'el gas va solo');
  await m([[1, 200, 200]]);
  assert.equal(await pisado(p), 'gas,left');
  await m([[1, 200, 200], [2, 600, 200]]); // prettier-ignore
  await p.evaluate(() => rally.tick(1 / 60));
  assert.equal(await pisado(p), 'brake', 'los dos lados frenan');
  await m([[2, 600, 200]]);
  await p.evaluate(() => rally.tick(1 / 60));
  assert.equal(await pisado(p), 'gas,right');
  await m([]);
  await cerrar(p);
});

test('con el gas pisado se puede pausar, y desde la pausa se cambian los botones', async () => {
  const [p, m] = await enPista({});
  const g = await centro(p, GAS),
    c = await centro(p, '#pause');
  await m([[1, ...g]]);
  await m([[1, ...g], [2, ...c]]); // prettier-ignore
  await m([[1, ...g]]);
  assert.equal(await p.evaluate(() => rally.EST.panel), 'end');
  assert.equal(await pisado(p), '');
  await m([]);
  await p.tap('#bmp');
  await p.tap('#tc-palanca');
  await p.tap('#zur');
  assert.deepEqual(await p.evaluate(() => [rally.sv.tac, rally.sv.zur, document.body.dataset.tac]), [
    'palanca',
    true,
    'palanca',
  ]);
  await p.tap('#mav');
  assert.equal(await p.evaluate(() => rally.EST.panel), 'end');
  await p.tap('#again');
  await p.evaluate(() => rally.tick(1 / 60));
  const [x] = await centro(p, '#pal'),
    [q] = await centro(p, GAS);
  assert.ok(x > 600 && q < 250, `de zurdo: palanca en ${x}, gas en ${q}`);
  await cerrar(p);
});

test('Reparar se toca con el gas pisado, y el gas sigue pisado', async () => {
  const [p, pon] = await enPista({ rep: { repa: 'marcha', repn: '3', repf: 'si' } });
  await p.evaluate(() => {
    rally.golpe(6);
    for (let i = 0; i < 12; i++) rally.tick(1 / 60);
  });
  const g = [1, ...(await centro(p, GAS))],
    r = [2, ...(await centro(p, '#repb'))];
  await pon([g]);
  await pon([g, r]);
  await pon([g]);
  assert.equal(await p.evaluate(() => rally.EST.rep && rally.EST.rep.modo), 'marcha');
  assert.equal(await pisado(p), 'gas');
  await pon([]);
  assert.equal(await pisado(p), '');
  await cerrar(p);
});

test('la pantalla queda fija: sin zoom con dos dedos ni con doble toque, y sin moverse', async () => {
  const p = await abrir(844, 390, true);
  const m = await manos(p);
  const est = () => p.evaluate(() => [visualViewport.scale, scrollX, scrollY, visualViewport.offsetTop]);
  const pellizca = async () => {
    for (let k = 0; k < 12; k++) await m([[1, 380 - k * 22, 200], [2, 440 + k * 22, 200]]); // prettier-ignore
    await m([]);
    for (let k = 0; k < 2; k++) {
      await m([[1, 700, 120]]);
      await m([]);
    }
    await p.waitForTimeout(400);
  };
  await pellizca();
  assert.deepEqual(await est(), [1, 0, 0, 0], 'en el menú');
  await p.evaluate(() => {
    rally.start('tt');
    for (let i = 0; i < 300; i++) rally.tick(1 / 60);
  });
  await pellizca();
  for (let k = 0; k < 10; k++) await m([[1, 420, 80 + k * 25]]);
  await m([]);
  assert.deepEqual(await est(), [1, 0, 0, 0], 'en carrera');
  // iPhone no hace caso a la etiqueta: el gesto tiene que quedar anulado
  const r = await p.evaluate(() =>
    ['gesturestart', 'gesturechange', 'dblclick'].map(
      (n) => !document.dispatchEvent(new Event(n, { cancelable: true, bubbles: true })),
    ),
  );
  assert.deepEqual(r, [true, true, true]);
  await cerrar(p);
});

test('quien tenía «deslizar» pasa a flechas, y puede volver a escogerlo', async () => {
  const p = await abrir(844, 390, true, { v: 5, tac: 'volante' });
  assert.deepEqual(await p.evaluate(() => [rally.sv.tac, rally.sv.v]), ['botones', 10]);
  await p.evaluate(() => document.getElementById('tc-volante').click());
  // con archivos locales Chromium a veces pierde el almacenamiento al recargar: se abre otra vez con lo que quedó escrito
  const g = await p.evaluate(() => JSON.parse(localStorage.getItem('rally-constanza-2')));
  await cerrar(p);
  const q = await abrir(844, 390, true, g);
  assert.equal(await q.evaluate(() => rally.sv.tac), 'volante');
  await cerrar(q);
});

test('manual: acelera solo, y la palanca se arrastra a la marcha y se suelta en lo verde', async () => {
  const p = await abrir(844, 390, true, { caja: 'manual', coach: true }),
    M = await manos(p);
  await p.evaluate(() => {
    rally.start('tt');
    for (let i = 0; i < 60 * 6; i++) rally.tick(1 / 60);
  });
  const ve = () =>
    p.evaluate(() => ({
      g: rally.b.m.g,
      v: rally.b.v,
      rpm: rally.b.rpm,
      emb: rally.b.emb,
      gas: !!rally.keys.gas,
      bar: !document.getElementById('sin').hidden,
      t: document.getElementById('sint').textContent,
      boton: [...document.querySelectorAll('#touch .gas, #touch .embr, #touch .cam')].filter((b) => b.offsetWidth)
        .length,
    }));
  const pasa = (n) =>
    p.evaluate((n) => {
      for (let i = 0; i < n; i++) rally.tick(1 / 120);
    }, n);
  let q = await ve();
  assert.ok(q.gas && q.g === 1 && q.v > 6, 'arranca solo en primera ' + JSON.stringify(q));
  assert.equal(q.boton, 0, 'ni gas, ni embrague, ni + −');
  const [x, y] = await centro(p, '#hpl');
  /* arrastra de la marcha `a` a la `b` y suelta cuando `cuando` lo diga */
  const S = { 1: [-1, -1], 2: [-1, 1], 3: [0, -1], 4: [0, 1], 5: [1, -1] };
  const cambio = async (a, b, cuando) => {
    await M([[7, x, y]]);
    await M([[7, x + (S[b][0] - S[a][0]) * 43, y + (S[b][1] - S[a][1]) * 36]]);
    await pasa(2);
    const m = await ve();
    assert.ok(
      m.bar && m.g === 0 && m.emb > 0.9 && !/suelta: reversa/i.test(m.t),
      'mientras se arrastra va en neutro ' + JSON.stringify(m),
    );
    await p.evaluate((c) => {
      const f = new Function('o', 'return ' + c);
      let t = 0;
      for (let i = 0; i < 400; i++) {
        t += 1 / 120;
        rally.tick(1 / 120);
        const s = document.getElementById('sin').style,
          n = (k) => parseFloat(s.getPropertyValue(k));
        if (f({ t, x: n('--x'), a: n('--a'), b: n('--b') })) break;
      }
    }, cuando);
    await M([]);
    await pasa(3);
    return ve();
  };
  const verde = 'o.x > o.a + o.b * 0.25 && o.x < o.a + o.b * 0.75';
  await pasa(60);
  q = await cambio(1, 2, verde);
  assert.ok(q.g === 2 && /Perfecto/.test(q.t), JSON.stringify(q));
  const v2 = q.v;
  await pasa(160);
  q = await ve();
  assert.ok(q.v > v2 + 2 && q.gas, 'sigue acelerando solo');
  q = await cambio(2, 3, verde);
  assert.ok(q.g === 3 && /Perfecto.*×2/.test(q.t), 'racha ' + JSON.stringify(q));
  await pasa(120);
  q = await cambio(3, 4, 'o.t > 0.02');
  assert.ok(q.g === 4 && /pronto/.test(q.t), 'antes de tiempo ' + JSON.stringify(q));
  // a mucha velocidad no entra primera, y se queda en la que iba
  await pasa(60);
  await M([[7, x, y]]);
  await M([[7, x - 43, y - 72]]);
  await pasa(4);
  q = await ve();
  assert.match(q.t, /muy rápido/);
  await M([]);
  await pasa(10);
  assert.equal((await ve()).g, 4);
  // bajando: el freno que ibas pisando se queda puesto mientras la mano está en la palanca
  const [fx, fy] = await centro(p, '#touch .fre');
  await M([[8, fx, fy]]);
  await pasa(150);
  await M([]);
  await M([[7, x, y]]);
  const v0 = (await ve()).v;
  await M([[7, x, y - 72]]);
  await p.evaluate(() => {
    for (let i = 0; i < 120; i++) {
      rally.tick(1 / 120);
      const s = document.getElementById('sin').style,
        n = (k) => parseFloat(s.getPropertyValue(k));
      if (n('--x') > n('--a') + n('--b') * 0.25 && n('--x') < n('--a') + n('--b') * 0.75) break;
    }
  });
  q = await ve();
  assert.ok(q.v < v0 - 0.5, `sigue frenando: ${v0} → ${q.v}`);
  await M([]);
  await pasa(3);
  q = await ve();
  assert.ok(q.g === 3 && /Perfecto/.test(q.t), 'baja ' + JSON.stringify(q));
  // quien quiera todos los pedales los tiene
  await p.evaluate(() => {
    document.getElementById('pause').click();
    document.getElementById('pljb').click();
    document.getElementById('again').click();
    for (let i = 0; i < 4; i++) rally.tick(1 / 60);
  });
  q = await ve();
  assert.equal(q.boton, 4);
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

test('un reto viaja en el enlace y el fantasma llega igual, en tramo corto y largo', async () => {
  for (const [stage, id, pide] of [
    [1, 'r5-colonial', 'Zona Colonial'],
    [12, 'r5-platon', 'El Platón'],
  ]) {
    const p = await abrir(1000, 600, false, { stage, nom: 'ANA' });
    const a = await p.evaluate(async (id) => {
      rally.start('tt');
      rally.D.auto = 0.93;
      for (let i = 0; i < 60 * 40; i++) rally.tick(1 / 60);
      const rec = rally.rec.map((f) => f.slice(0, 3));
      return { txt: await rally.cifrar({ v: 2, id, t: 171.5, n: 'ANA' }, rally.rec), rec };
    }, id);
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
  const p = await abrir(1000, 600, false, { aca: 4, es: { 'r4-bani': 7, malo: 99, 'r5-pinar': 1 } });
  const r = await p.evaluate(() => {
    const o = [rally.me.pin.g.metalness < 0.2, JSON.stringify(rally.sv.es)];
    rally.start('tt');
    o.push(rally.premiar(10).length, rally.premiar(10).length, rally.sv.es['r4-constanza']);
    return o;
  });
  assert.deepEqual(r, [true, '{"r4-bani":7,"r5-pinar":1}', 2, 0, 5]);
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

test('avisos del copiloto: se apagan por separado, también en plena carrera, y la voz aparte', async () => {
  const p = await abrir(1280, 720, false, { stage: 9 });
  const corre = (o) =>
    p.evaluate((o) => {
      for (const k of ['avc', 'avr', 'avp', 'avv'])
        if (rally.sv[k] !== o.includes(k)) document.getElementById(k).click();
      window.dichos = [];
      rally.EST.sound = true;
      rally.EST.alHablar = (x) => window.dichos.push(x);
      rally.semilla = 3;
      rally.start('tt');
      rally.D.auto = 0.92;
      const v = new Set();
      let n = 0;
      while (rally.info()[0] !== 'done' && n++ < 60 * 300) {
        rally.tick(1 / 60);
        if (n % 6 === 0 && document.getElementById('note').style.opacity === '1')
          v.add(document.getElementById('nt').textContent);
      }
      return { v: [...v], d: window.dichos.join('. ') };
    }, o);
  const CUR = /izquierda|derecha/i,
    RAM = /cresta|rampa|lomos|salto|baches|lomas|mesa|escalón/i,
    PIS = /cambia|tierra|grava|escarcha|asfalto|puente|angosto|vado/i;
  let r = await corre(['avc', 'avr', 'avp', 'avv']);
  const todas = r.v.join('. ');
  for (const q of [CUR, RAM, PIS]) assert.match(todas, q);
  assert.match(r.d, CUR);
  r = await corre(['avc', 'avv']);
  assert.ok(r.v.length > 4 && r.v.every((x) => CUR.test(x)), r.v.join(' | '));
  assert.doesNotMatch(r.d, RAM);
  r = await corre(['avr', 'avp']);
  assert.ok(r.v.length > 1 && r.v.every((x) => !CUR.test(x)), r.v.join(' | '));
  assert.equal(r.d, '', 'la voz estaba apagada');
  r = await corre([]);
  assert.deepEqual(r, { v: [], d: '' });
  // desde la pausa vale enseguida, y al volver sigue la carrera
  const q = await p.evaluate(() => {
    const c = (i) => document.getElementById(i).click();
    rally.start('tt');
    rally.D.auto = 0.92;
    for (let i = 0; i < 60 * 14; i++) rally.tick(1 / 60);
    const s = rally.b.s;
    c('pause');
    c('eaj');
    c('avc');
    c('ajv');
    const panel = rally.EST.panel;
    c('again');
    let hay = 0;
    for (let i = 0; i < 60 * 14; i++) {
      rally.tick(1 / 60);
      if (document.getElementById('note').style.opacity === '1') hay++;
    }
    return [panel, hay > 0, rally.b.s > s + 50, rally.EST.state];
  });
  assert.deepEqual(q, ['end', true, true, 'run']);
  await cerrar(p);
});

test('el tamaño de la letra cambia los menús, se guarda y nada se sale por los lados', async () => {
  for (const [w, h] of [
    [1280, 720],
    [844, 390],
    [360, 740],
  ]) {
    const p = await abrir(w, h, w < 1000, {});
    const a = [];
    for (const l of [0, 1, 2, 3]) {
      a.push(
        await p.evaluate((l) => {
          const c = (q) => document.querySelector(q).click();
          document.getElementById('let').children[l].click();
          const u = document.getElementById('ui'),
            mal = [],
            ve = (n) => {
              if (u.scrollWidth > u.clientWidth + 1) mal.push(n);
              for (const b of document.querySelectorAll('.pan:not([hidden]) button:not(.st)'))
                if (b.offsetParent && b.scrollWidth > b.clientWidth + 6) mal.push(n + ': ' + (b.id || b.textContent));
            };
          ve('inicio');
          c('#md-race');
          ve('pistas');
          c('#tramo [data-home]');
          c('#aju');
          for (const b of document.getElementById('ajt').children) {
            b.click();
            ve('ajustes ' + b.textContent);
          }
          c('#ajv');
          c('#gar');
          for (const b of document.getElementById('gat').children) {
            b.click();
            ve('garaje ' + b.textContent);
          }
          c('#garage [data-home]');
          return [parseFloat(getComputedStyle(document.querySelector('.modo span')).fontSize), mal.join(' | ')];
        }, l),
      );
    }
    assert.deepEqual(
      a.map((q) => q[1]),
      ['', '', '', ''],
      `${w}×${h}`,
    );
    assert.ok(a[0][0] < a[1][0] && a[1][0] < a[2][0] && a[2][0] < a[3][0], a.map((q) => q[0]).join());
    assert.equal(await p.evaluate(() => JSON.parse(localStorage['rally-constanza-2']).letra), 3);
    await cerrar(p);
  }
});
