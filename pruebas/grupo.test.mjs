// salas de hasta cuatro: entrar, salir, relevo de quien manda, clasificación, puntos, frases y ver a los demás
import test, { afterEach, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { navegador } from './comun.mjs';
import { Servidor, desvio, dice, espera, persona, toca, conduce } from './dos.mjs';

let B;
before(async () => (B = await navegador()));
after(() => B.close());
afterEach(() => Promise.all(B.contexts().map((c) => c.close())));
const BASE = { v: 7, fab: 2, modo: 'amigo', stage: 1, cal: 4 };
const NOM = ['ANA', 'BETO', 'CARLA', 'DANI', 'ELSA'];
const COL = [0xc4202c, 0xc4202c, 0x1d5fb8, 0x2f8f3a, 0xf2b61c];
const entra = (S, enlace, i, directo = false) =>
  persona(B, S, { enlace, directo, guardado: { ...BASE, nom: NOM[i], c1: COL[i], mod: i, caja: 'auto' } });
const listosPara = async (l) => {
  for (const p of l)
    await espera(
      p,
      (n) => {
        const D = rally.DU;
        return (
          D.otros.length === n - 1 &&
          D.px === D.c &&
          D.otros.every((q) => q.px === D.c && D.sala.con(q.p)) &&
          D.sala.sincronizado &&
          !document.getElementById('sali').disabled
        );
      },
      60000,
      l.length,
    );
};
const sala = async (n, red = { atraso: 40 }, directo = false) => {
  const S = new Servidor(red),
    A = await entra(S, '', 0, directo);
  await toca(A, 'md-amigo');
  await toca(A, 'go');
  const e = await A.evaluate(() => document.getElementById('salk').value),
    enlace = e.slice(e.indexOf('#')),
    l = [A];
  for (let i = 1; i < n; i++) l.push(await entra(S, enlace, i, directo));
  await listosPara(l);
  return { S, l, enlace };
};
const arranca = async (l) => {
  const n = await l[0].evaluate(() => rally.DU.n);
  for (const p of l) await toca(p, 'sali');
  for (const p of l) await espera(p, (n) => rally.DU.n === n + 1 && rally.info()[0] === 'run', 40000, n);
};
const cerca = (p, m, v = 18) =>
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
      rally.D.auto = 0.8;
    },
    [m, v],
  );
const final = (p) =>
  p.evaluate(() => ({
    t: document.getElementById('et').textContent,
    p: document.getElementById('ep').textContent,
    f: [...document.querySelectorAll('#eb tr')].map((r) => [...r.children].map((c) => c.textContent)),
    b: document.getElementById('again').textContent,
  }));
const cierra = async (l) => {
  for (const p of l) {
    assert.deepEqual(p.errores, []);
    await p.context().close();
  }
};
const regla = (A, o) =>
  A.evaluate((o) => {
    document.getElementById('sarb').click();
    for (const k in o) document.querySelector(`#regg [data-k=${k}][data-v="${o[k]}"]`).click();
    document.querySelector('#reglas [data-home]').click();
  }, o);

const TAM = [
  [1280, 720],
  [844, 390],
  [667, 375],
  [390, 844],
  [360, 740],
];
/* la hoja abierta cabe entera, sin deslizar, en computadora y celular */
const cabe = async (p, que) => {
  for (const [w, h] of TAM) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(150);
    const r = await p.evaluate(() => {
      const u = document.getElementById('ui');
      return [u.scrollHeight - u.clientHeight, u.scrollWidth - u.clientWidth];
    });
    assert.ok(r[0] <= 1 && r[1] <= 1, `${que} en ${w}×${h}: sobra ${r}`);
  }
  await p.setViewportSize({ width: 900, height: 620 });
};
test('cuatro: entran por el mismo enlace, el quinto no cabe, y todos se ven donde están', async () => {
  const { S, l, enlace } = await sala(4);
  const X = await entra(S, enlace, 4);
  await espera(X, () => /ya tiene 4 personas/.test(document.getElementById('saq').textContent), 15000);
  assert.equal(await X.evaluate(() => document.getElementById('sali').hidden), true);
  await cierra([X]);
  assert.deepEqual(
    await l[1].evaluate(() => [...document.querySelectorAll('#saga li b')].map((q) => q.firstChild.textContent)),
    ['BETO', 'ANA', 'CARLA', 'DANI'],
  );
  assert.match(await dice(l[1], 'saga'), /ANAManda/);
  await cabe(l[0], 'sala de quien manda');
  await cabe(l[1], 'sala de un invitado');
  await regla(l[0], { choque: 'no', dano: 'no' });
  await listosPara(l);
  await arranca(l);
  // cada uno en su puesto de salida, sin encimarse, y con cuatro colores distintos
  const x = await Promise.all(
    l.map((p) =>
      p.evaluate(() => [rally.riv.length, rally.ropas().map((q) => q.c1), rally.sv.c1, rally.DU.sal.q.join()]),
    ),
  );
  assert.equal(new Set(x.map((q) => q[3])).size, 1, 'todos con el mismo orden de salida');
  for (const q of x) {
    assert.equal(q[0], 3);
    assert.equal(new Set([...q[1], q[2]]).size, 4, 'colores repetidos');
  }
  for (const [i, p] of l.entries()) await p.evaluate((v) => (rally.D.auto = v), 0.7 + i * 0.06);
  await l[0].waitForTimeout(9000);
  const real = await Promise.all(l.map((p) => p.evaluate(() => [rally.DU.sala.yo, rally.b.s, rally.DU.sala.ahora()])));
  const ve = await Promise.all(l.map((p) => p.evaluate(() => rally.riv.map((q) => [q.de, q.s, q.edad]))));
  for (const v of ve)
    for (const [y, s, edad] of v) {
      const r = real.find((q) => q[0] === y);
      assert.ok(Math.abs(r[1] - s) < 12 && edad < 0.6, `se ve a ${Math.abs(r[1] - s).toFixed(1)} m, edad ${edad}`);
    }
  await cierra(l);
});

test('clasificación de cuatro, serie por puntos, ver a los que siguen y puesto de salida que rota', async () => {
  const { l } = await sala(4);
  await regla(l[0], { serie: 'p3', choque: 'no', dano: 'real', repa: 'no' });
  await listosPara(l);
  assert.ok((await dice(l[2], 'sare')).includes('Serie de 3 carreras por puntos'));
  await arranca(l);
  const q1 = await l[0].evaluate(() => rally.DU.sal.q);
  await l[0].waitForTimeout(500);
  await cerca(l[1], 40);
  await cerca(l[0], 90);
  await cerca(l[2], 420, 10);
  await l[3].evaluate(() => rally.golpe(30)); // queda fuera
  const fin = (p) => espera(p, () => !document.getElementById('end').hidden, 60000);
  await fin(l[1]);
  // mientras CARLA sigue en pista, BETO la mira
  assert.equal((await final(l[1])).t, '¡Ganaste!');
  assert.equal(await l[1].evaluate(() => document.getElementById('verc').hidden), false);
  await toca(l[1], 'verc');
  await l[1].waitForTimeout(700);
  const m = await l[1].evaluate(() => {
    const q = rally.riv.find((x) => x.de === rally.EST.mira);
    return [document.getElementById('min').textContent, rally.EST.panel, q ? rally.cam.position.distanceTo(q.P) : 999];
  });
  assert.equal(m[1], '');
  assert.ok(m[2] < 14, 'la cámara la sigue: ' + m[2]);
  for (const p of l) await fin(p); // al llegar la última, BETO vuelve solo al cuadro
  await l[0].waitForTimeout(2500);
  const f = await Promise.all(l.map(final));
  assert.deepEqual(
    f.map((q) => q.t),
    ['Segundo de 4', '¡Ganaste!', 'Tercero de 4', 'Cuarto de 4'],
  );
  assert.deepEqual(
    f[3].f.slice(0, 4).map((q) => q[0]),
    ['1.º  BETO', '2.º  ANA', '3.º  CARLA', '4.º  Tú'],
  );
  assert.match(f[3].f[3][1], /Fuera/);
  assert.equal(f[1].f[4][0], 'Puntos (1 de 3)');
  assert.equal(f[1].f[4][1], 'Tú 10 · ANA 7 · CARLA 5 · DANI 1');
  await cabe(l[0], 'resultados');
  await toca(l[2], 'asala');
  await cabe(l[2], 'sala con marcador');
  // la segunda: otro orden de salida, y los puntos se suman
  for (const p of l) await toca(p, p === l[2] ? 'sali' : 'again');
  for (const p of l) await espera(p, () => rally.DU.n === 2 && rally.info()[0] === 'run', 40000);
  const q2 = await l[0].evaluate(() => rally.DU.sal.q);
  assert.deepEqual(q2, [...q1.slice(1), q1[0]]);
  for (const [i, m] of [40, 80, 120, 160].entries()) await cerca(l[i], m);
  for (const p of l) await fin(p);
  await l[0].waitForTimeout(2500);
  const m2 = (await final(l[0])).f[4][1].split(' · ');
  assert.deepEqual([m2.slice(0, 2).sort(), ...m2.slice(2)], [['BETO 17', 'Tú 17'], 'CARLA 10', 'DANI 4']);
  await cierra(l);
});

test('si se va quien manda, sigue otro con la misma sala, el marcador y el mismo enlace', async () => {
  const { S, l, enlace } = await sala(3);
  await arranca(l);
  for (const [i, m] of [40, 80, 120].entries()) await cerca(l[i], m);
  for (const p of l) await espera(p, () => !document.getElementById('end').hidden && rally.DU.marN === 1, 60000);
  await l[0].evaluate(() => document.querySelector('#end [data-home]').click());
  const r = l.slice(1);
  for (const p of r) await espera(p, () => rally.DU.otros.length === 1);
  await espera(r[0], () => rally.DU.sala.anfitrion);
  await espera(r[1], () => !rally.DU.sala.anfitrion && rally.DU.sala.jefe === rally.DU.otro.yo);
  assert.equal(await r[1].evaluate(() => rally.DU.mar.k), 1, 'el marcador sigue');
  // quien manda ahora cambia la pista y entra alguien nuevo por el enlace de siempre
  await r[0].evaluate(() => {
    document.getElementById('asala').click();
  });
  await toca(r[0], 'sacb');
  await r[0].evaluate(() => document.querySelectorAll('.st')[2].click());
  await r[0].waitForTimeout(2500);
  await toca(r[0], 'go');
  const N = await entra(S, enlace, 3),
    t = [...r, N];
  await r[1].evaluate(() => rally.EST.panel === 'end' && document.getElementById('asala').click());
  await listosPara(t);
  assert.deepEqual(await Promise.all(t.map((p) => p.evaluate(() => rally.sv.stage))), [2, 2, 2]);
  await arranca(t);
  assert.equal(await N.evaluate(() => rally.DU.n), 2, 'sigue la cuenta de carreras');
  // recarga quien manda: conserva el puesto
  await r[0].reload();
  await r[0].waitForFunction("window.rally&&!document.getElementById('go').disabled", null, { timeout: 60000 });
  await conduce(r[0]);
  await espera(r[0], () => rally.DU.otros.length === 2 && rally.DU.sala.anfitrion && rally.DU.n === 2, 30000);
  await cierra(t);
});

test('sin red quien manda, otro toma el relevo; al volver no quedan dos mandando', async () => {
  const { l } = await sala(3);
  await l[0].evaluate(() => {
    // se queda sordo y mudo
    const s = rally.DU.sala;
    window.cs = s.canales;
    s.canales = [];
    for (const c of window.cs) c.llega = () => {};
  });
  await espera(l[1], () => rally.DU.sala.anfitrion, 70000);
  await espera(l[2], () => rally.DU.sala.jefe === rally.DU.otros.find((q) => q.as.nom === 'BETO').yo, 10000);
  await l[0].evaluate(() => {
    const s = rally.DU.sala;
    s.canales = window.cs;
    for (const c of window.cs) c.llega = (b) => s.descifra(b);
  });
  await listosPara(l);
  await l[0].waitForTimeout(2500);
  const j = await Promise.all(l.map((p) => p.evaluate(() => [rally.DU.sala.anfitrion, rally.DU.sala.jefe])));
  assert.equal(j.filter((q) => q[0]).length, 1, JSON.stringify(j));
  assert.equal(new Set(j.map((q) => q[1])).size, 1);
  await arranca(l);
  await cierra(l);
});

test('salir unos segundos de la página no quita el puesto ni el mando', async () => {
  const { l } = await sala(3);
  await l[0].evaluate(() => {
    const s = rally.DU.sala;
    window.cs = s.canales;
    s.canales = [];
    for (const c of window.cs) c.llega = () => {};
  });
  await espera(l[1], () => /Sin señal/.test(document.getElementById('saga').textContent), 15000);
  await l[0].waitForTimeout(17000);
  assert.equal(await l[1].evaluate(() => rally.DU.sala.anfitrion), false);
  await l[0].evaluate(() => {
    const s = rally.DU.sala;
    s.canales = window.cs;
    for (const c of window.cs) c.llega = (b) => s.descifra(b);
  });
  await listosPara(l);
  assert.deepEqual(await Promise.all(l.map((p) => p.evaluate(() => rally.DU.sala.anfitrion))), [true, false, false]);
  await cierra(l);
});

test('arrancar sin quien no contesta, sacar a alguien, y las frases', async () => {
  const { l } = await sala(3);
  await toca(l[0], 'sali');
  await toca(l[1], 'sali');
  await espera(l[0], () => !document.getElementById('saya').hidden);
  assert.equal(await dice(l[0], 'saya'), 'Arrancar sin CARLA');
  assert.equal(await dice(l[0], 'saq'), 'Falta que CARLA diga listo.');
  await cabe(l[0], 'sala con «Arrancar sin»');
  await l[2].evaluate(() => document.querySelector('#safr button').click());
  await espera(l[0], () => /¡Dale!/.test(document.getElementById('saga').textContent));
  await toca(l[0], 'saya');
  for (const p of l.slice(0, 2)) await espera(p, () => rally.info()[0] === 'run' && rally.riv.length === 1, 30000);
  await espera(l[2], () => /Hay una carrera en marcha/.test(document.getElementById('saq').textContent), 15000);
  for (const [i, m] of [40, 90].entries()) await cerca(l[i], m);
  for (const p of l.slice(0, 2)) await espera(p, () => !document.getElementById('end').hidden, 60000);
  await toca(l[0], 'asala');
  await l[0].evaluate(() => {
    const b = () => document.querySelector('#saga button[aria-label*=CARLA]');
    b().click();
    b().click();
  });
  await espera(l[2], () => /Te sacaron/.test(document.getElementById('saq').textContent));
  await espera(l[1], () => rally.DU.otros.length === 1);
  await cierra(l);
});

test('tres con conexión directa entre cada par; si una se corta, esos dos siguen por los servidores', async () => {
  const { S, l } = await sala(3, { atraso: 60 }, true);
  for (const p of l) await espera(p, () => rally.DU.sala.directa, 30000);
  await regla(l[0], { choque: 'no', dano: 'no' });
  await listosPara(l);
  await arranca(l);
  for (const p of l) await p.evaluate(() => (rally.D.auto = 0.8));
  const n0 = S.n;
  await l[0].waitForTimeout(3000);
  assert.ok(S.n - n0 < 150, 'casi nada pasa por los servidores: ' + (S.n - n0));
  await l[0].evaluate(() => rally.DU.sala.lista[0].dir.suelta());
  await l[0].waitForTimeout(4000);
  for (const p of l) assert.ok((await p.evaluate(() => Math.max(...rally.riv.map((q) => q.edad)))) < 0.6);
  await cierra(l);
});
