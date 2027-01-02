import * as T from 'three';
import { sfx } from '../audio/mezcla.js';
import { HAB, sortea } from '../datos/habilidades.js';
import { NOMB } from '../datos/reglas.js';
import { vibrar } from '../entradas/vibrar.js';
import { say } from '../interfaz/avisos.js';
import { nombre } from './mesa.js';
import { azar } from '../nucleo/azar.js';
import { EST } from '../nucleo/estado.js';
import { abs, ang, atan2, clamp, max, min, rng, sin } from '../nucleo/mate.js';
import { K, ST, START, at, bump, ground, hole, place } from '../pistas/pista.js';

/* ═════════ MODO CARNAVAL: LAS HABILIDADES ═════════
   HB guarda lo que hay en la pista; cada carro lleva lo suyo: hab (cuál tiene, -1 ninguna), cargas, y los segundos que le
   quedan de cada efecto: tur turbo, esc escudo, ima imán, apa apagón, tro trompo, inm no le pueden volver a dar.
   La física (fisica/carro.js) solo lee esos segundos. Contra amigos cada quien decide lo que le pasa a su propio carro:
   por la red viaja qué se usó y desde dónde, y con eso todos ven lo mismo. */
export const HB = { cajas: [], tiras: [], cocos: [], aceites: [], ondas: [], n: 0, dados: 0 };
const VUELVE = 1.3; // segundos que tarda en volver una piñata
const sitio = (s, d) => {
  const p = place(s, d);
  return { s, d, x: p.x, z: p.z, h: p.h, y: ground(p.x, p.z, s | 0).y };
};
/* un punto parejo y casi recto cerca de s, para que se pueda escoger por dónde pasar */
const llanoEn = (s, l, k) => {
  for (let u = s; u < s + 90; u += 4) {
    let ok = u + l < EST.FIN - 40;
    for (let i = u - 4; ok && i < u + l; i += 3)
      if (at(bump, i) > 0.1 || at(hole, i) > 0.05 || abs(at(K, i)) > k) ok = false;
    if (ok) return u;
  }
  return 0;
};
export const armarHab = () => {
  for (const k of ['cajas', 'tiras', 'cocos', 'aceites', 'ondas']) HB[k] = [];
  HB.n = HB.dados = 0;
  HB.mio = [];
  HB.vistos = {};
  for (const c of [EST.b, ...EST.riv]) Object.assign(c, { hab: -1, cargas: 0, rul: 0, reb: 0 });
  if (!EST.hab) return;
  // todo va un poco más rápido y más pegado que en rally
  for (const c of [EST.b, ...EST.riv]) {
    if (c.red) continue;
    c.pow *= 1.12;
    if (c.fza) c.fza *= 1.12;
    c.muK *= 1.09;
    c.muA *= 1.09;
  }
  const r = rng((ST.seed || 7) * 31 + 5); // igual para todos los de la sala
  for (let s = START + 90; s < EST.FIN - 60; s += 130) {
    const u = llanoEn(s, 14, 0.03);
    if (!u) continue;
    for (const d of [-2.7, 0, 2.7]) HB.cajas.push({ ...sitio(u, d), off: 0, f: r() * 6 });
    s = u;
  }
  for (let s = START + 150; s < EST.FIN - 120; s += 170) {
    const u = llanoEn(s, 32, 0.016);
    if (!u) continue;
    HB.tiras.push(sitio(u, (r() < 0.5 ? -1 : 1) * (0.9 + r() * 1.2)));
    s = u;
  }
};
const nom = (c) => (c === EST.b ? '' : c.red ? nombre(c.de) : NOMB[EST.riv.indexOf(c)]);
const lejos = (c) => 1 / (1 + (abs(c.s - EST.b.s) / 22) ** 1.6);
const suena = (k, c, v = 1, r = 1) => {
  const q = c === EST.b ? 1 : lejos(c);
  if (q > 0.04) sfx(k, { v: v * q, r, eco: 0.25 });
};
const turbo = (c, t, k = 1) => {
  c.tur = max(c.tur || 0, t);
  c.turK = k;
  suena('soplo', c, 0.8, 0.95 + k * 0.1);
  if (c === EST.b) {
    EST.cSv -= 1.2;
    vibrar(0.5, 130);
  }
};
export const fx = []; // estallidos por dibujar: { x, y, z, k }
/* le dan a un carro. `de`: quién. Devuelve si le afectó o lo paró el escudo */
const trompo = (c, t, v) => {
  c.tro = c.troT = t;
  c.troL = v * (azar() < 0.5 ? 1 : -1);
  c.bd = c.wv = 0;
};
const PESA = { explota: 4, resbala: 3.2, lanza: 3.4 };
export const recibe = (c, que, de, dir) => {
  if (c.red || c.muerto || c.inm > 0 || c.s > EST.FIN) return false;
  if (c.esc > 0) {
    c.esc = 0;
    c.inm = 0.8;
    suena('escudo', c, 0.8, 0.7);
    if (c === EST.b) say('El escudo aguantó', 1);
    return true;
  }
  const mio = c === EST.b;
  c.dcar = 0;
  if (que === 'apaga') {
    c.apa = 2.4;
    c.tur = 0;
    if (mio) sfx('apaga', { v: 0.9 });
  } else {
    c.inm = PESA[que];
    c.tur = c.ima = 0;
    const f = que === 'explota' ? 0.34 : que === 'lanza' ? 0.55 : 0.66;
    c.V.x *= f;
    c.V.z *= f;
    if (que !== 'resbala') c.V.y += que === 'explota' ? 4 : 2.8;
    if (dir) c.V.add(dir);
    trompo(c, que === 'explota' ? 1.25 : 1, que === 'explota' ? 2 : que === 'lanza' ? 1 : 1.5);
    if (mio) {
      EST.shake = max(EST.shake, que === 'resbala' ? 0.2 : 0.55);
      vibrar(1, 320);
    }
    suena('resbala', c, 0.55);
  }
  if (mio && de !== c) say(que === 'apaga' ? '¡Te apagaron!' : que === 'resbala' ? '¡Aceite!' : '¡Te dieron!', 1.1);
  else if (de === EST.b && c !== de) {
    HB.dados++;
    if (que !== 'apaga') say('¡Le diste a ' + nom(c) + '!', 1.2);
  }
  return true;
};
/* un amigo empezó a dar vueltas justo después de algo mío: fui yo */
export const leDi = (c) => {
  if (performance.now() - (HB.mia || -9e9) > 1600) return;
  HB.mia = 0;
  HB.dados++;
  say('¡Le diste a ' + nom(c) + '!', 1.2);
};
const estalla = (x, y, z, de, r, que) => {
  fx.push({ x, y, z, k: que === 'explota' ? 1 : 0.8 });
  const d = Math.hypot(x - EST.b.x, z - EST.b.z);
  sfx('boom', { v: 1.1 / (1 + (d / 24) ** 1.5), eco: 0.5 });
  EST.shake = max(EST.shake, 0.5 / (1 + d / 9));
  for (const c of [EST.b, ...EST.riv]) {
    const dx = c.x - x,
      dz = c.z - z,
      q = Math.hypot(dx, dz);
    if (q > r || c === de || abs(c.y - y) > 4) continue;
    if (c.red && de === EST.b) HB.mia = performance.now();
    const e = 3.5 * (1 - q / r);
    recibe(c, que, de, new T.Vector3((dx / (q || 1)) * e, 0, (dz / (q || 1)) * e));
  }
};
/* ── usar ── `edad`: segundos que tardó en llegar por la red */
const efecto = (c, k, s, d, v, edad = 0) => {
  const h = HAB[k].k;
  if (h === 'turbo') turbo(c, 1.9 - edad);
  else if (h === 'triple') turbo(c, 1.15 - edad, 1.1);
  else if (h === 'escudo') {
    c.esc = 7 - edad;
    suena('escudo', c, 0.8);
  } else if (h === 'iman') {
    c.ima = 3 - edad;
    suena('soplo', c, 0.6, 0.6);
  } else if (h === 'coco') {
    const q = { s: s + 3.6 + v * edad, d: clamp(d, -3.2, 3.2), v, t: 4.6 - edad, de: c, a: 0, n: ++HB.n };
    HB.cocos.push(q);
    suena('tiro', c, 0.8);
  } else if (h === 'aceite') {
    HB.aceites.push({ ...sitio(max(START, s - 3.6), d), t: 28, de: c, n: ++HB.n });
    suena('resbala', c, 0.3, 0.6);
  } else if (h === 'vejiga') {
    HB.ondas.push({ c, t: 0, x: c.x, y: c.y, z: c.z });
    estalla(c.x, c.y + 0.5, c.z, c, 9.5, 'lanza');
    HB.cocos = HB.cocos.filter((q) => abs(q.s - c.s) > 9);
    HB.aceites = HB.aceites.filter((q) => abs(q.s - c.s) > 9);
  } else if (h === 'apagon') {
    suena('apaga', c, 0.5);
    EST.rayo = max(EST.rayo, 0.4);
    for (const q of [EST.b, ...EST.riv]) if (q !== c && q.s > c.s) recibe(q, 'apaga', c);
    if (c === EST.b) say('¡Apagón!', 1);
  }
};
const usar = (c) => {
  if (c.hab < 0 || c.rul > 0 || c.tro > 0 || c.muerto || c.red) return false;
  const k = c.hab;
  if (HAB[k].k === 'triple') {
    if (c.tur > 0.25) return false;
    if (--c.cargas <= 0) c.hab = -1;
  } else c.hab = -1;
  const v = max(c.v, 10) + 21;
  efecto(c, k, c.s, c.d, v);
  if (c === EST.b) {
    EST.b.usos = (EST.b.usos || 0) + 1;
    if (EST.mode === 'amigo') {
      HB.mio.push({ k, s: c.s, d: c.d, v });
    }
  }
  return true;
};
export const usarMia = () => EST.hab && EST.state === 'run' && !EST.panel && usar(EST.b);
/* lo que usó un amigo */
export const usarOtro = (c, h, edad) => {
  if (EST.hab && EST.state === 'run') efecto(c, h.k, h.s, h.d, h.v, clamp(edad, 0, 1));
};
/* ── un rival decide cuándo ── */
const piensa = (q, dt, all) => {
  if (q.hab < 0 || q.rul > 0) return;
  q.habT = (q.habT ?? 1 + azar() * 2.5) - dt;
  if (q.habT > 0) return;
  const k = HAB[q.hab].k,
    viejo = q.habT < -7,
    otro = (a, z) => all.some((o) => o !== q && !o.muerto && o.s - q.s > a && o.s - q.s < z),
    recto = abs(at(K, q.s + 12)) < 0.012 && abs(at(K, q.s + 30)) < 0.02;
  const si =
    k === 'turbo' || k === 'triple' || k === 'iman'
      ? recto
      : k === 'coco'
        ? recto && otro(6, 48)
        : k === 'aceite'
          ? otro(-22, -4)
          : k === 'vejiga'
            ? otro(-7, 7)
            : k === 'apagon'
              ? otro(5, 400)
              : HB.cocos.some((c) => c.de !== q && c.s < q.s && q.s - c.s < 30) || otro(-9, -2);
  if ((si || viejo) && usar(q)) q.habT = q.hab < 0 ? null : 1.2;
};
/* ── en cada cuadro ── */
const baja = (c, k, dt) => {
  if (c[k] > 0) c[k] = max(0, c[k] - dt);
};
let avisa = 0;
export const habTick = (dt, all) => {
  if (!EST.hab || !dt) return;
  avisa -= dt;
  const orden = [...all].sort((a, b) => b.s - a.s);
  for (const c of all) {
    for (const k of ['tur', 'esc', 'ima', 'apa', 'tro', 'inm']) baja(c, k, dt);
    if (c.muerto || c.s > EST.FIN) continue;
    const mio = c === EST.b;
    if (c.ima > 0) {
      const o = orden[orden.indexOf(c) - 1];
      if (!o || o.s - c.s < 7 || o.s - c.s > 160) c.ima = 0;
    }
    // ruleta: un momento de suspenso y sale
    if (c.rul > 0 && (c.rul -= dt) <= 0) {
      c.rul = 0;
      c.hab = sortea(orden.indexOf(c) / max(1, all.length - 1), azar());
      c.cargas = HAB[c.hab].k === 'triple' ? 3 : 1;
      c.habT = null;
      if (mio) sfx('pon', { v: 0.7 });
    }
    for (const q of HB.cajas) {
      if (q.off > 0 || abs(q.s - c.s) > 2.4 || abs(q.d - c.d) > 1.55 || c.y - q.y > 2.4) continue;
      q.off = VUELVE;
      if (mio) sfx('premio', { v: 0.7 });
      fx.push({ x: q.x, y: q.y + 1, z: q.z, k: 0 });
      if (!c.red && c.hab < 0 && !(c.rul > 0)) c.rul = mio ? 0.9 : 0.5;
    }
    if (!c.red && !c.air)
      for (const q of HB.tiras)
        if (abs(q.s - c.s) < 2.6 && abs(q.d - c.d) < 1.35 && !(c.tira > 0)) {
          c.tira = 1.2;
          turbo(c, 0.75, 0.9);
        }
    baja(c, 'tira', dt);
    for (const q of HB.aceites)
      if (!c.air && abs(q.s - c.s) < 2 && abs(q.d - c.d) < 1.5 && !(q.de === c && q.t > 27)) {
        if (c.red && q.de === EST.b) HB.mia = performance.now();
        if (c.red || recibe(c, 'resbala', q.de)) q.t = 0;
      }
    // derrape largo: al enderezar regala un turbito, más fuerte mientras más duró
    if (!c.red) {
      const be = c.vel > 9 && !c.air ? abs(ang(atan2(c.vx, c.vz) - c.h)) : 0;
      if (be > 0.26 && !(c.tro > 0)) c.dcar = min(2.4, (c.dcar || 0) + dt);
      else if (be < 0.13 && c.dcar) {
        if (c.dcar > 0.7) turbo(c, c.dcar > 1.5 ? 0.9 : 0.5, 0.85);
        c.dcar = 0;
      }
      if (!mio) {
        piensa(c, dt, all);
        // sin nada en la mano, va por la piñata que le quede más cerca
        c.lan0 ??= c.lane;
        let z = null;
        if (c.hab < 0 && !(c.rul > 0))
          for (const q of HB.cajas)
            if (!(q.off > 0.4) && q.s > c.s + 4 && q.s < c.s + 42 && (!z || abs(q.d - c.d) < abs(z.d - c.d))) z = q;
        c.lane = z ? clamp(z.d, -2.6, 2.6) : c.lan0;
      }
    }
  }
  for (const q of HB.cajas) baja(q, 'off', dt);
  for (const q of HB.aceites) q.t -= dt;
  HB.aceites = HB.aceites.filter((q) => q.t > 0);
  for (const q of HB.ondas) q.t += dt;
  HB.ondas = HB.ondas.filter((q) => q.t < 0.45);
  for (const q of HB.cocos) {
    q.t -= dt;
    q.a += dt;
    // busca al de adelante, sin pasarse: con un volantazo a tiempo se le escapa
    let o = null;
    for (const c of all) if (c !== q.de && !c.muerto && c.s > q.s - 1 && c.s - q.s < 55 && (!o || c.s < o.s)) o = c;
    if (o) q.d += clamp(o.d - q.d, -2.6 * dt, 2.6 * dt);
    const antes = q.s;
    q.s += q.v * dt;
    Object.assign(q, sitio(min(q.s, EST.N - 4), q.d));
    q.y += 0.42 + abs(sin(q.a * 7)) * 0.35;
    const da = all.find(
      (c) => c !== q.de && !c.muerto && c.s > antes - 2.2 && c.s < q.s + 2.2 && abs(c.d - q.d) < 1.7 && c.y - q.y < 2,
    );
    if (da || q.t <= 0 || q.s > EST.FIN) {
      q.t = 0;
      estalla(q.x, q.y, q.z, q.de, 5.5, 'explota');
    } else if (EST.b !== q.de && q.s < EST.b.s && EST.b.s - q.s < 32 && abs(q.d - EST.b.d) < 2.2 && avisa <= 0) {
      avisa = 1.4;
      sfx('pitido', { v: 0.25, r: 1.5 });
      say('¡Coco detrás!', 0.8);
    }
  }
  HB.cocos = HB.cocos.filter((q) => q.t > 0);
};
/* ── rebufo ── en todas las carreras: detrás de otro y alineado se corta menos aire. Va en cada paso de la física */
export const rebufo = (all) => {
  for (const c of all) {
    if (c.red) continue;
    let r = 0;
    if (c.vel > 14 && !c.air)
      for (const o of all) {
        const ds = o.s - c.s;
        if (o === c || o.muerto || ds < 3.5 || ds > 24 || abs(o.d - c.d) > 1.5 || o.vel < 12) continue;
        r = max(r, 1 - (ds - 3.5) / 20.5);
      }
    c.reb = (c.reb || 0) + (r - (c.reb || 0)) * (r > (c.reb || 0) ? 0.012 : 0.02);
  }
};
