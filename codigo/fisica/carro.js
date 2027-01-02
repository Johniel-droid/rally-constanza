import * as T from 'three';
import {
  AUTO,
  CAJA,
  CGY,
  DT,
  EY,
  FT,
  PC,
  PH,
  RPS,
  RR,
  RU,
  SUSP,
  TT,
  VMAX,
  _v,
  danar,
  empuje,
  espejo,
  fw,
  guiar,
  impulso,
  invI,
  lf,
  qa,
  suelo,
  tren,
  up,
  vA,
  vB,
  vC,
  vD,
  vE,
  vF,
  vN,
} from './base.js';
import { EST } from '../nucleo/estado.js';
import { PI, abs, atan2, clamp, cos, exp, floor, hypot, lerp, max, min, rr, sin, ss, sq, vn } from '../nucleo/mate.js';
import { H, K, ST, TH, at, hole, near, obstacles, riel, terr } from '../pistas/pista.js';
import { agarre, rinde } from '../pistas/piso.js';

const PS = [{}, {}, {}, {}]; // el piso bajo cada rueda
const PM = {}; // y el promedio de las cuatro

export function cambiar_(c, dg) {
  const g = c.m.g + dg;
  if (g < -1 || g > 5 || c.cd > 0) return false;
  if (c.modo === 'manual' && c.emb < 0.55) {
    const obj = c.m.om * CAJA[g + 1] * (c.rel || 1) * RPS,
      ok = g === 0 || (c.m.g !== -1 && g > 0 && abs(obj - c.rpm) < 350 && c.v > 3);
    if (!ok) {
      c.ev2 = 'rasca';
      return false;
    }
  } // sin embrague solo entra si las rpm coinciden
  if (c.modo !== 'manual' && g > 0 && dg < 0 && (c.v * (c.rel || 1)) / VMAX(g) > 1.06) {
    c.ev2 = 'pasada';
    return false;
  }
  c.m.g = g;
  c.cd = c.modo === 'manual' ? 0.05 : 0.14;
  c.ev2 = dg > 0 ? 'sube' : 'baja';
  return true;
}
export function step(c, inp) {
  c.ev = null;
  if (c.muerto) inp = { steer: c.dn.dir * 4, gas: 0, brake: 0.3 };
  else if (c.tro > 0) inp = { steer: 0, gas: 0, brake: 0.25 }; // dando vueltas: nadie lo gobierna
  const m = AUTO.masa;
  fw.set(0, 0, 1).applyQuaternion(c.Q);
  up.set(0, 1, 0).applyQuaternion(c.Q);
  lf.set(1, 0, 0).applyQuaternion(c.Q);
  const vl = c.V.dot(fw),
    vt = c.V.dot(lf),
    sp = c.V.length();
  c.st = (c.st || 0) + ((+inp.steer || 0) - (c.st || 0)) * (1 - exp(-DT * 22));
  c.acc = (c.acc || 0) + (clamp((vl - (c.vl0 ?? vl)) / DT, -18, 14) - (c.acc || 0)) * (1 - exp(-DT * 7));
  c.vl0 = vl;
  c.gT2 = min(1, (c.gT2 == null ? 1 : c.gT2) + DT / 0.7);
  const w = c.muerto || inp.quieto ? 0 : ss(2.5, 6.5, (c.mn || 0) > 0.03 && vl > -3 ? max(vl, sp) : vl) * c.gT2; // cuánto manda el modelo de derrape (abajo)
  let gas = +inp.gas || 0,
    fr = +inp.brake || 0;
  // ── caja y embrague
  c.cd = max(0, c.cd - DT);
  const tur = c.tur > 0 ? c.turK || 1 : 0, // turbo de habilidad
    rl = (c.rlx =
      (c.rlx || c.rel || 1) +
      ((c.rel || 1) * (1 - 0.2 * tur - 0.05 * (c.reb || 0)) - (c.rlx || c.rel || 1)) *
        (1 - exp(-DT * (tur ? 9 : 1.4)))), // con turbo o rebufo estira la marcha
    rin = abs((vl / RR) * CAJA[c.m.g + 1]) * RPS * rl;
  if (c.modo !== 'manual') {
    if (!inp.quieto) {
      if (c.rev) {
        if (gas > 0.1 && vl > -1.5) {
          c.rev = false;
          c.m.g = 1;
        } else {
          const q = gas;
          gas = fr;
          fr = q;
        }
      } else if (!c.muerto && fr > 0.5 && vl < 0.6 && sp < 1) {
        c.revT = (c.revT || 0) + DT;
        if (c.revT > 0.35) {
          c.rev = true;
          c.m.g = -1;
        }
      } else c.revT = 0;
      if (!c.rev && c.m.g < 1) c.m.g = 1;
    } else c.m.g = 0;
    if (c.modo === 'auto' && !c.rev && c.m.g > 0 && c.cd <= 0) {
      const v = max(0, vl),
        g = c.m.g,
        r = (v / RR) * CAJA[g + 1] * RPS * rl,
        sube = 5200 + 1500 * gas,
        baja = g > 1 ? (v / RR) * CAJA[g] * RPS * rl : 9999;
      c.esp = max(0, (c.esp || 0) - DT);
      if (g < 5 && (r > sube || (c.rpm > 7300 && r > 4900 && !c.air)) && c.esp <= 0) {
        cambiar_(c, 1);
        c.esp = 0.45;
      } else if (g > 1 && baja < (gas > 0.5 ? 5300 : 3900) && c.esp <= 0) {
        cambiar_(c, -1);
        c.esp = 0.3;
      }
    }
    const lento = rin < 1900 ? clamp(1 - (c.rpm - 1100) / (gas > 0.1 ? 2500 : 900), gas > 0.05 ? 0 : 0.75, 1) : 0;
    c.emb = inp.quieto ? 1 : c.cd > 0 ? 1 : lento;
    if (!c.m.on) {
      c.m.on = true;
      c.m.we = 100;
    }
  } else if (inp.pal) {
    /* palanca del celular: mientras se arrastra, el embrague va pisado y las vueltas pasan de lo que llevaba el motor a lo
       que pide la marcha nueva, y se devuelven; soltarla justo ahí empalma sin tirón */
    const p = inp.pal,
      R = p.g > 0 ? (max(0, vl) / RR) * CAJA[p.g + 1] * RPS * rl : 0;
    if (!c.m.on) {
      c.m.on = true;
      c.m.we = 105;
      c.ev2 = 'arranca';
    }
    if (p.on) {
      if (c.sinG !== p.g) {
        if (c.sinG == null) c.sinD = c.m.g;
        c.sinG = p.g;
        c.sinT = 0;
        c.sin0 = c.rpm;
      }
      c.sinT += DT;
      c.m.g = 0;
      c.emb = 1;
      gas = 0;
      const A = c.sin0 - R,
        am = (A < 0 ? -1 : 1) * max(1300, min(2600, abs(A)));
      // arranca de las vueltas que llevaba y, pasado el primer cruce, queda yendo y viniendo sobre lo verde
      c.m.we = clamp(R + (c.sinT < 0.38 ? A : am) * cos((c.sinT * PI) / 0.76), 1000, 7600) / RPS;
    } else if (c.sinG != null) {
      const d = c.rpm - R,
        sube = c.sinG > c.sinD;
      c.m.g = c.sinG;
      c.cd = 0.04;
      c.ev2 = sube ? 'sube' : 'baja';
      if (c.sinG > 0 && R > 1500) {
        c.sinR = abs(d) < p.w ? 'perfecto' : abs(d) < p.w + 620 ? 'bueno' : c.sinT < 0.38 ? 'pronto' : 'tarde';
        [c.sinE, c.sinK] = c.sinR === 'perfecto' ? [1.1, 1.2] : c.sinR === 'bueno' ? [0, 1] : [0.45, 0.6];
        if (c.sinR === 'perfecto') c.m.we = R / RPS; // empalmado
      }
      c.sinG = null;
    } else if (c.m.g === 0) c.m.g = 1;
    if (!p.on) {
      // el embrague se suelta solo, y a poca velocidad patina para no calarse
      const lento = rin < 1900 ? clamp(1 - (c.rpm - 1100) / (gas > 0.1 ? 2500 : 900), gas > 0.05 ? 0 : 0.75, 1) : 0;
      c.emb = inp.quieto || c.cd > 0 ? 1 : max(lento, c.emb - DT * 14);
    }
  } else {
    const q = clamp(+inp.emb || 0, 0, 1);
    c.emb = c.emb < q ? min(q, c.emb + DT * 9) : max(q, c.emb - DT * (inp.embA ? 20 : 2.1));
    if (!c.m.on) {
      c.arr = c.emb > 0.7 || c.m.g === 0 ? (c.arr || 0) + DT : 0;
      if (c.arr > 0.55) {
        c.m.on = true;
        c.m.we = 105;
        c.arr = 0;
        c.ev2 = 'arranca';
      }
    }
  }
  if (c.muerto) {
    c.m.on = false;
    c.m.we *= 0.97;
    c.m.g = 0;
    c.emb = 1;
  }
  c.gasE = gas;
  const agi = c.agi || 1,
    pot =
      empuje(c, gas, DT) * (c.lim || 1) * (1 - 0.6 * c.dn.motor) * (c.apa > 0 ? 0.12 : 1) * (c.sinE > 0 ? c.sinK : 1);
  c.sinE = max(0, (c.sinE || 0) - DT);
  // ── altura del suelo bajo cada rueda y normal del plano
  let ny = 0;
  const gy = c._g || (c._g = [0, 0, 0, 0]),
    gd = c._d || (c._d = [0, 0, 0, 0]),
    rw = c._r || (c._r = RU.map(_v));
  let gi = c.i;
  for (let i = 0; i < 4; i++) {
    const r = rw[i].set(...RU[i]).applyQuaternion(c.Q),
      g = suelo(c.P.x + r.x, c.P.z + r.z, gi);
    gy[i] = g.y;
    gd[i] = g.d;
    agarre(g.s, g.d, PS[i]);
  }
  for (const k in PS[0]) PM[k] = (PS[0][k] + PS[1][k] + PS[2][k] + PS[3][k]) / 4;
  const hx = sin(c.h),
    hz = cos(c.h),
    sf = clamp((gy[0] + gy[1] - gy[2] - gy[3]) / 5, -0.9, 0.9),
    sl = clamp((gy[0] + gy[2] - gy[1] - gy[3]) / 3.04, -0.9, 0.9);
  vN.set(-hx * sf - hz * sl, 1, -hz * sf + hx * sl).normalize();
  // ── suspensión
  const N4 = [0, 0, 0, 0];
  let tot = 0,
    suel = 0;
  for (let i = 0; i < 4; i++) {
    const len = (c.P.y + rw[i].y - gy[i]) / max(0.35, up.y),
      co = up.y > 0.15 ? SUSP - len : 0,
      pr = c.sus[i];
    if (co > 0) {
      let n = AUTO.muelle * co + AUTO.amort * clamp((co - pr) / DT, -4, 4);
      if (co > 0.22) n += 110000 * (co - 0.22);
      N4[i] = c.llanta && c.llanta[i] === 2 ? 0 : clamp(n, 0, 42000);
    }
    c.sus[i] = clamp(co, -0.12, 0.34);
  }
  for (const [a, z] of [
    [0, 1],
    [2, 3],
  ]) {
    const q = (max(0, c.sus[a]) - max(0, c.sus[z])) * AUTO.barra;
    if (N4[a] > 0) N4[a] = max(0, N4[a] + q);
    if (N4[z] > 0) N4[z] = max(0, N4[z] - q);
  }
  for (const n of N4) {
    tot += n;
    if (n > 0) suel++;
  }
  // ── dirección: gira menos a alta velocidad y contravolantea un poco sola
  const be = sp > 4 && vl > 2 ? atan2(vt, vl) : 0,
    dmx = AUTO.giroMax / (1 + max(0, vl) * 0.036),
    obj = clamp(-c.st * dmx + clamp(be, -0.55, 0.55) * 0.62 * ss(4, 11, vl) + c.dn.dir * 0.5, -0.6, 0.6);
  c.giro += clamp(obj - c.giro, -7 * agi * DT, 7 * agi * DT);
  // ── ruedas motrices (4x4): el par del motor contra el agarre
  const rin4 = rinde(c, PM),
    pk = (1.3 + 0.085 * sp) * PM.pk,
    mu = PM.lat * rin4, // agarre para doblar
    mul = PM.lon * rin4, // y para acelerar y frenar
    curva = (q) => (q < 1 ? sin((q * PI) / 2) : 0.85 + 0.15 * exp(-(q - 1) * 0.9)),
    frn = c.fren || 1,
    abp = fr * AUTO.freno * 1.55 * frn;
  const cargaR = (om) => {
    const s0 = om * RR - vl,
      q = hypot(s0, vt * 0.6) / pk,
      F = q > 1e-4 ? (tot * mul * curva(q) * s0 * (s0 < 0 && fr > 0.05 ? frn : 1)) / (q * pk) : 0;
    return F * RR + clamp(om * 40, -1, 1) * (abp + (inp.mano ? 500 : 0) + tot * 0.004);
  };
  if (inp.quieto) {
    c.m.om = 0;
    tren(c.m, gas, 1, DT, 1e9, () => 0);
  } else tren(c.m, gas, c.emb, DT, 9, cargaR, pot, rl);
  if (c.m.calo) c.ev2 = 'calado';
  if (fr > 0.3 && sp > 3 && c.m.om * RR < vl * 0.72 && vl > 0) c.m.om = (vl * 0.72) / RR;
  // ── fuerzas de cada rueda
  FT.set(0, -9.81 * m, 0);
  TT.set(0, 0, 0);
  let slip = 0,
    dseg = 0,
    am = 0,
    na = 0;
  {
    // diferenciales: el eje reparte según la velocidad media de las ruedas
    for (let i = 0; i < 4; i++)
      if (N4[i] > 0) {
        vC.copy(rw[i]).addScaledVector(up, -(SUSP - c.sus[i]) * 0.66);
        vD.copy(c.A).cross(vC).add(c.V);
        const q = i < 2 ? c.giro : 0;
        am += vD.dot(fw) * cos(q) + vD.dot(lf) * sin(q);
        na++;
      }
    am = na ? am / na : 0;
  }
  for (let i = 0; i < 4; i++) {
    const n = N4[i];
    c.cont[i] = n > 0 ? 1 : 0;
    const del = i < 2,
      om = !del && inp.mano && (sp > 7 || vl < 1 || (gas < 0.1 && abs(c.st) < 0.2)) ? 0 : c.m.om;
    c.ry[i] += om * DT;
    if (n <= 0) continue;
    const de = del ? c.giro : 0,
      cd = cos(de),
      sd = sin(de);
    vA.copy(fw).multiplyScalar(cd).addScaledVector(lf, sd);
    vA.addScaledVector(vN, -vA.dot(vN)).normalize();
    vB.copy(vN).cross(vA); // vB apunta a la izquierda
    vC.copy(rw[i]).addScaledVector(up, -(SUSP - c.sus[i]) * 0.66);
    vD.copy(c.A).cross(vC).add(c.V);
    const a = vD.dot(vA),
      l = vD.dot(vB),
      sx = om * RR - (om === 0 ? a : lerp(a, am, 0.85)),
      sy = -l,
      q = hypot(sx, sy * (1 - w * 0.75)) / pk,
      g = PS[i].lat * rinde(c, PS[i]) * (del ? 1.04 : 1) * (c.llanta && c.llanta[i] ? 0.45 : 1),
      F = q > 1e-4 ? (n * g * curva(q)) / (q * pk) : 0;
    vE.copy(vA)
      .multiplyScalar((F * sx * PS[i].lon * (sx < 0 && fr > 0.05 ? frn : 1)) / PS[i].lat)
      .addScaledVector(vB, F * sy * (1 - w))
      .addScaledVector(vN, n);
    if (inp.quieto) vE.set(0, n, 0);
    FT.add(vE);
    TT.add(vF.copy(vC).cross(vE));
    slip = max(slip, hypot(sx * 0.7, sy) - 1.1);
    if (abs(gd[i]) > 4.8 && ST.seed !== -1) dseg += 0.25;
  }
  c.slip = max(0, slip);
  c.N4 = N4;
  /* DERRAPE CONTROLADO. El volante pide dos cosas: cuánto dobla la trayectoria y cuánto se atraviesa el carro.
     La trompa busca ese ángulo de forma progresiva, lo sostiene mientras giras y se alinea sola al soltar. */
  /* FRENO DE MANO: suelta la cola al instante, el carro se cruza y la trayectoria se cierra. Al soltarlo, el derrape sigue vivo
     mientras das gas y el motor te saca de la curva. mn va de 0 a 1 y dice cuánto manda. */
  {
    const tira = inp.mano && suel >= 2 && vl > 3;
    if (tira && !c.mnA && vl > 5) {
      const q = abs(c.st) > 0.15 ? -c.st : 0;
      c.A.addScaledVector(up, clamp(q * 1.5, -1.5, 1.5));
      c.ev2 = c.ev2 || 'mano';
    }
    c.mnA = tira;
    c.mn = c.mn || 0;
    c.mn = tira ? c.mn + (1 - c.mn) * (1 - exp(-DT * 15)) : c.mn * exp(-DT / (gas > 0.3 ? 0.62 : 0.26));
    if (c.mn < 0.004) c.mn = 0;
  }
  const mn = c.mn;
  if (suel >= 2 && w > 0) {
    let L0 = -c.st;
    if (inp.mano && abs(L0) < 0.2 && c.guia) {
      const kk = at(K, c.s + 5 + sp * 0.4);
      if (abs(kk) > 0.014) L0 = Math.sign(kk) * 0.85;
    }
    const L = guiar(c, L0, sp, 9.81 * mu, inp) + c.dn.dir * 1.2,
      B = -clamp(atan2(vt, vl), -1.4, 1.4),
      suelto = 1 - PM.asf; // todo esto se nota en lo suelto; el asfalto perdona menos y se cruza poco
    /* EL PESO SE MUEVE. Al frenar o soltar cae sobre las ruedas de adelante: la trompa muerde y la cola se aligera.
       Con gas se va para atrás: si todavía vas derecho, la trompa se abre; si ya vas cruzado, empuja la cola. */
    c.tra = (c.tra || 0) + (clamp(-c.acc / 8, -1, 1) - (c.tra || 0)) * (1 - exp(-DT * 9));
    const nariz = max(0, c.tra),
      cola = max(0, -c.tra) * gas;
    /* PÉNDULO. Un toque hacia afuera antes de la curva carga el carro; al cambiar de lado, el rebote lo cruza más */
    {
      const v = (L - (c.Lv ?? L)) / DT;
      c.Lv = L;
      if (sp > 9 && L * B < 0 && abs(B) > 0.07 && v * L > 0) c.pen2 = max(c.pen2 || 0, min(1, abs(B) * 3.4));
      c.pen2 = (c.pen2 || 0) * exp(-DT / 0.55);
    }
    const // el suelo no agarra igual en todas partes: piedra suelta, barrido, sombra húmeda
      parche = 1 + suelto * 0.075 * (vn(c.s * 0.16, 11 + c.d * 0.6) - 0.5) * 2,
      G9 = 9.81 * mu * parche * (c.llanta ? 0.65 : 1),
      fre = fr > 0.3 && vl > 8 ? 1 : 0,
      bd = clamp(
        L *
          PM.der *
          (c.der || 1) *
          ss(6, 17, sp) *
          (0.6 + 0.4 * gas + 0.35 * fre + suelto * (0.3 * nariz + 0.55 * (c.pen2 || 0))) +
          L * 0.74 * (c.der || 1) * mn * ss(3.5, 8, sp),
        -0.85 - 0.2 * mn,
        0.85 + 0.2 * mn,
      );
    c.bd = (c.bd || 0) + (bd - (c.bd || 0)) * (1 - exp(-DT * (9 + 8 * mn) * agi));
    const tope =
        (G9 *
          (1 +
            0.1 * fre * (1 - gas) +
            0.06 * nariz * suelto -
            0.09 * cola * suelto * (1 - min(1, abs(B) * 5)) +
            0.42 * mn * min(1, abs(B) * 1.7))) /
        max(sp, 4),
      Lc = L * (1.12 - 0.12 * min(1, abs(L))),
      de = (B - c.bd) * ((B - c.bd) * L < 0 ? 0.15 : 1), // al entrar en curva la trayectoria responde ya, sin esperar a que la trompa llegue
      // en barro y arena la trompa busca sola la huella
      men = PM.ser * (vn(c.s * 0.11, 5 + (c.lane || 0) * 3) - 0.5) * 2 * ss(5, 14, sp) * (0.55 + 0.45 * gas),
      wd = clamp(Lc * min(sp / (7.2 - 3 * mn), tope * 1.03) + 2.3 * de + men, -tope * 1.08, tope * 1.08);
    c.wv = (c.wv || 0) + (wd - (c.wv || 0)) * (1 - exp(-DT * 15 * agi * agi));
    vA.copy(c.V).addScaledVector(vN, -c.V.dot(vN)).normalize();
    vB.copy(vN).cross(vA);
    const car = min(1, tot / (m * 7));
    {
      const Fx = FT.dot(fw),
        r = min(1, abs(c.wv) / tope);
      if (Fx > 0) FT.addScaledVector(fw, Fx * (-0.5 * r * r * (1 - mn) + 0.22 * mn * (inp.mano ? 0 : 1)) * w);
    } // lo que la goma gasta doblando no lo tiene para empujar
    vE.copy(vB).multiplyScalar(m * sp * c.wv * w * car);
    FT.add(vE);
    TT.add(vF.copy(up).multiplyScalar(-0.4).cross(vE));
    FT.addScaledVector(
      vA,
      -m * w * car * min(7, abs(B) * (inp.mano ? 2.6 : 2.3 - 1.3 * mn) + (inp.mano ? 1.1 * ss(5, 11, sp) : 0)),
    );
    const wy = c.wv + 5.4 * (c.bd - B) * (mn > 0.05 && abs(B) > 1.05 && (c.bd - B) * B < 0 ? 1.8 : 1);
    TT.addScaledVector(up, (clamp(wy, -2.6 - 1.7 * mn, 2.6 + 1.7 * mn) - c.A.dot(up)) * AUTO.inercia[1] * 20 * w * car);
  }
  // banco de nieve: blando, frena y devuelve el carro al camino. Se puede usar para apoyarse, sin abusar
  if (TH.nev && suel && abs(c.d) > 4.5 && abs(c.d) < 7.5) {
    const hn = min(1, (abs(c.d) - 4.5) / 1.1),
      hc = at(H, c.s),
      e = c.d > 0 ? 1 : -1,
      va = (-c.V.x * cos(hc) + c.V.z * sin(hc)) * e; // hacia afuera, positivo
    vE.set(cos(hc) * e, 0, -sin(hc) * e);
    FT.addScaledVector(vE, m * hn * (5.5 + 3.2 * max(0, va)));
    FT.addScaledVector(c.V, -m * 0.42 * hn);
    if (hn > 0.25 && sp > 7) c.banco = 1;
  }
  // resistencia del aire, yerba y agua
  const ag = at(hole, c.s) > 0.12 && suel ? 1 : 0;
  FT.addScaledVector(c.V, -((1.15 / (c.mas || 1)) * sp + (gas < 0.08 && suel ? 46 : 0) + dseg * 40 + ag * 420));
  if (suel && sp > 0.3) FT.addScaledVector(c.V, (-PM.rod * m * 9.81 * (suel / 4) * min(1, sp / 3)) / sp); // el suelo blando frena solo
  // rebufo: detrás de otro el aire ya va abierto. Turbo: empuja parejo y se apaga cerca de 190 km/h
  if (c.reb > 0.01 && suel) FT.addScaledVector(fw, m * 1.7 * c.reb * ss(12, 24, sp));
  if (tur && suel && vl > -2) FT.addScaledVector(fw, m * 10.5 * tur * (1 - ss(44, 53, sp)));
  if (c.ima > 0 && suel) FT.addScaledVector(fw, m * 6 * (1 - ss(46, 54, sp)));
  if (c.apa > 0) FT.addScaledVector(c.V, -m * 0.22);
  if (c.lan > 0) {
    // los primeros instantes dependen de cómo se salió
    c.lan -= DT;
    const Fx = FT.dot(fw);
    if (Fx > 0 && vl < 24) FT.addScaledVector(fw, Fx * (c.lanK - 1));
  }
  c.piso = PM.lat;
  if (ag && !c.ag && sp > 5) c.ev = 'agua';
  c.ag = ag;
  // ayudas: estabilidad en el suelo, y que no quede dando vueltas en el aire
  if (suel >= 2) {
    const des =
      -c.st * min(max(vl, 0) / 4.6, (10.4 * mu) / max(vl, 5)) * (inp.mano ? 1.15 : 1) * (gas < 0.1 && vl > 9 ? 1.1 : 1);
    TT.addScaledVector(
      up,
      (des - c.A.dot(up)) *
        AUTO.inercia[1] *
        5.2 *
        AUTO.ayuda *
        ss(1.5, 6, vl) *
        (inp.mano ? 0.9 : 1) *
        (c.llanta ? 0.5 : 1) *
        (1 - w),
    );
    TT.addScaledVector(fw, -c.A.dot(fw) * 900).addScaledVector(lf, -c.A.dot(lf) * 1500);
  } else if (suel === 0 && up.y > 0.3) TT.add(vA.copy(up).cross(EY).multiplyScalar(2600)).addScaledVector(c.A, -420);
  if (up.y > 0.35 && up.y < 0.94 && suel) TT.addScaledVector(vA.copy(up).cross(vN), 11000 * AUTO.ayuda); // cuesta más volcarse
  // ── integrar
  c.V.addScaledVector(FT, DT / m);
  c.A.add(invI(c, vA.copy(TT)).multiplyScalar(DT));
  c.A.multiplyScalar(exp(-0.35 * DT));
  const wl = c.A.length();
  if (wl > 9) c.A.multiplyScalar(9 / wl);
  if (
    inp.quieto ||
    (c.muerto && sp < 0.7 && suel > 1) ||
    (c.modo === 'manual' && sp < 1.2 && suel > 2 && (c.m.g === 0 || (c.m.g === 1 && c.emb > 0.6)))
  ) {
    c.V.x = c.V.z = 0;
    c.A.y = 0;
  } // parado no rueda cuesta abajo
  c.P.addScaledVector(c.V, DT);
  const an = wl * DT;
  if (an > 1e-7) c.Q.premultiply(qa.setFromAxisAngle(vA.copy(c.A).normalize(), min(wl, 9) * DT)).normalize();
  const n0 = near(c.P.x, c.P.z, c.i, 16);
  c.i = n0.i;
  c.s = n0.s;
  c.d = n0.d;
  // ── choques: chapa contra el suelo
  let raspa = 0;
  for (const p of PC) {
    vA.set(...p).applyQuaternion(c.Q);
    const wx = c.P.x + vA.x,
      wz = c.P.z + vA.z,
      wy = c.P.y + vA.y;
    if (wy > c.P.y + 0.1 && up.y > 0.6) continue;
    const g = near(wx, wz, c.i, 10),
      hy = terr(wx, wz, g),
      pe = hy - wy;
    if (pe <= 0) continue;
    const e = 0.35,
      hX = terr(wx + e, wz, near(wx + e, wz, c.i, 10)),
      hZ = terr(wx, wz + e, near(wx, wz + e, c.i, 10)),
      nn = vB
        .set(-(hX - hy) / e, 1, -(hZ - hy) / e)
        .normalize()
        .clone(),
      vi = impulso(c, vA.clone(), nn, 0.12, 0.45);
    c.P.addScaledVector(nn, min(pe, 0.5) * 0.35 * nn.y);
    if (vi > 4) danar(c, ...p, nn, (vi - 2) * 0.7, 'suelo');
    raspa = max(raspa, vi);
  }
  // árboles, piedras, pacas y troncos
  const ch = cos(c.h),
    sh = sin(c.h);
  const B0 = EST.obIdx ? floor(c.s / 8) - 1 : 0,
    B1 = EST.obIdx ? B0 + 2 : 0;
  for (let bq = B0; bq <= B1; bq++)
    for (const o of EST.obIdx ? EST.obIdx[bq] || [] : obstacles) {
      if (o.off || abs(o.s - c.s) > 8) continue;
      const rx = o.x - c.P.x,
        rz = o.z - c.P.z;
      if (rx * rx + rz * rz > sq(2.3 + (o.rr || 0.35))) continue;
      const lx = rx * ch - rz * sh,
        lz = rx * sh + rz * ch,
        cx = clamp(lx, -0.86, 0.86),
        cz = clamp(lz, -2, 2.02);
      let dx = cx - lx,
        dz = cz - lz,
        di = hypot(dx, dz);
      const R0 = o.rr || 0.35;
      if (di >= R0 || c.P.y - CGY > o.y + (o.alto || 9)) continue;
      let px = cx,
        pz = cz;
      if (di < 1e-3) {
        if (0.86 - abs(lx) < 2 - abs(lz)) {
          dx = -Math.sign(lx) || 1;
          dz = 0;
          px = Math.sign(lx) * 0.86;
        } else {
          dx = 0;
          dz = -Math.sign(lz) || 1;
          pz = Math.sign(lz) * 2;
        }
        di = 1;
      }
      dx /= di;
      dz /= di;
      const nn = vB.set(dx * ch + dz * sh, 0, -dx * sh + dz * ch).clone(),
        r = vA.set(px, -0.05, pz).applyQuaternion(c.Q).clone(),
        bl = o.k === 'paca',
        vi = impulso(c, r, nn, bl ? 0.05 : 0.08, 0.35, bl ? 120 : 1e9);
      if (!bl) {
        const pe = min(0.3, R0 - min(di, R0));
        c.P.addScaledVector(nn, pe * 0.6);
      }
      if (vi > 2.2) {
        danar(c, px, -0.02, pz, nn, bl ? vi * 0.25 : vi, o.k);
        if (bl) {
          o.off = 1;
          if (o.o) for (const w of obstacles) if (w.o === o.o) w.off = 1;
          o.fly = {
            v: new T.Vector3(-nn.x * vi * 0.9 + rr(2), 2.5 + vi * 0.25, -nn.z * vi * 0.9 + rr(2)),
            w: new T.Vector3(rr(9), rr(5), rr(9)),
            y0: o.y,
          };
        }
      }
    }
  // barandas de la carretera
  if (riel.length && abs(c.d) > 3.4) {
    for (let k = 0; k < 4; k++) {
      vA.set(PH[k][0], -0.05, PH[k][1]).applyQuaternion(c.Q);
      const g = near(c.P.x + vA.x, c.P.z + vA.z, c.i, 10),
        e = g.d > 0 ? 1 : -1;
      if (
        !(riel[clamp(floor(g.s), 0, EST.N - 1)] & (e > 0 ? 1 : 2)) ||
        abs(g.d) < 5.3 ||
        abs(g.d) > 7 ||
        c.P.y - CGY - terr(c.x, c.z, n0) > 1.1
      )
        continue;
      const h0 = at(H, g.s),
        nn = vB.set(cos(h0) * e, 0, -sin(h0) * e).clone(),
        vi = impulso(c, vA.clone(), nn, 0.18, 0.22);
      c.P.addScaledVector(nn, min(0.3, abs(g.d) - 5.3) * 0.6);
      if (vi > 2.2) danar(c, PH[k][0], 0, PH[k][1], nn, vi * 0.85, 'riel');
      c.chispa = max(c.chispa || 0, min(1, sp / 18));
    }
  }
  // ── estado
  const antes = c.air;
  c.air = suel === 0;
  if (c.air) {
    if (raspa > 0.05 || up.y < 0.5) c.airT = 0;
    else c.airT += DT;
  } else {
    if (antes && c.airT > 0.35) {
      c.ev = c.ev || 'cae';
      c.hit = max(c.hit, min(14, tot / m / 6));
      c.lastAir = c.airT;
    }
    c.airT = 0;
  }
  c.raspa = raspa;
  espejo(c);
  c.volc = up.y < 0.35 && sp < 4 ? c.volc + DT : 0;
  c.quieto = sp < 0.8 && !inp.quieto ? c.quieto + DT : 0;
  if (abs(c.d) > 34 || c.P.y < gy[0] - 6) c.lejos = true;
}
/* carro contra carro */
export function entre(a, o) {
  const dx = o.P.x - a.P.x,
    dz = o.P.z - a.P.z;
  if (dx * dx + dz * dz > 20 || abs(a.P.y - o.P.y) > 1.3) return;
  for (const [A, Bc] of [
    [a, o],
    [o, a],
  ]) {
    const ch = cos(Bc.h),
      sh = sin(Bc.h);
    for (const p of PH) {
      vA.set(p[0], -0.02, p[1]).applyQuaternion(A.Q);
      const wx = A.P.x + vA.x - Bc.P.x,
        wz = A.P.z + vA.z - Bc.P.z,
        lx = wx * ch - wz * sh,
        lz = wx * sh + wz * ch,
        ox = 0.86 - abs(lx),
        oz = 2 - abs(lz);
      if (ox <= 0 || oz <= 0) continue;
      let nx = 0,
        nz = 0,
        pe;
      if (ox < oz) {
        nx = Math.sign(lx) || 1;
        pe = ox;
      } else {
        nz = Math.sign(lz) || 1;
        pe = oz;
      }
      const n = new T.Vector3(nx * ch + nz * sh, 0, -nx * sh + nz * ch),
        rA = vA.clone(),
        rB = new T.Vector3(wx, 0, wz),
        vp = Bc.A.clone().cross(rB).add(Bc.V),
        k = 1 / AUTO.masa + invI(Bc, rB.clone().cross(n)).cross(rB).dot(n),
        mz = (A.mas || 1) / (Bc.mas || 1), // el pesado empuja al liviano
        v0 = A.V.clone();
      const vi = impulso(A, rA, n, 0.2, 0.25, 1e9, { vp, k: k * mz });
      if (vi > 0) {
        const J = v0.sub(A.V).multiplyScalar(AUTO.masa * mz);
        Bc.V.addScaledVector(J, 1 / AUTO.masa);
        Bc.A.add(invI(Bc, rB.clone().cross(J)));
        if (vi > 2.2) {
          danar(A, p[0], 0, p[1], n, vi * 0.75, 'carro');
          danar(Bc, clamp(lx, -0.86, 0.86), 0, clamp(lz, -2, 2), n.clone().negate(), vi * 0.75, 'carro');
        }
      }
      A.P.addScaledVector(n, min(pe, 0.25) * 0.3);
      Bc.P.addScaledVector(n, -min(pe, 0.25) * 0.3);
    }
  }
}
