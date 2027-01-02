// el sonido en el iPhone: Chromium con las reglas de Safari puestas a mano (no es un iPhone de verdad)
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { LISTO, navegador } from './comun.mjs';

const F = process.env.JUEGO || 'dist/index.html';
let B;
before(async () => (B = await navegador()));
after(() => B.close());
const UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const iphone = async ({ sesion = true, g = {} } = {}) => {
  const c = await B.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    userAgent: UA,
  });
  const p = await c.newPage();
  p.errores = [];
  p.on('pageerror', (e) => p.errores.push(e.message));
  p.on('console', (m) => m.type() === 'error' && /sonido/.test(m.text()) && p.errores.push(m.text()));
  await p.addInitScript(
    ([g, sesion]) => {
      localStorage.setItem('rally-constanza-2', g);
      const X = (window.X = { l: [], silencio: 0, voz: [] });
      // solo levantar el dedo cuenta como gesto
      let gesto = false;
      for (const n of ['touchend', 'click'])
        addEventListener(
          n,
          () => {
            gesto = true;
            setTimeout(() => (gesto = false));
          },
          true,
        );
      const Real = window.AudioContext;
      window.AudioContext = class extends Real {
        constructor() {
          super();
          this.e = gesto ? 'running' : 'suspended';
          this.salida = this.createAnalyser();
          this.salida.fftSize = 8192;
          this.salida.connect(super.destination);
          X.l.push(this);
          if (!gesto) super.suspend();
        }
        get destination() {
          return this.salida || super.destination;
        }
        get state() {
          return this.e;
        }
        pon(e) {
          this.e = e;
          e === 'running' ? super.resume() : super.suspend();
          this.dispatchEvent(new Event('statechange'));
        }
        resume() {
          if (this.e === 'running') return Promise.resolve();
          if (!gesto || this.trabado) return Promise.reject(new DOMException('no', 'NotAllowedError'));
          this.pon('running');
          return Promise.resolve();
        }
        suspend() {
          this.pon('suspended');
          return Promise.resolve();
        }
        close() {
          this.e = 'closed';
          return super.close();
        }
        volumen() {
          const d = new Float32Array(8192);
          this.salida.getFloatTimeDomainData(d);
          return Math.sqrt(d.reduce((s, q) => s + q * q, 0) / d.length);
        }
      };
      if (sesion) Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } });
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (!gesto) return Promise.reject(new DOMException('no', 'NotAllowedError'));
        X.silencio++;
        X.mudo = this;
        return play.call(this);
      };
      speechSynthesis.speak = (u) => X.voz.push([u.text, gesto]);
    },
    [JSON.stringify({ v: 7, fab: 2, stage: 5, cal: 4, modo: 'tt', ...g }), sesion],
  );
  await p.goto('file://' + resolve(F));
  await p.waitForFunction(LISTO, null, { timeout: 90000 });
  await p.waitForFunction(() => !document.getElementById('carga'), null, { timeout: 9000 });
  return p;
};
const toca = async (p, x, y) => {
  await p.touchscreen.tap(x, y);
  await p.waitForTimeout(1100);
};
/* como un jugador: Contrarreloj y después Arrancar, con el dedo */
const correr = async (p) => {
  for (const q of ['button', '#go']) {
    const r = await p.evaluate((q) => {
      const b = [...document.querySelectorAll(q)].find(
          (e) => e.getBoundingClientRect().width > 1 && (e.id === 'go' || /Contrarreloj/.test(e.textContent)),
        ),
        c = b.getBoundingClientRect();
      return [c.x + c.width / 2, c.y + c.height / 2];
    }, q);
    await toca(p, ...r);
  }
  await p.waitForFunction(() => rally.EST.state !== 'menu', null, { timeout: 9000 });
};
/* el volumen más alto de lo que de verdad sale en un rato, con el carro acelerando */
const suena = (p) =>
  p.evaluate(async () => {
    rally.D.hold = true;
    rally.D.auto = 0.8;
    let m = 0;
    for (let i = 0; i < 30; i++) {
      for (let k = 0; k < 6; k++) rally.tick(1 / 60);
      await new Promise((z) => setTimeout(z, 50));
      m = Math.max(m, X.l[X.l.length - 1].volumen());
    }
    return m;
  });
const estado = (p) => p.evaluate(() => X.l.map((q) => q.state));
const cerrar = async (p) => {
  assert.deepEqual(p.errores, []);
  await p.context().close();
};

test('iPhone en silencio: se pide sonar como un video, arranca con el primer toque y suena', async () => {
  const p = await iphone();
  await correr(p);
  assert.deepEqual(await estado(p), ['running']);
  assert.equal(await p.evaluate(() => navigator.audioSession.type), 'playback');
  assert.ok((await suena(p)) > 0.005);
  assert.ok(await p.evaluate(() => X.voz.some((q) => q[1])), 'la primera frase sale de un toque');
  // con el sonido apagado deja en paz la música del teléfono
  await p.evaluate(() => document.getElementById('mute').click());
  assert.equal(await p.evaluate(() => navigator.audioSession.type), 'ambient');
  await cerrar(p);
});

test('iPhone anterior a iOS 17: el silencio de fondo suena mientras se juega y se quita al salir', async () => {
  const p = await iphone({ sesion: false });
  await correr(p);
  const r = await p.evaluate(async () => {
    const o = [X.silencio, X.mudo.paused, X.mudo.loop, X.mudo.error, X.mudo.duration];
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    o.push(X.mudo.paused, X.l[0].state);
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    return o;
  });
  assert.deepEqual(r, [1, false, true, null, 1, true, 'suspended']);
  await toca(p, 420, 120);
  assert.deepEqual(await p.evaluate(() => [X.mudo.paused, X.l[0].state]), [false, 'running']);
  await cerrar(p);
});

test('tras una llamada vuelve con un toque en plena carrera; si queda trabado, se arma otro', async () => {
  const p = await iphone();
  await correr(p);
  await suena(p);
  await p.evaluate(() => X.l[0].pon('interrupted'));
  await p.waitForTimeout(600);
  assert.deepEqual(await estado(p), ['interrupted'], 'sin toque no lo deja');
  assert.equal(await p.evaluate(() => document.getElementById('sonq').hidden), false);
  await toca(p, 420, 120);
  assert.deepEqual(await estado(p), ['running']);
  assert.equal(await p.evaluate(() => document.getElementById('sonq').hidden), true);
  await p.evaluate(() => {
    X.l[0].trabado = true;
    X.l[0].pon('interrupted');
  });
  for (let i = 0; i < 3; i++) await toca(p, 420, 120);
  await toca(p, 420, 120);
  assert.deepEqual(await estado(p), ['closed', 'running']);
  assert.ok((await suena(p)) > 0.005, 'el nuevo suena');
  await cerrar(p);
});

/* en modo ligero no hay eco: armarlo sin él fallaba y el juego quedaba mudo entero */
for (const [cal, bajo] of [
  [4, true],
  [1, false],
])
  test(`suena ${bajo ? 'en modo ligero' : 'completo'}: motor, golpes, música y eco solo donde toca`, async () => {
    const p = await iphone({ g: { cal } });
    await correr(p);
    assert.equal(await p.evaluate(() => rally.BAJO), bajo);
    assert.ok((await suena(p)) > 0.005);
    await p.evaluate(() => rally.sfx('golpe'));
    await cerrar(p);
  });

test('cada carro suena a su motor: otra cantidad de cilindros y otro color, y los rivales llevan el suyo', async () => {
  const p = await iphone({ g: { cal: 1, modo: 'race' } });
  await p.evaluate(() => rally.montarAudio(new window.AudioContext()));
  const r = await p.evaluate(async () => {
    const o = [];
    rally.D.hold = true;
    rally.semilla = 3;
    rally.start('race');
    rally.D.auto = 0.8;
    for (let mod = 0; mod < 10; mod++) {
      rally.sv.mod = mod;
      rally.vestir();
      // el motor nuevo se prepara aparte: hay que darle su momento
      for (let i = 0; i < 80 && rally.EST.VM.t !== mod; i++) {
        rally.tick(1 / 60);
        await new Promise((z) => setTimeout(z, 40));
      }
      // color: cuánta energía tiene en cada banda, a 5000 vueltas y a fondo
      const b = rally.EST.VM.a[4].s.buffer,
        d = b.getChannelData(0),
        N = 8192,
        B = [0, 0, 0, 0, 0, 0];
      for (let k = 1; k < 260; k++) {
        const f = k * 14;
        let re = 0,
          im = 0;
        for (let i = 0; i < N; i++) {
          const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N),
            a = (2 * Math.PI * f * i) / b.sampleRate;
          re += d[i] * w * Math.cos(a);
          im += d[i] * w * Math.sin(a);
        }
        B[f < 120 ? 0 : f < 300 ? 1 : f < 600 ? 2 : f < 1200 ? 3 : f < 2200 ? 4 : 5] += re * re + im * im;
      }
      const t = B.reduce((x, y) => x + y, 0);
      o.push({ t: rally.EST.VM.t, B: B.map((v) => Math.sqrt(v / t)) });
    }
    for (let i = 0; i < 60; i++) {
      rally.tick(1 / 60);
      await new Promise((z) => setTimeout(z, 25));
    }
    return { o, riv: rally.EST.VR.map((m) => m.t) };
  });
  assert.deepEqual(
    r.o.map((q) => q.t),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < i; j++) {
      const d = Math.hypot(...r.o[i].B.map((v, k) => v - r.o[j].B[k]));
      assert.ok(d > 0.08, `los motores ${j} y ${i} suenan casi igual: ${d.toFixed(3)}`);
    }
  assert.ok(new Set(r.riv).size > 1 && r.riv.every((t) => t >= 0), 'rivales: ' + r.riv);
  await cerrar(p);
});
