// carros con carácter propio, minijuego de arranque y modo Carnaval con sus habilidades
import test, { after, afterEach, before } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { LISTO, abrir, navegador } from './comun.mjs';
import { Servidor, espera, persona, toca } from './dos.mjs';

const F = process.env.JUEGO || 'dist/index.html';
let B;
before(async () => (B = await navegador()));
after(() => B.close());
afterEach(() => Promise.all(B.contexts().map((c) => c.close())));
const nuevo = (g = {}) => abrir(B, F, { guardado: JSON.stringify({ v: 8, fab: 2, stage: 2, cal: 4, ...g }) });
const cerrar = async (p) => {
  assert.deepEqual(p.errores, []);
  await p.context().close();
};

test('cada carro corre como dice su ficha, son bien distintos y ninguno gana en todo', async () => {
  const p = await nuevo();
  const r = await p.evaluate(() =>
    rally.cifras.map((m, i) => {
      const a = JSON.parse(rally.banco('asfalto', i)),
        t = JSON.parse(rally.banco('tierra', i));
      return { n: m.n, dice: m.m, mide: [a.c100, a.punta, a.freno100, a.v22.g, t.v22.g] };
    }),
  );
  for (const q of r)
    q.dice.forEach((v, k) =>
      assert.ok(Math.abs(q.mide[k] - v) < v * 0.03, `${q.n}: la ficha dice ${v} y en pista da ${q.mide[k]}`),
    );
  const col = (k) => r.map((q) => q.mide[k]),
    ancho = (k) => Math.max(...col(k)) / Math.min(...col(k));
  assert.ok(ancho(0) > 1.5, 'de 0 a 100 se tiene que notar');
  assert.ok(ancho(1) > 1.15, 'y en la punta');
  assert.ok(ancho(2) > 1.25, 'y al frenar');
  const mejor = [0, 1, 2, 3, 4].map((k) => col(k).indexOf((k === 0 || k === 2 ? Math.min : Math.max)(...col(k))));
  assert.ok(new Set(mejor).size >= 3, 'hay mejores distintos: ' + mejor);
  // con el mismo piloto, en cuatro tramos bien distintos la suma queda pareja
  const T = await p.evaluate(() => [1, 3, 7, 10].map((k) => rally.cronos(k))),
    suma = T[0].map((_, i) => i).map((i) => T.reduce((s, t) => s + t[i], 0));
  assert.ok(Math.max(...suma) / Math.min(...suma) < 1.03, suma.map((x) => x.toFixed(1)).join(' '));
  assert.ok(new Set(T.map((t) => t.indexOf(Math.min(...t)))).size >= 2, 'el mejor cambia según el tramo');
  await cerrar(p);
});

test('arranque: quien sostiene la aguja sale antes; sin gas se queda corto y a fondo quema gomas', async () => {
  const p = await nuevo({ modo: 'race' });
  const L = await p.evaluate(() => {
    const o = {};
    for (const como of ['bien', 'nada', 'fondo', 'solo']) {
      rally.semilla = 4;
      rally.D.auto = 0;
      rally.keys.gas = false;
      rally.start('race');
      if (como === 'solo') rally.D.auto = 0.9;
      let t0 = null;
      for (let i = 0; i < 60 * 8; i++) {
        const q = rally.EST.lar;
        if (q) rally.keys.gas = como === 'bien' ? q.x + q.v * 0.12 < q.c : como === 'fondo';
        else if (como !== 'solo') rally.keys.gas = true;
        rally.tick(1 / 60);
        if (t0 === null && rally.b.v > 1) t0 = rally.EST.state === 'count' ? 0.2 - rally.EST.cd : rally.EST.t;
        if (rally.EST.state === 'run' && rally.EST.t >= 2) break;
      }
      o[como] = [rally.EST.largo, +t0.toFixed(2), +(rally.b.s - 20).toFixed(1), document.getElementById('lar').hidden];
    }
    rally.keys.gas = false;
    rally.D.auto = 0;
    o.rivales = rally.riv.map((q) => q.rt);
    return o;
  });
  assert.equal(L.bien[0], 'perfecta');
  assert.equal(L.nada[0], 'floja');
  assert.equal(L.fondo[0], 'quemada');
  assert.equal(L.solo[0], '');
  assert.ok(L.bien[1] < 0, 'arranca antes de la salida: ' + L.bien[1]);
  assert.ok(L.nada[1] > L.bien[1] + 0.3 && L.fondo[1] > L.bien[1] + 0.3);
  assert.ok(L.bien[2] > L.nada[2] + 3 && L.bien[2] > L.fondo[2] + 5, JSON.stringify(L));
  for (const k of ['bien', 'nada', 'fondo']) assert.equal(L[k][3], true, 'la barra se quita');
  assert.ok(Math.min(...L.rivales) > -0.35, 'ninguno sale antes que una salida perfecta');
  // se puede apagar
  const q = await p.evaluate(() => {
    document.getElementById('laj').click();
    rally.start('race');
    return [rally.sv.lar, rally.EST.lar];
  });
  assert.deepEqual(q, [false, null]);
  await cerrar(p);
});

test('cada habilidad hace lo suyo y el escudo para un golpe', async () => {
  const p = await nuevo({ stage: 15, modo: 'hab' });
  const r = await p.evaluate(() => {
    const o = {},
      b = () => rally.b,
      q = () => rally.riv[0];
    /* recta limpia: yo detrás o delante del rival, a la misma velocidad */
    const pon = (ds, d = 0) => {
      rally.semilla = 3;
      rally.start('hab');
      rally.D.auto = 0.9;
      rally.riv.forEach((z) => (z.rt = 999));
      while (rally.EST.state !== 'run') rally.tick(1 / 60);
      const s = rally.HB.tiras.find((z) => z.s > 400).s - 30;
      rally.HB.cajas = [];
      rally.HB.tiras = [];
      rally.setS(s, 22);
      const z = rally.lanzar(s + ds, d, 22);
      Object.assign(q(), { i: z.i, s: z.s, d: z.d, rt: 0 });
      q().P.copy(z.P);
      q().Q.copy(z.Q);
      q().V.copy(z.V);
      q().m = z.m;
    };
    const usa = (k, n = 1) => {
      Object.assign(b(), { hab: k, cargas: k === 1 ? 3 : 1, rul: 0 });
      for (let i = 0; i < n; i++) rally.usar();
    };
    const sigue = (t, f) => {
      for (let i = 0; i < t * 60; i++) {
        rally.tick(1 / 60);
        if (f && f()) return i / 60;
      }
      return null;
    };
    pon(300);
    sigue(1.5);
    const sin = b().v;
    pon(300);
    usa(0);
    sigue(1.5);
    o.turbo = b().v - sin;
    pon(300);
    usa(1);
    sigue(1);
    o.quedan = b().cargas;
    rally.usar();
    sigue(1.2);
    rally.usar();
    o.acabo = [b().cargas, b().hab];
    pon(22);
    usa(2);
    o.coco = sigue(3, () => q().tro > 0);
    o.dados = rally.HB.dados;
    pon(-14);
    usa(3);
    o.aceite = sigue(3, () => q().tro > 0);
    pon(5, 2.4);
    sigue(0.02);
    usa(5);
    o.vejiga = q().tro > 0 && q().V.y > 1;
    pon(30);
    usa(6);
    o.apagon = [q().apa > 0, b().apa > 0];
    pon(-30);
    usa(6);
    o.apagonAtras = q().apa > 0;
    pon(60);
    usa(7);
    sigue(1.5);
    o.iman = b().v - sin;
    pon(300);
    usa(4);
    const v0 = b().v;
    o.paro = rally.recibe(b(), 'explota', q());
    o.escudo = [b().esc, b().tro > 0, Math.abs(b().v - v0) < 0.1];
    b().inm = 0;
    rally.recibe(b(), 'explota', q());
    const h0 = b().h;
    sigue(2.5);
    o.tras = [b().tro, Math.abs(b().d) < 7, b().v > 0, b().crash];
    return o;
  });
  assert.ok(r.turbo > 5, 'turbo: ' + r.turbo);
  assert.equal(r.quedan, 2);
  assert.deepEqual(r.acabo, [0, -1]);
  assert.ok(r.coco !== null && r.coco < 2.5, 'coco: ' + r.coco);
  assert.ok(r.dados >= 1);
  assert.ok(r.aceite !== null, 'aceite');
  assert.equal(r.vejiga, true);
  assert.deepEqual(r.apagon, [true, false]);
  assert.equal(r.apagonAtras, false);
  assert.ok(r.iman > 3, 'imán: ' + r.iman);
  assert.equal(r.paro, true);
  assert.deepEqual(r.escudo, [0, false, true]);
  assert.deepEqual(r.tras, [0, true, true, 0], 'después del trompo sigue derecho y en la pista');
  await cerrar(p);
});

test('una carrera de Carnaval entera: sin daños, sin récord, los rivales usan lo suyo y no crece la memoria', async () => {
  const p = await nuevo({ stage: 2, modo: 'hab', dano: 'real' });
  const r = await p.evaluate(() => {
    const o = { usos: 0, golpes: 0 };
    let mem = 0;
    for (let v = 0; v < 4; v++) {
      rally.semilla = 20 + v;
      rally.start('hab');
      rally.D.auto = 0.93;
      let i = 0;
      const antes = rally.riv.map(() => -1);
      for (; i < 60 * 240 && rally.EST.state !== 'done'; i++) {
        rally.tick(1 / 60);
        if (i % 30 === 0) rally.usar();
        if (i % 240 === 0) rally.render();
        rally.riv.forEach((q, k) => {
          if (antes[k] >= 0 && q.hab < 0) o.usos++;
          antes[k] = q.hab;
          if (q.tro === q.troT && q.tro > 0) o.golpes++;
        });
      }
      o.t = rally.EST.t;
      o.fin = rally.EST.state;
      o.dano = [rally.b.dn.tot, rally.b.muerto || null];
      if (v === 0) mem = rally.R.info.memory.geometries;
    }
    o.crece = rally.R.info.memory.geometries - mem;
    o.rec = rally.sv.t[rally.STAGES[2].id] || null;
    o.hi = [rally.sv.hi.carn, rally.sv.hi.dad >= 0];
    return o;
  });
  assert.equal(r.fin, 'done');
  assert.deepEqual(r.dano, [0, null]);
  assert.equal(r.rec, null);
  assert.ok(r.usos > 12, 'usos de los rivales: ' + r.usos);
  assert.ok(Math.abs(r.crece) < 60, 'geometrías de más: ' + r.crece);
  assert.deepEqual(r.hi, [4, true]);
  // y una carrera normal después no trae nada de eso
  const n = await p.evaluate(() => {
    rally.start('race');
    for (let i = 0; i < 20; i++) rally.tick(1 / 60);
    return [rally.EST.hab, rally.HB.cajas.length, document.getElementById('hab').hidden];
  });
  assert.deepEqual(n, [false, 0, true]);
  await cerrar(p);
});

test('Carnaval con un amigo: lo que uso le llega, decide él, y los dos lo ven', async () => {
  const S = new Servidor({ atraso: 70 }),
    base = { v: 8, fab: 2, modo: 'amigo', cal: 4 },
    A = await persona(B, S, {
      archivo: F,
      guardado: { ...base, stage: 15, nom: 'ANA', reg: { hab: 'si', sal: 'pareja' } },
    });
  await toca(A, 'md-amigo');
  await toca(A, 'go');
  const e = await A.evaluate(() => document.getElementById('salk').value);
  const C = await persona(B, S, { archivo: F, enlace: e.slice(e.indexOf('#')), guardado: { ...base, nom: 'BETO' } });
  for (const p of [A, C])
    await espera(p, () => {
      const D = rally.DU;
      return (
        D.otro && D.px === D.c && D.otro.px === D.c && D.sala.sincronizado && !document.getElementById('sali').disabled
      );
    });
  assert.match(await C.evaluate(() => document.getElementById('sare').textContent), /Modo Carnaval/);
  for (const p of [A, C]) await toca(p, 'sali');
  for (const p of [A, C]) await espera(p, () => rally.info()[0] === 'run');
  assert.deepEqual(await C.evaluate(() => [rally.EST.hab, rally.HB.cajas.length > 9, rally.EST.lar]), [
    true,
    true,
    null,
  ]);
  assert.deepEqual(
    await A.evaluate(() => rally.HB.cajas.map((q) => q.s)),
    await C.evaluate(() => rally.HB.cajas.map((q) => q.s)),
    'las mismas piñatas',
  );
  // BETO delante, ANA detrás con un coco
  const pon = (p, s) =>
    p.evaluate((s) => {
      rally.HB.cajas = [];
      rally.HB.tiras = [];
      rally.setS(s, 16);
      rally.D.auto = 0.8;
    }, s);
  await pon(C, 640);
  await pon(A, 612);
  await A.waitForTimeout(500);
  await C.evaluate(() => {
    window.dieron = 0;
    setInterval(() => rally.b.tro > 0 && (dieron = 1), 10);
  });
  await A.evaluate(() => {
    window.vi = 0;
    setInterval(() => rally.riv[0].tro > 0 && (vi = 1), 10);
    Object.assign(rally.b, { hab: 2, cargas: 1, rul: 0 });
    rally.usar();
  });
  await espera(C, () => window.dieron === 1, 9000);
  await espera(A, () => window.vi === 1 && rally.HB.dados > 0, 5000);
  // escudo de BETO: ANA lo ve, y un apagón no le hace nada
  await C.evaluate(() => {
    Object.assign(rally.b, { hab: 4, cargas: 1, rul: 0, tro: 0 });
    rally.usar();
  });
  await espera(A, () => rally.riv[0].esc > 0, 5000);
  for (const p of [A, C]) assert.deepEqual(p.errores, []);
});

test('en el celular: el botón redondo responde al dedo, y con gas automático el arranque se juega tocando', async () => {
  const c = await B.newContext({ viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true }),
    p = await c.newPage(),
    er = [];
  p.on('pageerror', (e) => er.push(e.message));
  await p.addInitScript(
    (x) => localStorage.setItem('rally-constanza-2', x),
    JSON.stringify({ v: 8, fab: 2, stage: 2, cal: 4, modo: 'hab', gasa: true }),
  );
  await p.goto('file://' + resolve(F));
  await p.waitForFunction(LISTO, null, { timeout: 90000 });
  await p.evaluate('rally.D.hold=true');
  await p.waitForFunction(() => !document.getElementById('carga'), null, { timeout: 9000 });
  const aguja = () =>
    p.evaluate(() => {
      for (let i = 0; i < 30; i++) rally.tick(1 / 60);
      return rally.EST.lar.x;
    });
  await p.evaluate(() => {
    rally.start('hab');
    for (let i = 0; i < 40; i++) rally.tick(1 / 60);
  });
  assert.equal(await aguja(), 0, 'sin tocar no sube, aunque el gas vaya solo');
  const s = await c.newCDPSession(p),
    dedo = (type, l) => s.send('Input.dispatchTouchEvent', { type, touchPoints: l });
  await dedo('touchStart', [{ x: 330, y: 190 }]);
  assert.ok((await aguja()) > 0.15, 'con el dedo puesto sube');
  await dedo('touchEnd', []);
  const r = await p.evaluate(() => {
    while (rally.EST.state !== 'run') rally.tick(1 / 60);
    for (let i = 0; i < 60; i++) rally.tick(1 / 60);
    rally.HB.cajas = [];
    Object.assign(rally.b, { hab: 4, cargas: 1, rul: 0, esc: 0 });
    rally.tick(1 / 60);
    const q = document.getElementById('hab').getBoundingClientRect(),
      x = q.x + q.width / 2,
      y = q.y + q.height / 2,
      pisa = [...document.querySelectorAll('#touch button')].filter((b) => {
        const z = b.getBoundingClientRect();
        return z.width && z.left < q.right - 6 && z.right > q.left + 6 && z.top < q.bottom - 6 && z.bottom > q.top + 6;
      });
    return [x, y, !!document.elementFromPoint(x, y).closest('#hab'), pisa.map((b) => b.className || b.id)];
  });
  assert.deepEqual(r.slice(2), [true, []]);
  await dedo('touchStart', [{ x: r[0], y: r[1] }]);
  await dedo('touchEnd', []);
  assert.deepEqual(await p.evaluate(() => [rally.b.hab, rally.b.esc > 0]), [-1, true]);
  assert.deepEqual(er, []);
});
