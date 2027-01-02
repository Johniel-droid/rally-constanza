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
const juntos = async (red, { tr = 8, a = {}, b = {}, directo = false } = {}) => {
  const S = new Servidor(red),
    A = await persona(B, S, { directo, guardado: { ...BASE, v: 5, stage: tr, nom: 'ANA', ...a } });
  await toca(A, 'md-amigo');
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
        q = rally.nuevo(rally.fin - m, 0);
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
  ['red mala (180 ms, 5 % perdido)', { atraso: 150, varia: 60, pierde: 0.05 }, { tr: 1 }],
])
  test('salida pareja, el otro se ve en su sitio y gana quien llega primero: ' + n, async () => {
    const { S, A, C } = await juntos(red, o);
    await arranca(A, C);
    await A.evaluate(() => (rally.D.auto = 0.93));
    await C.evaluate(() => (rally.D.auto = 0.88));
    await A.waitForTimeout(22000);
    const [x, y] = await Promise.all([A, C].map((p) => p.evaluate(() => diario)));
    const a = desvio(x, y),
      c = desvio(y, x);
    console.log('  ', n, 'A→C', JSON.stringify(a), 'C→A', JSON.stringify(c));
    assert.ok(a.medio < 0.6 && c.medio < 0.6 && a.p95 < 2.5 && c.p95 < 2.5, 'se ve lejos de donde está');
    assert.ok(!S.vistos.some((b) => /BETO|"k":|"nom":/.test(b.toString('latin1'))), 'los mensajes van cifrados');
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
    assert.deepEqual(
      [r, q].map((x) => x.f.slice(0, 2).map((l) => l[0])),
      [
        ['Tú', 'BETO'],
        ['ANA', 'Tú'],
      ],
    );
    assert.equal(r.f[0][1], q.f[0][1], 'los dos ven los mismos tiempos');
    assert.equal(r.f[1][1], q.f[1][1]);
    assert.deepEqual(
      [r.f[2], q.f[2]],
      [
        ['Ganadas', 'Tú 1 · BETO 0'],
        ['Ganadas', 'ANA 1 · Tú 0'],
      ],
    );
    // revancha
    await toca(C, 'again');
    await espera(A, () => /quiere la revancha/.test(document.getElementById('ep').textContent));
    await toca(A, 'again');
    for (const p of [A, C]) await espera(p, () => rally.DU.n === 2 && rally.info()[0] === 'run');
    assert.equal(await dice(A, 'place'), await dice(A, 'place'));
    await cierra(A, C);
  });

test('voz entre amigos: se enciende con un toque, se oye del otro lado y al apagarla se suelta el micrófono', async () => {
  const { A, C } = await juntos({}, { directo: true });
  for (const p of [A, C]) {
    await p.mouse.click(5, 5); // el sonido solo se enciende con un toque de verdad
    await espera(p, () => rally.DU.sala.directa, 30000);
  }
  // nadie enciende el micrófono por su cuenta
  assert.deepEqual(
    await A.evaluate(() => [rally.CH.on, document.getElementById('samic').getAttribute('aria-pressed')]),
    [false, 'false'],
  );
  await C.waitForTimeout(1200);
  assert.deepEqual(await C.evaluate(() => rally.hablando()), []);
  await toca(A, 'samic');
  await espera(A, () => rally.CH.on, 8000);
  // al otro lado: sale que tiene micrófono, y se oye (el micrófono de mentira da un pitido por segundo)
  await espera(C, () => /Micrófono/.test(document.getElementById('saga').textContent), 8000);
  await espera(C, () => rally.hablando().includes('ANA'), 15000);
  assert.equal(await A.evaluate(() => rally.hablando().length), 0, 'BETO no ha encendido el suyo');
  // dejar de oír a alguien
  await C.evaluate(() => [...document.querySelectorAll('#saga .voz')][0].click());
  await C.waitForTimeout(400);
  assert.deepEqual(await C.evaluate(() => [rally.hablando().length, rally.CH.mudos.size]), [0, 1]);
  await C.evaluate(() => [...document.querySelectorAll('#saga .voz')][0].click());
  // en carrera el botón sigue a mano y la voz no se corta
  await arranca(A, C);
  assert.ok(await A.evaluate(() => !document.getElementById('charla').hidden));
  await espera(C, () => rally.hablando().includes('ANA'), 15000);
  await toca(A, 'mic');
  await espera(A, () => !rally.CH.on, 3000);
  await C.waitForTimeout(2500);
  const calla = [];
  for (let i = 0; i < 12; i++) {
    calla.push(await C.evaluate(() => rally.hablando().length));
    await C.waitForTimeout(120);
  }
  assert.ok(!calla.some(Boolean), 'apagado no se oye nada');
  // salir de la sala con el micrófono encendido también lo apaga
  await toca(A, 'mic');
  await espera(A, () => rally.CH.on, 5000);
  await A.evaluate(() => rally.DU.sala && (rally.DU.sala.cierra(), (rally.DU.sala = null)));
  await espera(A, () => !rally.CH.on, 3000);
  for (const p of [A, C]) assert.deepEqual(p.errores, []);
});

test('conexión directa cuando la red la permite', async () => {
  const { A, C } = await juntos({}, { directo: true });
  const ok = await espera(A, () => rally.DU.sala.directa, 20000).then(
    () => true,
    () => false,
  );
  console.log('   directa:', ok);
  assert.ok(ok);
  await arranca(A, C);
  // si se cae a mitad, sigue por los servidores
  await A.evaluate(() => rally.DU.sala.lista[0].dir.suelta());
  await A.waitForTimeout(4000);
  assert.ok((await C.evaluate(() => rally.riv[0].edad)) < 0.6);
  await cierra(A, C);
});

test('cambiar de pista le llega al invitado y anula los listos', async () => {
  const { A, C } = await juntos({});
  await toca(C, 'sali');
  await espera(A, () => rally.DU.otro.lis === 1);
  await toca(A, 'sacb');
  await A.evaluate(() => document.querySelectorAll('.st')[2].click());
  await A.waitForTimeout(2500);
  assert.equal(await dice(A, 'go'), 'Usar esta pista');
  await toca(A, 'go');
  await espera(C, () => rally.sv.stage === 2 && rally.DU.c > 1, 30000);
  await listosPara(A, C);
  assert.equal(await C.evaluate(() => rally.sv.stage), 2);
  assert.equal(await C.evaluate(() => rally.DU.lis), 0);
  await arranca(A, C);
  await cierra(A, C);
});

test('recargar la página, salir y volver', async () => {
  const { S, A, C, enlace } = await juntos({});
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

test('el piloto que armó cada uno lo ve el otro', async () => {
  const pi = { ca: 3, cd: 4, td: 2, k1: 0x1f8a7d, gu: 0xc92f5e };
  const { A, C } = await juntos({}, { b: { pi } });
  assert.deepEqual(await A.evaluate(() => rally.ropa().pi), pi);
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
        cfg: { tr: 99, dia: 'x', reg: { caja: [] } },
        sig: -4,
        pas: {},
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

/* ── las reglas de la sala ── */
const pone = async (A, C, o) => {
  await toca(A, 'sarb');
  await A.evaluate((o) => {
    for (const k in o) document.querySelector(`#regg [data-k=${k}][data-v="${o[k]}"]`).click();
    document.querySelector('#reglas [data-home]').click();
  }, o);
  await espera(C, (o) => rally.EST.norma && Object.keys(o).every((k) => rally.EST.norma[k] === o[k]), 15000, o);
  await A.waitForTimeout(400);
  await listosPara(A, C);
};
const rige = (p) =>
  p.evaluate(() => {
    const b = rally.b;
    return {
      caja: b.modo,
      boton: document.body.dataset.caja,
      guia: b.guia,
      pot: b.pow,
      der: b.der,
      cam: rally.EST.camM,
      pisos: rally.sectores().map((q) => q[1]),
      dano: rally.EST.reg.dano,
      reg: rally.EST.reg,
    };
  });

test('las reglas de quien crea la sala llegan al otro, quitan los listos y valen para los dos', async () => {
  const { A, C } = await juntos({}, { tr: 1, a: { mod: 2 }, b: { mod: 1, caja: 'auto', cam: 1, guia: 0 } });
  await toca(C, 'sali');
  await espera(A, () => rally.DU.otro.lis === 1);
  await pone(A, C, { caja: 'semi', guia: 'no', carro: 'igual', cam: 'cabina', dano: 'no', clima: 'tormenta' });
  assert.equal(await C.evaluate(() => rally.DU.lis), 0);
  const l = await C.evaluate(() => [...document.querySelectorAll('#sare li')].map((q) => [q.textContent, q.className]));
  assert.deepEqual(l, [
    ['Sin daños', 'nueva'],
    ['Caja secuencial', 'nueva'],
    ['Sin ayuda de dirección', 'nueva'],
    ['Carros igualados', 'nueva'],
    ['Solo cámara de cabina', 'nueva'],
    ['De noche y con lluvia', 'nueva'],
  ]);
  assert.match(await dice(C, 'saq'), /ANA cambió las reglas/);
  assert.equal(await C.evaluate(() => document.getElementById('sarb').hidden), true, 'el invitado no las cambia');
  await arranca(A, C);
  const [x, y] = [await rige(A), await rige(C)];
  assert.deepEqual(x, y, 'los dos corren con lo mismo');
  assert.deepEqual([x.caja, x.boton, x.guia, x.pot, x.der, x.cam], ['semi', 'semi', 0, 1, 1, 2]);
  assert.ok(x.pisos.every((n) => /mojad/.test(n)));
  // la cámara no se puede cambiar y un golpe fuerte no daña
  await C.evaluate(() => document.getElementById('cam').click());
  assert.equal(await C.evaluate(() => rally.EST.camM), 2);
  await C.evaluate(() => rally.golpe(20));
  await C.waitForTimeout(300);
  assert.deepEqual(
    await C.evaluate(() => [rally.b.dn.tot, rally.b.dn.motor, rally.b.muerto || null, rally.EST.zona.join()]),
    [0, 0, null, '0,0,0,0'],
  );
  // al salir de la sala vuelve lo de cada uno
  await C.evaluate(() => {
    document.querySelector('#end [data-home]').click();
  });
  await C.waitForTimeout(300);
  assert.deepEqual(
    await C.evaluate(() => [rally.EST.camM, document.body.dataset.caja, rally.sv.caja, rally.sv.cam, rally.EST.norma]),
    [1, 'auto', 'auto', 1, null],
  );
  await cierra(A, C);
});

test('quien queda fuera repara y sigue, y el otro lo ve volver entero', async () => {
  const { A, C } = await juntos({}, { tr: 1 });
  await pone(A, C, { dano: 'real', repa: 'parado', repn: '1', repf: 'si' });
  assert.ok(
    (await C.evaluate(() => [...document.querySelectorAll('#sare li')].map((q) => q.textContent))).includes(
      'Reparar parado, 1 vez',
    ),
  );
  await arranca(A, C);
  for (const p of [A, C]) await p.evaluate(() => (rally.D.auto = 0.8));
  await espera(A, () => rally.EST.t > 4);
  await C.evaluate(() => rally.golpe(30));
  await espera(C, () => document.getElementById('repb').className.includes('sigue'));
  await espera(A, () => !!rally.riv[0].muerto);
  await toca(C, 'repb');
  await espera(A, () => !rally.riv[0].muerto && rally.riv[0].fant === 1);
  await espera(C, () => !rally.EST.rep && rally.b.dn.tot === 0, 20000);
  await espera(A, () => rally.riv[0].rep === 32 && !rally.EST.rm[0].abo && !rally.EST.rm[0].fat);
  await C.evaluate(() => rally.golpe(6));
  await C.waitForTimeout(400);
  assert.equal(await C.evaluate(() => document.getElementById('repb').hidden), true, 'solo había una');
  const s = await A.evaluate(() => rally.riv[0].s);
  await A.waitForTimeout(3000);
  assert.ok((await A.evaluate(() => rally.riv[0].s)) > s + 5, 'el otro lo ve andar');
  await cierra(A, C);
});

test('ventaja al salir, espera al volver a la pista y carros que se atraviesan', async () => {
  const { A, C } = await juntos({}, { tr: 1 });
  await pone(A, C, { vent: 'v3', vuelta: '3', choque: 'no', dano: 'suave' });
  await arranca(A, C);
  for (const p of [A, C]) await p.evaluate(() => (rally.D.auto = 0.9));
  await A.waitForTimeout(1800);
  const [a, c] = [await A.evaluate(() => rally.b.s), await C.evaluate(() => rally.b.s)];
  await espera(A, () => rally.EST.t > 6);
  const a2 = await A.evaluate(() => rally.b.s);
  assert.ok(Math.abs(a - 41) < 0.5, 'quien da la ventaja sigue parado: ' + a);
  assert.ok(c > a + 4, 'el otro ya salió: ' + c);
  assert.ok(a2 > a + 8, 'después arranca: ' + a2);
  // la diferencia en segundos sale con el nombre y con el signo de cada lado
  await espera(C, () => /^−\d+\.\d s con ANA$/.test(document.getElementById('delta').textContent));
  await espera(A, () => /^\+\d+\.\d s con BETO$/.test(document.getElementById('delta').textContent));
  // volver a la pista cuesta 3 s parado, y pedirlo otra vez no alarga ni reinicia la espera
  const w = await C.evaluate(async () => {
    rally.volver();
    const t = rally.EST.t,
      s = rally.b.s;
    await new Promise((f) => setTimeout(f, 1500));
    const medio = rally.b.s - s;
    rally.volver();
    while (rally.b.s - s < 1 && rally.EST.t < t + 12) await new Promise((f) => setTimeout(f, 50));
    return [medio, rally.EST.t - t];
  });
  assert.ok(Math.abs(w[0]) < 0.3 && w[1] > 3 && w[1] < 5.5, 'espera: ' + w);
  // uno parado en medio y el otro le pasa por dentro
  await cerca(C, 700, 0);
  await C.evaluate(() => (rally.D.auto = 0));
  await A.waitForTimeout(700);
  await cerca(A, 716, 14);
  await A.evaluate(() => (rally.D.auto = 0));
  await espera(A, () => rally.b.s > rally.riv[0].s + 3, 8000);
  assert.deepEqual(await A.evaluate(() => rally.b.dn.tot), 0);
  await cierra(A, C);
});

test('serie a 2: marcador, pista siguiente pedida por el invitado, campeón y serie nueva', async () => {
  const { A, C } = await juntos({}, { tr: 1 });
  await pone(A, C, { serie: '2', sig: 'orden' });
  const corre = async (gana, pierde) => {
    await cerca(gana, 60);
    await cerca(pierde, 160);
    for (const p of [A, C])
      await espera(
        p,
        () =>
          rally.DU.fin &&
          rally.DU.otro.fin &&
          rally.DU.otro.fin.n === rally.DU.n &&
          !document.getElementById('end').hidden,
        60000,
      );
    await A.waitForTimeout(1500);
  };
  await arranca(A, C);
  await corre(C, A);
  let r = await cuadroFinal(C);
  assert.equal(r.t, '¡Ganaste!');
  assert.deepEqual(r.f.at(-1), ['Ganadas, a 2', 'Tú 1 · ANA 0']);
  assert.equal(r.b, 'Siguiente: Pinar Quemado');
  await toca(C, 'again');
  for (const p of [A, C]) await espera(p, () => rally.sv.stage === 2 && !document.getElementById('sala').hidden, 30000);
  await listosPara(A, C);
  await arranca(A, C);
  await corre(C, A);
  r = await cuadroFinal(C);
  assert.equal(r.t, '¡Ganaste la serie!');
  assert.deepEqual(r.f.at(-1), ['Ganadas, a 2', 'Tú 2 · ANA 0']);
  assert.equal((await cuadroFinal(A)).t, 'BETO ganó la serie');
  await toca(A, 'again');
  await espera(C, () => rally.sv.stage === 3 && !document.getElementById('sala').hidden, 30000);
  await listosPara(A, C);
  await arranca(A, C);
  assert.deepEqual(await A.evaluate(() => rally.DU.mar), { k: 0, l: {} }, 'la serie nueva empieza en cero');
  await cierra(A, C);
});

test('reglas con basura se cambian por las de fábrica', async () => {
  const { A, C } = await juntos({});
  const l = await A.evaluate(() => {
    const m = [null, 5, [], { caja: 'x', dano: 7, clima: {}, vent: 'c99', serie: 2 }, { __proto__: { caja: 1 } }];
    return m.map((q) => JSON.stringify(rally.limpiaNormas(q)));
  });
  assert.equal(new Set(l).size, 1);
  await cierra(A, C);
});

test('la sala y las reglas caben sin deslizar en celular y computadora', async () => {
  const { A, C } = await juntos({}, { tr: 1 });
  await pone(A, C, {
    clima: 'tormenta',
    serie: '3',
    sig: 'azar',
    vent: 'v3',
    carro: 'igual',
    cam: 'cabina',
    guia: 'no',
  });
  const mide = (p) =>
    p.evaluate(() => {
      const u = document.getElementById('ui');
      return [u.scrollHeight - u.clientHeight, u.scrollWidth - u.clientWidth];
    });
  for (const [w, h] of [
    [1280, 720],
    [844, 390],
    [667, 375],
    [390, 844],
    [360, 740],
  ]) {
    const n = `${w}×${h}`;
    for (const p of [A, C]) await p.setViewportSize({ width: w, height: h });
    await A.waitForTimeout(150);
    for (const p of [A, C]) assert.deepEqual(await mide(p), [0, 0], n + ' sala');
    await toca(A, 'sarb');
    for (const k of [0, 1, 2, 3]) {
      await A.evaluate((k) => document.querySelectorAll('#regt button')[k].click(), k);
      assert.deepEqual(await mide(A), [0, 0], `${n} reglas, pestaña ${k}`);
      await A.screenshot({ path: `/tmp/R_${w}_${k}.png` });
    }
    await A.evaluate(() => document.querySelector('#reglas [data-home]').click());
    await A.screenshot({ path: `/tmp/R_${w}_s.png` });
  }
  await cierra(A, C);
});
