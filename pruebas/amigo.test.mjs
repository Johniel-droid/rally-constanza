// carrera contra un amigo: dos navegadores separados y un servidor de mensajes simulado, a tiempo real
import test, { afterEach, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { navegador } from './comun.mjs';
import { Servidor, conduce, desvio, dice, espera, persona, toca } from './dos.mjs';

let B;
before(async () => (B = await navegador()));
after(() => B.close());
afterEach(() => Promise.all(B.contexts().map((c) => c.close())));
const BASE = { v: 4, fab: 2, modo: 'amigo' };
const juntos = async (red, { veh = 0, tr = 4, a = {}, b = {}, directo = false } = {}) => {
  const S = new Servidor(red),
    A = await persona(B, S, { directo, guardado: { ...BASE, veh, stage: tr, nom: 'ANA', ...a } });
  await toca(A, 'jugar');
  assert.equal(await dice(A, 'go'), 'Crear enlace');
  await toca(A, 'go');
  const enlace = await A.evaluate(() => document.getElementById('salk').value);
  assert.match(enlace, /^https:\/\/johniel-droid\.github\.io\/rally-constanza\/#sala=\w{16}$/);
  const C = await persona(B, S, {
    directo,
    enlace: enlace.slice(enlace.indexOf('#')),
    guardado: { ...BASE, nom: 'BETO', ...b },
  });
  await listosPara(A, C);
  return { S, A, C, enlace };
};
const listosPara = async (...l) => {
  for (const p of l)
    await espera(p, () => {
      const D = rally.DU;
      return (
        D.otro && D.px === D.c && D.otro.px === D.c && D.sala.sincronizado && !document.getElementById('sali').disabled
      );
    });
};
const arranca = async (A, C, boton = 'sali') => {
  const n = await A.evaluate(() => rally.DU.n);
  await toca(A, boton);
  await toca(C, boton);
  for (const p of [A, C]) await espera(p, (n) => rally.DU.n === n + 1 && rally.info()[0] === 'run', 30000, n);
};
/* pone mi vehículo a tantos metros de la meta, rodando */
const cerca = (p, m, v = 20) =>
  p.evaluate(
    ([m, v]) => {
      const b = rally.b,
        q = rally.nuevo(rally.fin - m, 0, b.moto ? { moto: 1, mm: b.mm } : {});
      b.P.copy(q.P);
      b.Q.copy(q.Q);
      b.i = q.i;
      b.s = q.s;
      b.d = 0;
      b.h = b.hd = q.h;
      b.V.set(Math.sin(q.h) * v, 0, Math.cos(q.h) * v);
      b.vv = v;
      b.vyG = b.vyS = b.vyA = 0;
      rally.D.auto = 0.9;
    },
    [m, v],
  );
const cierra = async (...l) => {
  for (const p of l) {
    assert.deepEqual(p.errores, []);
    await p.context().close();
  }
};
const cuadroFinal = (p) =>
  p.evaluate(() => ({
    t: document.getElementById('et').textContent,
    p: document.getElementById('ep').textContent,
    f: [...document.querySelectorAll('#eb tr')].map((r) => [...r.children].map((c) => c.textContent)),
    b: document.getElementById('again').textContent,
  }));

for (const [n, red, o] of [
  ['carro', { atraso: 60 }, {}],
  ['moto, red mala (180 ms, 5 % perdido)', { atraso: 150, varia: 60, pierde: 0.05 }, { veh: 1, tr: 1 }],
])
  test('salida pareja, el otro se ve en su sitio y gana quien llega primero: ' + n, async () => {
    const { S, A, C } = await juntos(red, o);
    assert.equal(await C.evaluate(() => rally.b.moto || 0), o.veh || 0, 'el invitado corre en lo mismo');
    await arranca(A, C);
    await A.evaluate(() => (rally.D.auto = 0.93));
    await C.evaluate(() => (rally.D.auto = 0.88));
    await A.waitForTimeout(22000);
    const [x, y] = await Promise.all([A, C].map((p) => p.evaluate(() => diario)));
    const a = desvio(x, y),
      c = desvio(y, x);
    console.log('  ', n, 'A→C', JSON.stringify(a), 'C→A', JSON.stringify(c));
    assert.ok(a.medio < 0.6 && c.medio < 0.6 && a.p95 < 2.5 && c.p95 < 2.5, 'se ve lejos de donde está');
    assert.ok(!S.vistos.some((b) => /BETO|ANA|"k"/.test(b.toString('latin1'))), 'los mensajes van cifrados');
    await cerca(A, 90);
    await cerca(C, 230);
    for (const p of [A, C])
      await espera(
        p,
        () => rally.DU.fin && rally.DU.otro.fin && document.getElementById('end').hidden === false,
        60000,
      );
    await A.waitForTimeout(1500);
    const [r, q] = [await cuadroFinal(A), await cuadroFinal(C)];
    assert.equal(r.t, '¡Ganaste!');
    assert.equal(q.t, 'Perdiste');
    assert.equal(r.f[0][1], q.f[1][1], 'los dos ven los mismos tiempos');
    assert.equal(r.f[1][1], q.f[0][1]);
    assert.deepEqual([r.f[3][1], q.f[3][1]], ['1 a 0', '0 a 1']);
    // revancha
    await toca(C, 'again');
    await espera(A, () => /quiere la revancha/.test(document.getElementById('ep').textContent));
    await toca(A, 'again');
    for (const p of [A, C]) await espera(p, () => rally.DU.n === 2 && rally.info()[0] === 'run');
    assert.equal(await dice(A, 'place'), await dice(A, 'place'));
    await cierra(A, C);
  });

test('conexión directa cuando la red la permite', async () => {
  const { A, C } = await juntos({}, { directo: true });
  const ok = await espera(A, () => rally.DU.sala.dir.vivo, 20000).then(
    () => true,
    () => false,
  );
  console.log('   directa:', ok, await A.evaluate(() => rally.DU.sala.espera), 'ms');
  assert.ok(ok);
  await arranca(A, C);
  // si se cae a mitad, sigue por los servidores
  await A.evaluate(() => rally.DU.sala.dir.suelta());
  await A.waitForTimeout(4000);
  assert.ok((await C.evaluate(() => rally.riv[0].edad)) < 0.6);
  await cierra(A, C);
});

test('cambiar de pista y de vehículo le llega al invitado y anula los listos', async () => {
  const { A, C } = await juntos({});
  await toca(C, 'sali');
  await espera(A, () => rally.DU.otro.lis === 1);
  await toca(A, 'sacb');
  await A.evaluate(() => document.querySelectorAll('.st')[2].click());
  await A.waitForTimeout(300);
  await toca(A, 've-m');
  await A.waitForTimeout(2500);
  assert.equal(await dice(A, 'go'), 'Usar esta pista');
  await toca(A, 'go');
  await espera(C, () => document.body.dataset.veh === 'moto' && rally.DU.c > 1, 30000);
  await listosPara(A, C);
  assert.equal(await C.evaluate(() => rally.sv.stage), 2);
  assert.equal(await C.evaluate(() => rally.DU.lis), 0);
  await arranca(A, C);
  assert.equal(await C.evaluate(() => rally.riv[0].moto), 1);
  await cierra(A, C);
});

test('recargar la página, salir, volver y una tercera persona', async () => {
  const { S, A, C, enlace } = await juntos({});
  const X = await persona(B, S, { enlace: enlace.slice(enlace.indexOf('#')), guardado: BASE });
  await espera(X, () => /ya tiene dos personas/.test(document.getElementById('saq').textContent), 15000);
  await cierra(X);
  await A.reload();
  await A.waitForFunction("window.rally&&!document.getElementById('go').disabled", null, { timeout: 60000 });
  await conduce(A);
  await listosPara(A, C);
  assert.equal(await A.evaluate(() => rally.DU.sala.anfitrion), true, 'quien creó la sala la conserva');
  await C.reload();
  await C.waitForFunction("window.rally&&!document.getElementById('go').disabled", null, { timeout: 60000 });
  await conduce(C);
  await listosPara(A, C);
  // el invitado sale: el enlace sigue sirviendo
  await C.evaluate(() => document.querySelector('#sala [data-home]').click());
  await espera(A, () => !rally.DU.otro);
  assert.equal(await A.evaluate(() => document.getElementById('saen').hidden), false);
  assert.equal(await C.evaluate(() => location.hash), '');
  const D = await persona(B, S, { enlace: enlace.slice(enlace.indexOf('#')), guardado: BASE });
  await listosPara(A, D);
  await cierra(A, C, D);
});

test('menú sin pausa, abandono y desconexión en plena carrera', async () => {
  const { S, A, C } = await juntos({}, { tr: 1 });
  await arranca(A, C);
  await A.waitForTimeout(1000);
  await toca(A, 'pause');
  const t = await A.evaluate(() => rally.info()[1]);
  await A.waitForTimeout(1500);
  assert.ok((await A.evaluate(() => rally.info()[1])) > t + 1, 'la carrera sigue con el menú abierto');
  assert.equal(await dice(A, 'again'), 'Seguir');
  await toca(A, 'again');
  assert.equal(await A.evaluate(() => document.getElementById('ui').hidden), true);
  // A se queda fuera; C todavía no termina
  await A.evaluate(() => (rally.b.muerto = { tipo: 'arbol', kmh: 90 }));
  await espera(A, () => !document.getElementById('end').hidden, 20000);
  assert.match((await cuadroFinal(A)).p, /sigue en pista/);
  assert.equal(await C.evaluate(() => !!rally.riv[0].muerto), true, 'el otro lo ve roto');
  await cerca(C, 80);
  await espera(C, () => !document.getElementById('end').hidden, 40000);
  await espera(A, () => document.getElementById('et').textContent === 'Perdiste');
  assert.equal((await cuadroFinal(C)).t, '¡Ganaste!');
  // se corta la red del todo
  S.cortado = true;
  await espera(A, () => /ya no está/.test(document.getElementById('ep').textContent), 15000);
  assert.equal(await A.evaluate(() => document.getElementById('again').disabled), true);
  S.cortado = false;
  await espera(A, () => !document.getElementById('again').disabled, 15000);
  await cierra(A, C);
});

test('los dos carros chocan entre sí y nadie sale disparado', async () => {
  const { A, C } = await juntos({ atraso: 50 }, { tr: 1 });
  await arranca(A, C);
  // C delante, parado en medio; A le pega por detrás a 50 km/h
  await cerca(C, 700, 0);
  await C.evaluate(() => (rally.D.auto = 0));
  await A.waitForTimeout(700);
  await cerca(A, 712, 14);
  await A.evaluate(() => (rally.D.auto = 0));
  const m = await A.evaluate(
    () =>
      new Promise((ya) => {
        let v = 0,
          d = 99,
          g = 0;
        const t = setInterval(() => {
          v = Math.max(v, rally.b.vel);
          d = Math.min(d, rally.b.P.distanceTo(rally.riv[0].P));
          g = Math.max(g, rally.b.dn.tot);
        }, 10);
        setTimeout(() => {
          clearInterval(t);
          ya({ v, d, g, fin: rally.b.vel, s: rally.b.s });
        }, 5000);
      }),
  );
  console.log('   choque', JSON.stringify(m));
  assert.ok(m.d > 2.6 && m.d < 5, 'ni se atraviesan ni se quedan lejos: ' + m.d);
  assert.ok(m.g > 0 && m.v < 17);
  await cierra(A, C);
});

test('con el mismo color, al otro se le ve uno bien distinto', async () => {
  const { A, C } = await juntos({}, { a: { c1: 0x1d4f9c }, b: { c1: 0x1d4f9c } });
  const [a, b] = await A.evaluate(() => [rally.ropa().c1, rally.sv.c1]);
  const d = [16, 8, 0].reduce((s, k) => s + Math.abs(((a >> k) & 255) - ((b >> k) & 255)), 0);
  assert.ok(d > 200, 'diferencia ' + d);
  await cierra(A, C);
});

test('mensajes con basura no rompen nada', async () => {
  const { A, C } = await juntos({});
  await C.evaluate(() => {
    const s = rally.DU.sala;
    for (const m of [
      { k: 'e' },
      {
        k: 'e',
        as: { c1: 'x', mod: 99, nom: '<b>hola</b>', cas: 1e9 },
        n: -4,
        lis: 'a',
        fin: 7,
        gs: [{}, null, { i: 1, p: [NaN], q: [1] }],
      },
      { k: 'p', t: 'x' },
      { k: 'q', t: null, u: {} },
      { k: 'o', sdp: 5 },
      { k: 'nada' },
      [],
      5,
    ])
      s.texto(m);
    for (const n of [0, 3, 103, 500]) s.foto(new Uint8Array(n).fill(255));
  });
  await A.waitForTimeout(1500);
  await listosPara(A, C);
  await arranca(A, C);
  await cierra(A, C);
});

test('la bocina de uno la oye el otro, una vez por toque', async () => {
  const { A, C } = await juntos({});
  await arranca(A, C);
  await espera(C, () => rally.riv[0] && rally.riv[0].viejo === false);
  await C.evaluate(() => {
    window.oidas = 0;
    let v = 0;
    Object.defineProperty(rally.riv[0], 'toca', {
      get: () => v,
      set: (x) => {
        if (x && !v) window.oidas++;
        v = x;
      },
    });
  });
  await A.evaluate(() => rally.tocar());
  await espera(C, () => window.oidas === 1);
  await C.waitForTimeout(1500);
  assert.deepEqual(await C.evaluate(() => [window.oidas, rally.riv[0].toca]), [1, 0]);
  await cierra(A, C);
});
