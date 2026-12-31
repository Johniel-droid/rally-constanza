import { pisoEn } from '../pistas/piso.js';
import { B, LZ, VC, VO, VO2, VRo, hora, listo, mezclar, sfx, sua } from './mezcla.js';
import { Mu } from './musica.js';
import { VOL } from '../datos/ajustes.js';
import { MOTOS } from '../datos/vehiculos.js';
import { CAJA, RPS } from '../fisica/base.js';
import { ESC } from '../interfaz/escuela.js';
import { fogatas } from '../mundo/lugares.js';
import { callado } from '../nucleo/callado.js';
import { ESCUELA, EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, abs, clamp, cos, hypot, lerp, max, min, sin, ss } from '../nucleo/mate.js';
import { ST, START, TH, at, chA, obstacles } from '../pistas/pista.js';
import { anim, cam } from '../render/escena.js';
import { flama } from '../render/particulas.js';

export const rev = { rpm: 1000, gas: 0, cut: 0, pop: 0, boost: 0, g: 0 };
const espacio = (x, y, z, o, dt) => {
  const dx = x - cam.position.x,
    dy = y - cam.position.y,
    dz = z - cam.position.z,
    d = hypot(dx, dy, dz),
    e = cam.matrixWorld.elements,
    vr = o.d && dt > 0 ? clamp((o.d - d) / dt, -60, 60) : 0;
  o.vr = abs((o.d || d) - d) > 12 ? 0 : lerp(o.vr || 0, vr, min(1, dt * 9));
  o.d = d;
  return {
    d,
    pan: clamp((dx * e[0] + dy * e[1] + dz * e[2]) / max(d, 2.5), -1, 1) * 0.85,
    dop: clamp(343 / (343 - o.vr * 1.25), 0.76, 1.32),
    vol: 1 / (1 + (d / 8.5) ** 1.9),
    lp: clamp(15000 / (1 + (d / 28) ** 1.4), 700, 14000),
  };
};
const oy = { me: {}, r: [] };
let pasa = 0;
let vivoT = 0;
let rayoT = 6;
/* mezcla en vivo: motor, turbo, caja, ruedas, viento, público y ambiente */
export const sonar = (dt) => {
  if (!listo || !TH) return;
  {
    const q = callado();
    if (q !== sonar.q) {
      sonar.q = q;
      mezclar();
    }
    if (q) {
      Mu.on = false;
      return;
    }
  }
  const esc = ESCUELA.q.on,
    run = EST.state === 'run' || EST.state === 'count',
    rep = EST.state === 'replay',
    juego = run || rep || EST.state === 'done',
    dentro = EST.camM === 2 && run,
    M0 = esc ? ESCUELA.q.m : EST.b.m;
  {
    if (!EST.VRc.length) EST.VRc = EST.VR;
    const mo = EST.VEH && !esc,
      n = mo ? (MOTOS[(rep ? sv.mm : EST.b.mm) || 0].dos ? VO2 : VO) : VC;
    if (EST.VM !== n) {
      EST.VM.set(1200, 0, 0);
      EST.VM = n;
      EST.VR.forEach((q) => q.set(2500, 0, 0));
      EST.VR = mo ? VRo : EST.VRc;
    }
  }
  const MOT = EST.VEH && !esc;
  {
    const gas = esc
        ? ESC.q.gas
        : run
          ? EST.b.gasE * (EST.b.cd > 0 && EST.b.modo !== 'manual' ? 0.1 : 1)
          : rep
            ? EST.b.gasE
            : 0,
      q = rep ? EST.b.rpm : M0 ? M0.we * RPS : 900,
      sue = (EST.b.sue = rev.gas > 0.5 && gas < 0.15 && rev.rpm > (MOT ? 6500 : 3600));
    rev.rpm = lerp(rev.rpm, q, min(1, dt * 30));
    rev.gas = lerp(rev.gas, gas, min(1, dt * 16));
    if (M0 && M0.lim > 0) rev.cut = 0.03;
    rev.cut = max(0, rev.cut - dt);
    if (sue && !rev.s0) {
      if (rev.boost > 0.45) sfx('valvula', { v: 0.55 * rev.boost, eco: 0.2, bus: 'motor' });
      rev.pop = 0.8;
    }
    rev.s0 = sue;
    rev.boost = lerp(rev.boost, gas * ss(1900, 4300, rev.rpm), min(1, dt * (gas > 0.3 ? 2.6 : 7)));
    if (rev.pop > 0) {
      rev.pop -= dt;
      if (!esc && Math.random() < dt * 11 && rev.rpm > 3000) {
        const v = 0.25 + Math.random() * 0.45;
        sfx('pop', { v, r: 0.7 + Math.random() * 0.3, eco: 0.35, bus: 'motor' });
        if (EST.b.P && v > 0.42) flama(EST.b);
      }
    }
    const on = (juego && EST.state !== 'done') || esc || (EST.state === 'done' && !$('hud').hidden),
      vivo = !M0 || M0.on !== false,
      vv = on && vivo ? (rev.cut > 0 ? 0.2 : 0.24 + 0.92 * rev.gas ** 1.1) * (esc ? 0.7 : 1) : 0;
    if (rep) {
      const s = espacio(EST.b.x, EST.b.y + 0.8, EST.b.z, oy.me, dt);
      EST.VM.set(max(700, rev.rpm), rev.gas, vv * 2 * s.vol, s.pan, s.dop, s.lp);
    } else {
      oy.me.d = 0;
      EST.VM.set(
        max(500, rev.rpm),
        clamp(rev.gas * 1.4, 0, 1),
        vv,
        0,
        1,
        dentro ? 1300 + 3600 * rev.gas : 2300 + 9000 * rev.gas,
      );
    }
    const u = on && vivo && !rep && !MOT ? 1 : 0;
    sua(LZ.silba.g, u * rev.boost ** 2 * 0.13, 0.06);
    LZ.silba.r.setTargetAtTime(0.35 + (rev.rpm / 6200) * (0.5 + 0.5 * rev.boost), hora(), 0.08);
    const om = esc ? ESC.q.m.om : M0 ? M0.om : 0,
      gg = M0 ? M0.g : 0;
    sua(LZ.engrane.g, u * (gg ? 0.03 + 0.1 * rev.gas : 0.0) * min(1, abs(om) / 30) * (dentro ? 1.4 : 1), 0.05);
    LZ.engrane.r.setTargetAtTime(clamp(abs(om * CAJA[gg + 1]) / 330, 0.05, 3.2), hora(), 0.03);
  }
  // rivales: los más cercanos, con distancia, lado y efecto Doppler
  {
    const L = juego ? EST.riv.map((q, i) => ({ q, o: (oy.r[i] = oy.r[i] || {}), i })) : [];
    L.forEach((l) => (l.s = espacio(l.q.x, l.q.y + 0.8, l.q.z, l.o, dt)));
    L.sort((x, y) => x.s.d - y.s.d);
    EST.VR.forEach((m, k) => {
      const l = L[k];
      if (!l) {
        m.set(2500, 0, 0);
        return;
      }
      m.set(
        clamp((l.q.rpm || 3000) * (1 + (l.i - 2) * 0.02), 900, MOT ? 11600 : 7700),
        l.q.gasE || 0.6,
        l.s.d < 120 ? 1.2 * l.s.vol : 0,
        l.s.pan,
        l.s.dop,
        l.s.lp,
      );
    });
  }
  // lo que pasa zumbando a los lados: árboles, pacas, arcos
  if (run && EST.b.vel > 10) {
    pasa = max(0, pasa - dt);
    const s0 = rev.s || EST.b.s;
    if (EST.b.s > s0 && EST.b.s - s0 < 4)
      for (const o of obstacles)
        if (o.s > s0 && o.s <= EST.b.s && pasa <= 0) {
          const l = -(o.x - EST.b.x) * cos(EST.b.h) + (o.z - EST.b.z) * sin(EST.b.h);
          if (abs(l) < 15) {
            pasa = 0.06;
            sfx('giro', {
              v: min(0.8, EST.b.vel * 0.03 * (5 / max(3.5, abs(l)))),
              r: 1.1 + Math.random() * 0.6 + EST.b.vel * 0.012,
              pan: clamp(l / 6, -1, 1),
              eco: 0.1,
            });
          }
        }
  }
  rev.s = EST.b.s;
  const suelo = juego && !EST.b.air,
    sp = rep ? 1 / (1 + (oy.me.d || 9) / 9) : 1,
    pj = pisoEn(EST.b.s, EST.b.d),
    liso = !!pj.asf,
    mj = liso
      ? 0.22
      : pj.n === 'grava'
        ? 1.35
        : pj.n === 'barro' || pj.n === 'arena'
          ? 0.65
          : pj.n === 'escarcha'
            ? 1.15
            : 1,
    ve = EST.b.vel || 0,
    am2 = suelo ? at(chA, EST.b.s) * min(1, ve / 15) : 0,
    sl = EST.b.slip || 0;
  sua(LZ.grava.g, suelo ? ((0.08 + min(0.95, ve * 0.021)) * mj + am2 * 3) * (ve > 1 ? 1 : 0) * sp : 0, 0.03);
  LZ.grava.r.setTargetAtTime(0.5 + ve * 0.034, hora(), 0.05);
  sua(LZ.derrape.g, suelo && !liso && sl > 1 && ve > 2 ? min(0.95, sl * 0.13 + (EST.b.mn || 0) * 0.5) * sp : 0, 0.04);
  sua(LZ.chilla.g, suelo && liso && !pj.hum && sl > 0.8 && ve > 3 ? min(0.7, (sl - 0.5) * 0.2) * sp : 0, 0.04);
  LZ.chilla.r.setTargetAtTime(0.8 + min(0.4, ve * 0.01), hora(), 0.08);
  sua(
    LZ.rugido.g,
    juego && (EST.b.chispa > 0.05 || EST.b.raspa > 0.4) ? 0.6 * max(EST.b.chispa || 0, min(1, EST.b.raspa || 0)) : 0,
    0.03,
  );
  sua(LZ.viento.g, run ? min(1, (ve / 33) ** 1.8 * 0.55 * (EST.b.air ? 1.5 : 1) * (dentro ? 0.8 : 1)) : 0, 0.12);
  LZ.viento.r.setTargetAtTime(0.65 + ve * 0.03, hora(), 0.1);
  // ambiente de cada tramo
  const tm = ST.tema,
    cal = esc ? 0.3 : run ? 0.6 : 1;
  sua(
    LZ.brisa.g,
    ({
      tierra: 0.2,
      arena: 0.62,
      lodo: 0.2,
      escarcha: 0.5,
      asfalto: 0.3,
      coco: 0.45,
      costa: 0.5,
      ciudad: 0.16,
      estadio: 0.1,
    }[tm] ?? 0.3) *
      cal *
      (0.75 + 0.35 * sin(anim.value * 0.37) + 0.2 * sin(anim.value * 0.9)),
    0.4,
  );
  sua(LZ.lluvia.g, tm === 'lodo' ? 0.75 * cal : 0, 0.4);
  sua(LZ.grillos.g, tm === 'escarcha' && EST.state !== 'run' && !esc ? 0.07 : 0, 0.4);
  {
    let d = 99;
    for (const f of fogatas) d = min(d, hypot(f.x - cam.position.x, f.z - cam.position.z));
    sua(LZ.fuego.g, tm === 'escarcha' ? 0.8 * (1 - ss(4, 26, d)) : 0, 0.1);
  }
  if ((vivoT -= dt) <= 0) {
    vivoT = (run ? 1.6 : 0.7) + Math.random() * 2.4;
    const p = Math.random() * 1.8 - 0.9,
      o = { v: 0.1 + Math.random() * 0.16, pan: p, r: 0.85 + Math.random() * 0.35, bus: 'ambiente', eco: 0.4 };
    if (/^(tierra|asfalto|coco|costa|cana|roja|ciudad)$/.test(tm)) sfx(Math.random() < 0.5 ? 'ave1' : 'ave2', o);
    else if (tm === 'lodo')
      for (let i = 0, n = (1 + Math.random() * 3) | 0; i < n; i++) sfx('coqui', { ...o, t: i * 0.55, v: o.v * 1.2 });
  }
  if (tm === 'lodo' && (rayoT -= dt) <= 0) {
    rayoT = 11 + Math.random() * 16;
    EST.rayo = 0.42;
    sfx('trueno', {
      v: 0.5 + Math.random() * 0.4,
      t: 0.5 + Math.random() * 1.4,
      pan: Math.random() - 0.5,
      r: 0.85 + Math.random() * 0.25,
      bus: 'ambiente',
      eco: 0.4,
    });
  }
  // público: crece cerca de las zonas y con lo que haces
  let z = 99;
  if (!esc && (juego || EST.state === 'menu')) {
    for (const l of EST.lips) z = min(z, abs(l.s - EST.b.s));
    z = min(z, abs(START - EST.b.s), abs(EST.FIN - EST.b.s));
  }
  const cer = 1 - ss(9, 62, z);
  EST.animo = max(0, EST.animo - dt * 0.45);
  if ((EST.b.air || sl > 4) && cer > 0.2 && juego) EST.animo = min(1, EST.animo + dt * 1.4);
  const pb = EST.state === 'menu' ? 0.05 * cer : cer * (0.3 + 1.1 * EST.animo) + (EST.state === 'done' ? 0.6 : 0);
  LZ.pub.forEach((l, i) => {
    sua(l.g, pb * (0.85 + 0.2 * sin(anim.value * 1.7 + i * 2)), 0.18);
    l.r.setTargetAtTime((i ? 1.07 : 0.96) * (1 + 0.13 * EST.animo), hora(), 0.2);
  });
  // música según la intensidad; en la escuela se apaga para oír el motor
  Mu.on = VOL.musica > 0.01 && !esc;
  const recta = run && EST.b.s > EST.FIN - 190;
  sua(
    B.mus2.gain,
    esc ? 0 : EST.state === 'run' || EST.state === 'count' ? (recta ? 0.85 : 0.3) : EST.state === 'pause' ? 0.5 : 1,
    0.4,
  );
  const I =
    EST.state === 'menu'
      ? 0.3
      : EST.state === 'pause'
        ? 0.05
        : EST.state === 'count'
          ? 0.2
          : EST.state === 'done'
            ? 0.6
            : clamp(0.4 + (EST.b.s / EST.FIN) * 0.35 + (EST.mode === 'race' && EST.order < 3 ? 0.15 : 0), 0, 1);
  Mu.int = lerp(Mu.int, I, min(1, dt * 1.5));
  sua(B.mf.frequency, EST.state === 'pause' ? 500 : EST.state === 'menu' ? 5200 : EST.b.crash > 0 ? 700 : 16000, 0.12);
};
