// calidad automática: qué se elige para cada equipo, cómo baja, cómo sube y cuándo no hace nada
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, navegador } from './comun.mjs';

const F = process.env.JUEGO || 'dist/index.html';
let B;
before(async () => (B = await navegador()));
after(() => B.close());
const nuevo = (g = {}) => abrir(B, F, { guardado: JSON.stringify({ v: 7, fab: 2, stage: 1, ...g }) });
const cerrar = async (p) => {
  assert.deepEqual(p.errores, []);
  await p.context().close();
};
/* sin pintar: aquí la gráfica va por programa y cada cuadro tarda demasiado */
const mudo = (p) =>
  p.evaluate(() => {
    const g = rally.R.getContext();
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {};
  });

test('con qué calidad empieza cada equipo', async () => {
  const p = await nuevo();
  const L = [
    ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A8) Direct3D11 vs_5_0 ps_5_0, D3D11)', 1, 'Intel Iris Xe'],
    [
      'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002503) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      5,
      'NVIDIA GeForce RTX 3060',
    ],
    ['ANGLE (NVIDIA, NVIDIA GeForce GTX 1050 Ti Direct3D11 vs_5_0 ps_5_0, D3D11)', 0, 'NVIDIA GeForce GTX 1050 Ti'],
    ['ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 2, 'Intel UHD 620'],
    ['ANGLE (Intel, Intel(R) HD Graphics 4000 (0x00000166) Direct3D11 vs_5_0 ps_5_0, D3D11)', 3, 'Intel HD 4000'],
    ['ANGLE (AMD, AMD Radeon RX 6600 XT (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)', 5, 'AMD Radeon RX 6600 XT'],
    ['ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', 1, 'AMD Radeon'],
    ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 0, 'Apple M2'],
    ['Apple GPU', 1, 'Apple GPU'],
    ['Adreno (TM) 750', 0, 'Adreno 750'],
    ['Adreno (TM) 660', 1, 'Adreno 660'],
    ['Adreno (TM) 619', 2, 'Adreno 619'],
    ['Adreno (TM) 506', 3, 'Adreno 506'],
    ['Mali-G57 MC2', 2, 'Mali-G57 MC2'],
    ['Mali-G52', 3, 'Mali-G52'],
    ['Mali-T830', 4, 'Mali-T830'],
    ['Mali-G715-Immortalis MC11', 0, 'Mali-G715-Immortalis MC11'],
  ];
  const r = await p.evaluate(
    (l) => l.map((g) => [g, rally.estimar(g, 8, 8), rally.nombreGpu(g)]),
    L.map((q) => q[0]),
  );
  assert.deepEqual(r, L);
  assert.deepEqual(
    await p.evaluate(() => [
      rally.estimar('Adreno (TM) 660', 8, 3),
      rally.estimar('NVIDIA GeForce RTX 3060', 2, 8),
      rally.estimar('Mali-T830', 2, 1),
    ]),
    [2, 0, 4],
    'poca memoria o pocos núcleos: un escalón menos',
  );
  await cerrar(p);
});

test('quien la tenía fija pasa a automática, y la que se eligió se ve en Ajustes', async () => {
  const p = await nuevo({ v: 6, cal: 0, aut2: 0 });
  const r = await p.evaluate(() => {
    document.getElementById('aju').click();
    document.querySelector('#ajt [data-k=pantalla]').click();
    const b = document.getElementById('cal'),
      t = () => b.textContent;
    const o = [rally.sv.cal == null, rally.sv.aut2 === rally.nivel(), t(), document.getElementById('calq').textContent];
    b.click();
    return [...o, t(), rally.nivel()];
  });
  assert.deepEqual(r.slice(0, 3), [true, true, 'Automática']);
  assert.match(r[3], /^Se elige sola\. Ahora: Mínima/, 'sin gráfica de verdad, lo más ligero');
  assert.deepEqual(r.slice(4), ['Máxima', 5]);
  await cerrar(p);
});

test('los seis niveles dibujan, y de más a menos cada uno pide menos', async () => {
  const p = await nuevo({ cal: 4 });
  const r = await p.evaluate(() =>
    [5, 0, 1, 2, 3, 4].map((q) => {
      rally.calidad(q);
      rally.render();
      return [rally.nivel(), rally.sun.shadow.mapSize.x, rally.S.fog.far, !!rally.EST.FX];
    }),
  );
  assert.deepEqual(
    r.map((q) => q[0]),
    [5, 0, 1, 2, 3, 4],
  );
  for (let i = 1; i < 6; i++) assert.ok(r[i][1] <= r[i - 1][1] && r[i][2] < r[i - 1][2], JSON.stringify(r));
  await cerrar(p);
});

test('si pierde cuadros baja sola hasta el mínimo y, como último recurso, va a 30 parejos', async () => {
  const p = await nuevo();
  await mudo(p);
  const r = await p.evaluate(() => {
    rally.calidad(1);
    rally.start('tt');
    rally.EST.state = 'run';
    const o = [];
    for (let i = 0; i < 9000 && !rally.EST.mitad; i++) {
      rally.adaptar(i % 2 ? 1 / 60 : 2 / 60);
      if (o[o.length - 1] !== rally.nivel()) o.push(rally.nivel());
    }
    return [o, rally.EST.mitad, rally.sv.aut2, rally.MARGEN.techo];
  });
  assert.deepEqual(r, [[1, 2, 3, 4], true, 4, 4]);
  await cerrar(p);
});

test('con la calidad fija no se toca nada; si va sobrada sube un nivel, y si no aguanta vuelve', async () => {
  const p = await nuevo({ cal: 1 });
  await mudo(p);
  const a = await p.evaluate(() => {
    rally.start('tt');
    rally.EST.state = 'run';
    for (let i = 0; i < 2000; i++) rally.adaptar(i % 2 ? 1 / 60 : 2 / 60);
    return rally.nivel();
  });
  assert.equal(a, 1);
  const b = await p.evaluate(() => {
    rally.sv.cal = null;
    rally.D.hold = false;
    const o = [];
    // sin pintar cada cuadro cuesta casi nada: es un equipo sobrado
    rally.R.render = () => {};
    for (let k = 0; k < 4; k++) {
      rally.MARGEN.holgado = 60;
      rally.subirSiSobra();
      o.push(rally.nivel());
    }
    // y ahora uno que tarda 20 ms por cuadro
    rally.calidad(2);
    rally.MARGEN.holgado = 60;
    rally.EST.antesDeDibujar = () => {
      const t = performance.now();
      while (performance.now() - t < 20);
    };
    rally.subirSiSobra();
    o.push(rally.nivel(), rally.MARGEN.techo);
    rally.MARGEN.holgado = 60;
    rally.subirSiSobra();
    o.push(rally.nivel());
    rally.D.hold = true;
    return o;
  });
  assert.deepEqual(b, [0, 5, 5, 5, 2, 2, 2]);
  await cerrar(p);
});

test('un equipo de bajos recursos se abre ligero, se recuerda, y si le sobra vuelve a completo', async () => {
  const abre = async (g) => {
    const p = await nuevo(g);
    const r = await p.evaluate(() => [
      rally.BAJO,
      rally.landM.type === 'MeshLambertMaterial' && rally.roadM.type === 'MeshLambertMaterial',
      rally.R.getContext().getContextAttributes().antialias,
      rally.sv.baj,
      rally.sv.autK,
    ]);
    return [p, r];
  };
  // la gráfica de estas pruebas es por programa: lo más bajo que hay
  const [a, r] = await abre({});
  assert.deepEqual(r.slice(0, 4), [true, true, false, 1]);
  await mudo(a);
  const sube = await a.evaluate(() => {
    rally.D.hold = false;
    rally.R.render = () => {};
    const o = [];
    for (let k = 0; k < 4; k++) {
      rally.MARGEN.holgado = 60;
      rally.subirSiSobra();
      o.push([rally.nivel(), rally.sv.baj, rally.sv.aut2]);
    }
    rally.D.hold = true;
    return o;
  });
  // completo se empieza por Fluida
  assert.deepEqual(sube, [
    [3, 1, 3],
    [2, 1, 2],
    [1, -1, 2],
    [0, -1, 2],
  ]);
  await cerrar(a);
  const autK = r[4];
  const [b, s] = await abre({ autK, aut2: 2, baj: -1 });
  assert.deepEqual(s.slice(0, 2), [false, false], 'se abre completo');
  await mudo(b);
  // no aguanta: queda anotado para siempre
  const n = await b.evaluate(() => {
    rally.start('tt');
    rally.EST.state = 'run';
    for (let i = 0; i < 9000 && rally.nivel() < 3; i++) rally.adaptar(i % 2 ? 1 / 60 : 2 / 60);
    return [rally.nivel(), rally.sv.baj];
  });
  assert.deepEqual(n, [3, 2]);
  await cerrar(b);
  const [c, t] = await abre({ autK, aut2: 2, baj: 2 });
  assert.equal(t[0], true, 'ligero aunque esté en Fluida');
  await cerrar(c);
  const [d, u] = await abre({ cal: 1 });
  assert.equal(u[0], false, 'la que se elige a mano manda');
  await cerrar(d);
});

test('Mínima con ocho carros cabe en su presupuesto, y un rival lejano vuelve entero al chocar', async () => {
  const p = await nuevo({ cal: 4, stage: 6, modo: 'race' });
  const r = await p.evaluate(() => {
    rally.D.hold = true;
    rally.semilla = 5;
    rally.start('race');
    rally.D.auto = 0.85;
    let ll = 0,
      tr = 0,
      n = 0;
    for (let i = 0; i < 900; i++) {
      rally.tick(1 / 60);
      if (i % 90 !== 89) continue;
      rally.render();
      ll += rally.R.info.render.calls;
      tr += rally.R.info.render.triangles;
      n++;
    }
    const m = rally.rm.find((q) => q.fus.on && q.fus.lejos && !q.fus.cerca);
    const o = { ll: ll / n, tr: tr / n, sombra: rally.sun.castShadow, hay: !!m };
    if (m) {
      const antes = m.caja.children.length,
        l = m.fus.lejos;
      rally.separar(m);
      o.piezas = [antes, m.caja.children.length > 10, m.caja.children.includes(m.fus.G), m.fus.G.children.length];
      rally.tick(1 / 60);
      for (let i = 0; i < 20; i++) rally.tick(1 / 60);
      o.otra = [m.fus.on, m.caja.children.length, !!m.fus.lejos && m.fus.lejos !== l];
      o.tri = m.fus.G.children.reduce((s, q) => s + (q.userData.lejos ? q.geometry.index.count / 3 : 0), 0);
      o.entero = m.fus.G.children.reduce((s, q) => s + (q.userData.lejos ? 0 : q.geometry.index.count / 3), 0);
    }
    return o;
  });
  assert.ok(r.hay, 'ningún rival simplificado');
  assert.ok(r.ll < 170 && r.tr < 260000, `${r.ll} llamadas, ${r.tr} triángulos`);
  assert.equal(r.sombra, false);
  assert.deepEqual(r.piezas, [1, true, true, 0]);
  assert.deepEqual(r.otra, [true, 1, true]);
  assert.ok(r.tri < r.entero * 0.45, `${r.tri} de ${r.entero}`);
  await cerrar(p);
});
