// reparar en carrera, rally completo, clima, historial y tirones por materiales nuevos
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, navegador } from './comun.mjs';

const F = process.env.JUEGO || 'dist/index.html';
let B;
before(async () => (B = await navegador()));
after(() => B.close());
const cerrar = async (p) => {
  assert.deepEqual(p.errores, [], 'errores en la página');
  // aquí la gráfica va por programa: si quedan cuadros en cola, la página siguiente espera hasta que terminen
  await p.evaluate(() => {
    const g = rally.R.getContext();
    g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
  });
  await p.context().close();
};
const nuevo = async (g = {}) => {
  const p = await abrir(B, F, { guardado: JSON.stringify({ v: 7, fab: 2, stage: 1, cal: 4, ...g }) });
  await p.evaluate(() => {
    window.pasa = (s) => {
      for (let i = 0; i < s * 60; i++) rally.tick(1 / 60);
    };
    window.toca = (id) => document.getElementById(id).click();
    window.boton = () => (document.getElementById('repb').hidden ? '' : document.getElementById('repb').textContent);
    window.sale = (m) => {
      rally.semilla = 5;
      rally.start(m);
      rally.D.auto = 0.8;
      pasa(10);
    };
  });
  return p;
};
const rep = (repa, repn = '3', repf = 'si') => ({ rep: { repa, repn, repf } });

test('reparar parado: frena, espera y queda como nuevo; se puede cancelar', async () => {
  const p = await nuevo(rep('parado'));
  const r = await p.evaluate(() => {
    sale('tt');
    const o = { sano: boton() };
    rally.golpe(8);
    pasa(0.3);
    o.boton = boton();
    o.dano = rally.b.dn.tot;
    toca('repb');
    pasa(0.5);
    toca('repb');
    pasa(0.2);
    o.cancelado = [rally.EST.rep, rally.EST.repN, rally.b.dn.tot === o.dano];
    toca('repb');
    const t0 = rally.EST.t;
    pasa(4);
    o.quieto = rally.b.vel;
    while (rally.EST.rep) pasa(0.1);
    o.tardo = rally.EST.t - t0;
    o.fin = [rally.b.dn, rally.b.llanta, rally.EST.zona.join(), rally.b.pen, boton()];
    pasa(3);
    o.anda = rally.b.vel;
    return o;
  });
  assert.equal(r.sano, '', 'con el carro sano no sale el botón');
  assert.match(r.boton, /Reparar · 3/);
  assert.deepEqual(r.cancelado, [null, 0, true]);
  assert.ok(r.quieto < 1, 'se detiene: ' + r.quieto);
  assert.ok(r.tardo > 6 && r.tardo < 12, 'tarda ' + r.tardo);
  assert.deepEqual(r.fin, [{ motor: 0, dir: 0, tot: 0 }, null, '0,0,0,0', 0, '']);
  assert.ok(r.anda > 5, 'vuelve a andar: ' + r.anda);
  await cerrar(p);
});

test('reparar rodando no lo detiene; al instante suma 10 s en el reloj y nada en carrera', async () => {
  const p = await nuevo(rep('marcha'));
  const r = await p.evaluate(() => {
    sale('tt');
    rally.golpe(6);
    pasa(0.3);
    toca('repb');
    pasa(6);
    const o = { v: rally.b.vel, lim: rally.b.lim };
    while (rally.EST.rep) pasa(0.1);
    o.fin = [rally.b.dn.tot, rally.b.lim];
    return o;
  });
  assert.ok(r.v > 5 && r.lim < 0.7, JSON.stringify(r));
  assert.deepEqual(r.fin, [0, 1]);
  await cerrar(p);
  const q = await nuevo(rep('ya'));
  const x = await q.evaluate(() =>
    ['tt', 'race'].map((m) => {
      sale(m);
      rally.golpe(6);
      pasa(0.3);
      const t = rally.EST.t;
      toca('repb');
      return [Math.round(rally.EST.t - t), rally.b.pen | 0, rally.b.dn.tot, rally.EST.repN];
    }),
  );
  assert.deepEqual(x, [
    [10, 10, 0, 1],
    [0, 0, 0, 1],
  ]);
  await cerrar(q);
});

test('las veces se acaban, y con «no se puede» no hay botón ni sirve la tecla', async () => {
  const p = await nuevo(rep('ya', '1'));
  const r = await p.evaluate(() => {
    sale('race');
    rally.golpe(6);
    pasa(0.3);
    toca('repb');
    rally.golpe(6);
    pasa(0.3);
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT' }));
    return [boton(), rally.EST.repN, rally.b.dn.tot > 0, document.getElementById('msg').textContent];
  });
  assert.deepEqual(r, ['', 1, true, 'Ya no te quedan reparaciones']);
  await cerrar(p);
  const q = await nuevo(rep('no'));
  const x = await q.evaluate(() => {
    sale('race');
    rally.golpe(6);
    pasa(0.3);
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT' }));
    pasa(0.2);
    return [boton(), rally.EST.repN, rally.EST.rep];
  });
  assert.deepEqual(x, ['', 0, null]);
  await cerrar(q);
});

test('quedar fuera: repara y sigue si la regla lo deja; si no, abandona', async () => {
  const p = await nuevo(rep('parado'));
  const r = await p.evaluate(() => {
    sale('race');
    rally.golpe(30);
    pasa(1.5);
    const o = [!!rally.b.muerto, boton()];
    toca('repb');
    pasa(9);
    o.push(!!rally.b.muerto, rally.EST.state, rally.EST.repN, rally.b.dn.tot);
    pasa(4);
    o.push(rally.b.vel > 4, Math.abs(rally.b.d) < 5);
    return o;
  });
  assert.deepEqual([r[0], ...r.slice(2)], [true, false, 'run', 1, 0, true, true]);
  assert.match(r[1], /Reparar y seguir/);
  await cerrar(p);
  const q = await nuevo(rep('parado', '3', 'no'));
  const x = await q.evaluate(() => {
    sale('race');
    rally.golpe(30);
    pasa(1.5);
    const b = boton();
    pasa(6);
    return [b, rally.EST.state, rally.EST.panel];
  });
  assert.deepEqual(x, ['', 'done', 'end']);
  await cerrar(q);
});

test('una carrera reparada no gana el reto «sin golpes», y la repetición muestra el arreglo', async () => {
  const p = await nuevo({ ...rep('ya', '0'), hi: { car: 4, m: 1000 } });
  const r = await p.evaluate(() => {
    sale('tt');
    rally.golpe(8);
    pasa(0.3);
    toca('repb');
    pasa(3);
    rally.EST.FIN = rally.b.s + 3;
    for (let i = 0; i < 40 && rally.EST.panel !== 'end'; i++) pasa(0.5);
    const o = [rally.sv.es, rally.sv.hi.car, rally.sv.hi.rep, rally.EST.gol.some((g) => g.rep)];
    toca('replay');
    const g = rally.EST.gol.find((q) => q.rep);
    let antes = false;
    for (let i = 0; i < 400 && rally.EST.rp < g.t + 2; i++) {
      pasa(0.1);
      if (rally.EST.rp < g.t - 1) antes = rally.EST.me.abo;
    }
    o.push(antes, rally.EST.me.abo);
    return o;
  });
  assert.ok(!r[0] || !((r[0]['r4-colonial'] || 0) & 4), 'ganó la estrella con el carro reparado');
  assert.deepEqual(r.slice(1), [5, 1, true, true, false]);
  await cerrar(p);
});

const tramoYa = () => {
  // da por corrido el tramo en que está
  rally.EST.FIN = rally.b.s + 3;
  for (let i = 0; i < 60 && rally.EST.panel !== 'end'; i++) pasa(0.5);
};
const espera = (p, f) => p.waitForFunction(f, null, { timeout: 60000 });

test('rally: el daño pasa al otro tramo, la asistencia tiene 20 minutos y se sigue otro día', async () => {
  const p = await nuevo({ modo: 'champ', ruta: 0, racl: 'tramo' });
  await p.evaluate(() => {
    toca('md-champ');
    toca('go');
  });
  await espera(p, () => rally.EST.state === 'count');
  await p.evaluate('window.tramoYa=' + tramoYa);
  const r = await p.evaluate(() => {
    rally.D.auto = 0.7;
    pasa(8);
    rally.b.dn = { motor: 0.5, dir: 0.06, tot: 0.4 };
    rally.b.llanta = [2, 0, 0, 0];
    rally.EST.zona = [0.6, 0, 0, 0];
    tramoYa();
    return [rally.sv.rally.i, rally.sv.rally.d, document.getElementById('again').textContent];
  });
  assert.equal(r[0], 1);
  assert.deepEqual(r[1].r, [2, 0, 0, 0]);
  assert.ok(r[1].m > 0.45 && r[1].c >= 0.4, JSON.stringify(r[1]));
  assert.match(r[2], /asistencia/);
  const g = await p.evaluate(() => JSON.stringify(rally.sv));
  await cerrar(p);
  // «otro día»: página nueva con lo que quedó guardado
  const q = await abrir(B, F, { guardado: g });
  const x = await q.evaluate(() => {
    document.getElementById('md-champ').click();
    const t = document.getElementById('rsig').textContent;
    document.getElementById('rsig').click();
    const bs = [...document.querySelectorAll('#asl button')];
    return [t, rally.EST.panel, bs.map((b) => [b.dataset.k, b.getAttribute('aria-pressed'), b.disabled])];
  });
  assert.equal(x[0], 'Seguir Cordillera: tramo 2 de 5');
  assert.equal(x[1], 'asis');
  // rueda 6 + motor 12 = 18 de 20: no caben ni la dirección ni la carrocería
  assert.deepEqual(x[2], [
    ['r', 'true', false],
    ['m', 'true', false],
    ['d', 'false', true],
    ['c', 'false', true],
  ]);
  await q.evaluate(() => {
    document.querySelector('#asl [data-k=m]').click();
    document.querySelector('#asl [data-k=d]').click();
    document.querySelector('#asl [data-k=c]').click();
    document.getElementById('asg').click();
  });
  await espera(q, () => rally.EST.state === 'count');
  const con = () =>
    q.evaluate(() => [rally.ST ? rally.ST.id : rally.EST.cp.i, rally.b.dn.motor, rally.b.dn.dir, rally.b.dn.tot]);
  const y = await con();
  assert.equal(y[1], 0.5, 'el motor se quedó sin arreglar');
  assert.deepEqual(y.slice(2), [0, 0]);
  assert.equal(await q.evaluate(() => rally.b.llanta || null), null);
  // reiniciar el tramo devuelve el daño con que se salió
  await q.evaluate(() => {
    rally.b.dn.motor = 0.1;
    rally.start();
  });
  assert.deepEqual(await con(), y);
  await cerrar(q);
});

test('rally: abandonar deja el carro nuevo, sin daño entre tramos no hay asistencia, y al terminar se borra', async () => {
  const p = await nuevo({ modo: 'champ', ruta: 0, racl: 'cambia', ...rep('no') });
  await p.evaluate(() => {
    toca('md-champ');
    toca('go');
  });
  await espera(p, () => rally.EST.state === 'count');
  await p.evaluate('window.tramoYa=' + tramoYa);
  const a = await p.evaluate(() => {
    pasa(6);
    rally.golpe(30);
    pasa(8);
    return [rally.EST.panel, rally.sv.rally.i, rally.sv.rally.d, document.getElementById('again').textContent];
  });
  assert.deepEqual(a, ['end', 1, null, 'Siguiente tramo']);
  const climas = [];
  for (let k = 1; k < 5; k++) {
    await p.evaluate(() => toca('again'));
    await espera(p, () => rally.EST.state === 'count');
    climas.push(await p.evaluate(() => rally.EST.cp.c[rally.EST.cp.i] + '=' + rally.EST.pistaK.slice(2)));
    await p.evaluate(() => {
      rally.D.auto = 0.7;
      pasa(6);
      tramoYa();
    });
  }
  for (const c of climas) {
    const [x, y] = c.split('=');
    assert.equal(x === 'tramo' ? '' : x, y, 'el clima armado es el del rally');
  }
  assert.deepEqual(await p.evaluate(() => [rally.sv.rally || null, document.getElementById('again').textContent]), [
    null,
    'Volver al menú',
  ]);
  await cerrar(p);
});

test('un rally guardado con basura se descarta sin tocar lo demás', async () => {
  const bueno = {
    r: 0,
    i: 2,
    T: [1, 2, 3, 4, 5, 6, 7, 8],
    f: [0, 0, 0, 0, 0, 0, 0],
    c: ['tramo', 'noche', 'tramo', 'tramo', 'tramo'],
    d: null,
    k: true,
    lv: 1,
    a: 0,
  };
  const casos = [
    [bueno, true],
    [{ ...bueno, i: 99 }, false],
    [{ ...bueno, T: [1] }, false],
    [{ ...bueno, c: ['nieve', 1] }, false],
    [{ ...bueno, d: { m: 9 } }, false],
    [{ ...bueno, r: 8 }, false],
    ['hola', false],
  ];
  for (const [rally, vale] of casos) {
    const p = await abrir(B, F, { guardado: JSON.stringify({ v: 7, fab: 2, cal: 4, copas: 3, modo: 'champ', rally }) });
    const r = await p.evaluate(() => {
      document.getElementById('md-champ').click();
      return [window.rally.sv.copas, document.getElementById('rsig').hidden];
    });
    assert.deepEqual(r, [3, !vale], JSON.stringify(rally));
    await cerrar(p);
  }
});

test('el clima elegido vale en Contrarreloj y Carrera, y guarda su propio récord', async () => {
  const p = await nuevo({ clima: 'tramo' });
  const r = await p.evaluate(() => {
    toca('md-tt');
    toca('clb');
    const o = [rally.sv.clima];
    rally.start('tt');
    o.push(
      rally.EST.pistaK,
      rally.sectores().every((q) => /mojad/i.test(q[1])),
    );
    rally.start('race');
    o.push(rally.EST.pistaK);
    toca('clb');
    toca('clb');
    toca('clb');
    rally.start('tt');
    o.push(rally.sv.clima, rally.EST.pistaK);
    return o;
  });
  assert.deepEqual(r, ['lluvia', 'c0lluvia', true, 'c1lluvia', 'tramo', 'c0']);
  await cerrar(p);
});

test('en plena carrera no se prepara ningún material nuevo, ni al chocar ni al quedar fuera', async () => {
  for (const [cal, cam, modo, clima] of [
    [2, 0, 'race', 'tramo'],
    [1, 2, 'race', 'tormenta'],
    [4, 0, 'tt', 'noche'],
  ]) {
    const p = await nuevo({ cal, cam, clima });
    const r = await p.evaluate((modo) => {
      // los materiales se preparan igual, pero sin pintar: por programa sería eterno
      const g = rally.R.getContext();
      for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {};
      rally.semilla = 5;
      rally.start(modo);
      rally.D.auto = 0.85;
      const ve = (s) => {
        for (let k = 0; k < s * 4; k++) {
          pasa(0.25);
          rally.render();
        }
      };
      ve(5);
      const P = rally.R.info.programs,
        ya = new Set(P.map((q) => q.cacheKey));
      ve(4);
      rally.golpe(6);
      ve(1);
      rally.golpe(30);
      ve(2);
      toca('repb');
      ve(9);
      return P.filter((q) => !ya.has(q.cacheKey)).map((q) => q.name);
    }, modo);
    assert.deepEqual(r, [], `${cal}/${cam}/${modo}/${clima}`);
    await cerrar(p);
  }
});

test('el historial suma y se ve', async () => {
  const p = await nuevo({ hi: { m: 5000, car: 3, abn: 1, gan: 2, rep: 4, seg: 3700 }, copas: 1 });
  const r = await p.evaluate(() => {
    toca('his');
    return [rally.EST.panel, document.getElementById('hid').innerText.replace(/\s+/g, ' ')];
  });
  assert.equal(r[0], 'historia');
  assert.match(r[1], /5,0 Kilómetros|Kilómetros 5,0/);
  assert.match(r[1], /1 h 1 min/);
  await cerrar(p);
});
