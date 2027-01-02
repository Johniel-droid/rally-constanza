import { pintaPalanca } from '../entradas/palanca.js';
import { niebla } from '../render/niebla.js';
import { dato, pisoEn } from '../pistas/piso.js';
import { agrupar } from '../vehiculos/fusion.js';
import { resplandores } from '../vehiculos/luces.js';
import * as T from 'three';
import { sfx } from '../audio/mezcla.js';
import { sonar } from '../audio/motor.js';
import { hablar } from '../audio/voz.js';
import { CV } from '../datos/ajustes.js';
import { secuencial } from '../datos/interiores.js';
import { cAc, lk, lx, ly, placeCam, sd } from '../camara/camara.js';
import { camChoque } from '../camara/choque.js';
import { cine, cineLento } from '../camara/meta.js';
import { animarPiloto, pil } from '../camara/piloto.js';
import { mirandoInterior, mirarInterior, posando, posar } from '../camara/posar.js';
import { esPov } from '../camara/vista.js';
import { mandos } from '../entradas/mandos.js';
import { gasSolo } from '../entradas/tactil.js';
import { vibrar } from '../entradas/vibrar.js';
import { human } from '../entradas/volante.js';
import { CGY, DANO, DT, recolocar, romper } from '../fisica/base.js';
import { entre, step } from '../fisica/carro.js';
import { bot } from '../fisica/piloto.js';
import { say } from '../interfaz/avisos.js';
import { HB, habTick, rebufo } from './habilidades.js';
import { enLargada, largada } from './largada.js';
import { dibujaHab } from '../render/habil.js';
import { pintaHab } from '../interfaz/habil.js';
import { consejo, tE } from '../interfaz/consejo.js';
import { ESC } from '../interfaz/escuela.js';
import { mover } from '../interfaz/mapa.js';
import { volver } from './acciones.js';
import { anotaGolpes, anotaHab } from './duelo.js';
import { fija, mueveAmigos } from './duelo_pos.js';
import { DU, amigo, corrido } from './mesa.js';
import { parado } from './normas.js';
import { camMirar, mirado } from './mirar.js';
import { nombres } from '../interfaz/nombres.js';
import { enTaller, pintaReparar, puedeSeguir } from './reparar.js';
import { apuntaPaso, diferencia } from './duelo_paso.js';
import { charco, derrape, polvo } from './efectos.js';
import { bocinas } from './bocina.js';
import { golpear } from './golpes.js';
import { abandonar, finish } from './llegada.js';
import { alto, oroP, ritmoG } from './preparar.js';
import { camFoto } from './foto_modo.js';
import { vigente } from './reto_datos.js';
import { cuad, verRep } from './repeticion.js';
import { sps } from './salida.js';
import { far } from '../mundo/bandas.js';
import { AGI } from '../mundo/decorado.js';
import { fogL, fogatas, vivos } from '../mundo/lugares.js';
import { volar } from '../mundo/pacas.js';
import { keys, look } from '../nucleo/entradas.js';
import { D, EST } from '../nucleo/estado.js';
import { foto } from '../nucleo/foto.js';
import { sv } from '../nucleo/guardado.js';
import {
  $,
  PI,
  abs,
  atan2,
  calm,
  clamp,
  coarse,
  cos,
  exp,
  fmt,
  hypot,
  lerp,
  max,
  min,
  rr,
  sin,
  sqrt,
  ss,
  vn,
} from '../nucleo/mate.js';
import { dibujo, frase, nota, numc } from '../pistas/notas.js';
import { ST, TH, at, ground, hole, near } from '../pistas/pista.js';
import { cal, ver } from '../render/calidad.js';
import { clima, marcar } from '../render/clima.js';
import { BAJO } from '../render/equipo.js';
import { ponerSombras } from '../vehiculos/sombra.js';
import { R, anim, cam, col, hemi, lamp, sun } from '../render/escena.js';
import { vista } from '../render/golpe.js';
import { CPS } from '../render/materiales.js';
import { chispas, clod, conf, drop, dust, fire, humear, humo, nF, pt, puff, splash } from '../render/particulas.js';
import { aire } from '../render/postproceso.js';
import { cabina } from '../vehiculos/cabina.js';
import { moverTrozos } from '../vehiculos/danos.js';
import { manchar, moverParabrisas } from '../vehiculos/parabrisas.js';
import { MUGC, MUGRE } from '../vehiculos/pintura.js';
import { pose } from '../vehiculos/pose.js';
import { CB, cabeza } from '../vehiculos/rotura.js';
import { animarRotura, moverCapo } from '../vehiculos/rotura_viva.js';

/* desde adentro se fija cuánto se ve a lo ancho; así un celular alargado y un monitor enseñan la misma pista */
const abierto = (h) => clamp((atan2(Math.tan((h * PI) / 360), max(1.05, cam.aspect)) * 360) / PI, 46, 86);
/* al tocar bocina, dos cambios de luces */
const destello = () => (EST.boc > 0.34 || (EST.boc > 0.02 && EST.boc < 0.2) ? 2.1 : 1);
export function tick(dt) {
  anim.value += dt;
  if (EST.state === 'run') {
    const g = at(hole, EST.b.s) > 0.3 && !EST.b.air;
    MUGRE.value = clamp(
      MUGRE.value + dt * (g ? -0.5 : EST.b.vel * pisoEn(EST.b.s, EST.b.d).mug * (1 + min(1, EST.b.slip * 0.2))),
      0,
      1,
    );
    charco(EST.b, dt);
    derrape(EST.b, dt);
  } else if (EST.state === 'menu' || EST.state === 'count') MUGRE.value = 0;
  {
    // la mugre toma poco a poco el color de lo que se pisa
    const p = pisoEn(EST.b.s, EST.b.d);
    if (!p.asf)
      MUGC.value.lerp(col(p.road[p.n === 'escarcha' ? 1 : 0]).multiplyScalar(TH.night ? 0.8 : 0.62), min(1, dt * 0.35));
  }
  ESC.tick(dt);
  if (EST.state === 'replay') verRep(dt);
  if (EST.state === 'count') {
    largada(dt);
    const n = min(4, Math.ceil(EST.cd - 0.2));
    if (amigo()) EST.cd = 0.2 - corrido();
    else EST.cd -= dt;
    if (n < EST.said && n > 0) {
      EST.said = n;
      say(String(n), 0.9, 1);
      sfx('cuenta');
    }
    if (EST.cd <= 0.2) {
      EST.state = 'run';
      // la salida cae en medio de este cuadro: se empieza a contar desde donde de verdad va la física
      if (!amigo()) EST.t = Math.round((0.2 - EST.cd - EST.acc - dt) / DT) * DT;
      EST.shake = 0.1;
      $('clock').style.opacity = 1;
      if (!EST.b.para) say('¡Dale!', 0.8);
      sfx('salida', { v: 0.8, eco: 0.35 });
      sfx('bocina', { v: 0.35, pan: 0.5, eco: 0.5 });
      EST.animo = 1;
    }
  }
  if (EST.state === 'run' || EST.state === 'done' || EST.state === 'count') {
    const duo = amigo();
    // contra un amigo el reloj es el mismo para los dos: nada de cámara lenta, y el tiempo no se atrasa si se pierden cuadros
    if (duo) {
      mueveAmigos(dt);
      if (EST.state === 'run' && DU.cor === DU.n && corrido() > EST.t + 0.1) EST.t = corrido();
    }
    EST.acc += dt * (duo ? 1 : EST.fueraT > 0 && EST.fueraT < 0.5 ? 0.3 : cineLento());
    const all = [EST.b, ...EST.riv];
    habTick(EST.state === 'run' ? dt : 0, all);
    while (EST.acc >= DT) {
      EST.acc -= DT;
      for (const c of all) {
        (c.P0 = c.P0 || new T.Vector3()).copy(c.P);
        (c.Q0 = c.Q0 || new T.Quaternion()).copy(c.Q);
      }
      // segundos desde la salida: negativos mientras cuenta. Quien sale bien arranca un poco antes
      const ya = EST.state === 'done' ? 99 : EST.state === 'count' ? 0.2 - EST.cd - EST.acc - DT : EST.t,
        qu = ya < (EST.b.sal || 0) - 1e-6;
      rebufo(all);
      const inp0 =
        qu || parado()
          ? { ...(D.auto ? { gas: 0.6 } : human()), ...enLargada(), quieto: true, brake: 0 }
          : EST.state === 'done'
            ? alto(EST.b)
            : D.auto
              ? bot(EST.b, D.auto, all)
              : EST.abierto
                ? { steer: 0, gas: 0, brake: EST.b.v > 1.5 ? 0.4 : 0 }
                : human();
      const inp = EST.rep && EST.state === 'run' ? enTaller(inp0) : inp0;
      if (D.auto && EST.b.pide) {
        EST.b.pide = false;
        volver();
      }
      EST.b.fre = inp.brake > 0.1 ? 1 : 0;
      step(EST.b, inp);
      for (const q of EST.riv) {
        if (q.red) continue;
        if (q.cede > 0) q.cede -= DT;
        const e = clamp((EST.b.s - q.s) / 220, -0.06, 0.08);
        q.pow = (0.9 + q.pace * 0.1 + (EST.b.s < EST.FIN ? e * 2 : 0)) * q.fza;
        const fin = q.s > EST.FIN,
          i2 =
            ya < q.rt
              ? { quieto: true, gas: 0.5 + 0.4 * sin(ya * (4 + q.pace * 3) + q.lane * 3) }
              : fin
                ? alto(q)
                : bot(q, (q.pace + (EST.b.s < EST.FIN ? e : 0)) * 1.02, all);
        q.fre = i2.brake > 0.1 ? 1 : 0;
        step(q, i2);
        q.ev2 = 0;
        if (q.pide) {
          q.pide = false;
          if (DANO.real && q.volc > 1) romper(q, 'vuelco');
          else if (!q.muerto) recolocar(q);
        }
        if (q.muerto) q.ido = (q.ido || 0) + DT;
      }
      if (EST.b.fant > 0) EST.b.fant -= DT;
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++)
          if (
            abs(all[i].s - all[j].s) < 6 &&
            !(all[i].s > EST.FIN && all[j].s > EST.FIN) &&
            !(all[i].ido > 7 || all[j].ido > 7) &&
            !all[j].viejo &&
            !all[i].red // entre dos amigos, el choque lo resuelven ellos
          ) {
            if ((EST.reg && EST.reg.choque === 'no') || all[i].fant > 0 || all[j].fant > 0) continue;
            entre(all[i], all[j]);
            if (all[j].red) fija(all[j]);
          }
      if (EST.b.roce) {
        sfx('choque', { v: 0.25 + min(0.4, EST.b.roce * 0.05), r: 1.3 });
        EST.b.roce = 0;
      }
      if (EST.b.ev2) {
        const e = EST.b.ev2;
        EST.b.ev2 = 0;
        if (e === 'sube' || e === 'baja')
          sfx(secuencial(sv) ? 'cambioS' : 'cambio', {
            v: EST.b.modo === 'auto' ? 0.35 : 0.7,
            r: (e === 'sube' ? 1 : 0.88) * (0.96 + Math.random() * 0.08),
            eco: 0,
          });
        else if (e === 'rasca') {
          sfx('rasca', { v: 0.7 });
          if (sv.coach) say('Rascó: pisa ' + tE(), 1.4);
        } else if (e === 'pasada') {
          sfx('rasca', { v: 0.3 });
          if (sv.coach) say('Muy rápido para esa marcha: frena primero', 1.6);
        } else if (e === 'mano') {
          sfx('palanca', { v: 0.55, eco: 0 });
          vibrar(0.5, 90);
          EST.cSv -= 0.5;
          CB.w.z += rr(1.2);
        } else if (e === 'llanta') say('Rueda dañada', 1.2);
        else if (e === 'calado') {
          EST.cals++;
          sfx('calado', { v: 1 });
        } else if (e === 'arranca') sfx('arranque', { v: 0.6 });
      }
      if (EST.state === 'run') {
        EST.t += DT;
        if (EST.rec.length <= EST.t * 10) {
          EST.rec.push(foto(EST.b));
          EST.rrec.forEach((l, i) => l.push(foto(EST.riv[i])));
        }
        if (EST.b.ev === 'agua') {
          splash(EST.b, 70);
          manchar(EST.me, 34, '', true);
          sfx('agua', { v: min(1, EST.b.vel / 22), eco: 0.2 });
          EST.shake = max(EST.shake, 0.12);
        } else if (EST.b.ev === 'cae') {
          const h = clamp((EST.b.lastAir || 0.4) * 0.8, 0.2, 1);
          {
            const q = calm ? 0.3 : 1;
            CB.v.y -= h * 1.5 * q;
            CB.v.z += h * 0.5 * q;
            CB.w.x -= h * 1.5 * q;
            CB.w.z += rr(h * 0.8) * q;
            if (EST.me.rot) EST.me.rot.eV += rr(h * 7);
          }
          puff(EST.b, 16, 1.4);
          EST.shake = max(EST.shake, h * 0.3);
          sfx('golpe', { v: 0.4 + h * 0.8, r: 0.9 });
          if (h > 0.4) sfx('sub', { v: h });
          EST.cSv -= h * 4;
          EST.animo = 1;
          vibrar(h, 140);
          if (EST.b.lastAir > 0.75) say('Salto: ' + EST.b.lastAir.toFixed(1) + ' s', 1.1);
        }
        const j = EST.spl.length;
        if (j < 3 && EST.b.s >= sps[j]) {
          EST.spl.push(EST.t);
          const o = sv.t[ST.id] && sv.t[ST.id].spl[j];
          $('delta').textContent = o ? (EST.t <= o ? '−' : '+') + abs(EST.t - o).toFixed(2) : fmt(EST.t);
          $('delta').style.color = o ? (EST.t <= o ? '#9df07a' : '#ff9a7a') : '';
          EST.wait = 2.4;
          sfx('parcial', { v: 0.7 });
          if (EST.cp) {
            const R3 = EST.cp.sim.map((x, k) => EST.cp.T[k + 1] + (x * oroP[j]) / (EST.oro / 0.99)),
              mio = EST.cp.T[0] + EST.t,
              l = min(...R3);
            EST.order = 1 + R3.filter((x) => x < mio).length;
            $('delta').textContent = (mio <= l ? '−' : '+') + abs(mio - l).toFixed(1);
            $('delta').style.color = mio <= l ? '#9df07a' : '#ff9a7a';
          }
        }
        if (DANO.real && EST.b.volc > 0.9) romper(EST.b, 'vuelco');
        if (EST.b.muerto) {
          if (EST.fueraT < 0.55 && EST.fueraT + DT >= 0.55)
            say(EST.b.muerto.tipo === 'vuelco' ? '¡Volcaste!' : '¡Fuera de carrera!', 2.6);
          if (!EST.fueraT) {
            $('msg').style.opacity = 0;
            sfx('calado', { v: 1, t: 0.15 });
            sfx('valvula', { v: 0.9, r: 0.45, t: 0.3 });
            sfx('valvula', { v: 0.6, r: 0.3, t: 0.7 });
            $('note').style.opacity = 0;
            EST.animo = 1;
            try {
              speechSynthesis.cancel();
            } catch (e) {}
          }
          EST.fueraT += DT;
          // si puede reparar y seguir, tiene un poco más de tiempo para decidir
          if (EST.fueraT > (EST.camM > 1 ? 5.9 : 4.4) + (puedeSeguir() ? 3.5 : 0)) {
            abandonar();
            break;
          }
        } else if (EST.b.s >= EST.FIN) finish();
      }
    } /* entre paso y paso de la física se interpola: así se ve continuo a cualquier tasa de cuadros */
    for (const c of all)
      if (c.red) {
        (c.rP = c.rP || new T.Vector3()).copy(c.P);
        (c.rQ = c.rQ || new T.Quaternion()).copy(c.Q);
      } else if (c.P0) {
        const u = clamp(EST.acc / DT, 0, 1);
        if (c.P0.distanceToSquared(c.P) > 9) {
          c.P0.copy(c.P);
          c.Q0.copy(c.Q);
        }
        (c.rP = c.rP || new T.Vector3()).lerpVectors(c.P0, c.P, u);
        (c.rQ = c.rQ || new T.Quaternion()).copy(c.Q0).slerp(c.Q, u);
        c.x = c.rP.x;
        c.y = c.rP.y - CGY;
        c.z = c.rP.z;
      }
    if (duo) {
      anotaGolpes(EST.b.golpes);
      if (EST.hab) anotaHab(HB.mio);
      apuntaPaso();
    }
    golpear(EST.b, EST.me, -1);
    EST.riv.forEach((q, i) => golpear(q, EST.rm[i], i));
    volar(dt);
  }
  moverTrozos(dt);
  if (EST.state === 'run' && (EST.mode === 'race' || amigo()))
    EST.order = 1 + EST.riv.filter((q) => q.s > EST.b.s).length;
  // carros en pantalla
  const G =
      EST.mode === 'tt' &&
      (EST.state === 'run' || EST.state === 'count') &&
      ((vigente() && vigente().rec) || (sv.t[ST.id] && sv.t[ST.id].rec) || EST.oroR),
    gi = EST.t * 10;
  pose(EST.me, EST.b, EST.b.fre, dt);
  EST.me.root.visible = true;
  const cab =
    mirandoInterior() ||
    (esPov() && EST.camM === 2) ||
    (EST.state === 'menu' && EST.hoja === 'camara' && EST.camM === 2);
  if (cab) AGI.value.copy(EST.me.root.matrixWorld).invert();
  else AGI.value.makeTranslation(9e5, 0, 0);
  if (EST.cabina !== cab) {
    EST.cabina = cab;
    document.body.dataset.cabina = EST.cabina ? 1 : 0;
  }
  {
    EST.me.casco.visible = !cab && !(pil && pil.on);
    EST.me.detalle.visible = cab;
    for (const q of EST.me.manos) q.G.visible = q.br.visible = cab;
    EST.me.cuerpo.material = EST.me.pin[cab ? 'd' : EST.me.abo ? 'gf' : 'g'];
    if (cab) cabina(EST.me, EST.b, dt);
    for (const [o, id] of EST.me.lunas) o.visible = cab && (!id || EST.me.piezas[id].on);
    EST.me.vid.visible = !cab;
    if (EST.me.banda) EST.me.banda.visible = !cab;
    {
      const lt = dt * (EST.fueraT > 0 && EST.fueraT < 0.5 ? 0.5 : 1);
      animarPiloto();
      if (EST.state !== 'pause' && EST.state !== 'menu') {
        if (EST.b.air && !calm) CB.v.y += dt * 2.6;
        cabeza(lt, !!EST.b.muerto);
        animarRotura(EST.me, EST.b, lt);
        moverParabrisas(EST.me, EST.b, lt, cab);
        moverCapo(EST.me, EST.b, lt);
      }
      for (const q of EST.me.rot.p) q.o.visible = q.E.length > 0 && (cab || EST.camM !== 3 || !esPov());
      vista(dt);
      nF.value = EST.b.muerto && esPov() ? 1 : 0;
    }
  }
  if (G && G.length > 3 && gi < G.length - 2) {
    const q = cuad(G, gi);
    EST.gh.root.visible = q.P.distanceTo(EST.b.P) > 2.4;
    pose(EST.gh, q, 0, dt);
  } else EST.gh.root.visible = false;
  EST.rm.forEach((m, i) => {
    const q = EST.state === 'replay' ? EST.rrec[i] && EST.rrec[i].length > 3 && cuad(EST.rrec[i], EST.rp) : EST.riv[i];
    m.root.visible =
      !!q &&
      !(EST.riv[i] && EST.riv[i].ido > 7) &&
      !(
        ((EST.reg && EST.reg.choque === 'no') || EST.b.fant > 0 || q.fant > 0) &&
        EST.state !== 'replay' &&
        q.P.distanceTo(EST.b.P) < 2.7
      ) &&
      !(EST.state !== 'replay' && !esPov() && q.P.distanceTo(cam.position) < 3.6);
    if (q) {
      pose(m, q, q.fre, dt);
      if (EST.state === 'replay' && q.P.distanceTo(EST.b.P) < 90) {
        const n = near(q.x, q.z);
        q.s = n.s;
        q.i = n.i;
        polvo(q, dt);
      }
    }
    CPS.value[i + 1].copy(q ? q.P : CPS.value[i + 1].set(0, 0, -9999));
  });
  agrupar([EST.me, ...EST.rm]);
  resplandores([EST.me, ...EST.rm]);
  dibujaHab(dt);
  ponerSombras([EST.b, ...EST.riv], [EST.me, ...EST.rm]);
  CPS.value[0].copy(EST.b.P);
  if (EST.state !== 'pause' && EST.state !== 'menu') {
    polvo(EST.b, dt);
    if (EST.state !== 'replay') for (const q of EST.riv) if (abs(q.s - (mirado() || EST.b).s) < 130) polvo(q, dt);
    marcar(EST.b);
    // humo del escape al arrancar fuerte desde abajo; andando rápido se lo lleva el viento
    if ((EST.state === 'run' || EST.state === 'count') && EST.b.m.on && EST.b.gasE > 0.35 && EST.b.vel < 9)
      if (Math.random() < dt * 16) humear(EST.b, EST.me.escape);
    if (EST.b.chispa > 0.05) {
      if (Math.random() < EST.b.chispa * dt * 50) chispas(pt(EST.b, EST.b.d > 0 ? -0.86 : 0.86, 0.5, rr(3)), EST.b, 3);
      EST.b.chispa *= exp(-9 * dt);
    }
    for (const q of [EST.b, ...EST.riv])
      if (
        q.dn &&
        !(q.ido > 7) &&
        (q.dn.motor > 0.4 || q.muerto) &&
        Math.random() < dt * (q.muerto ? 34 : 22 * q.dn.motor)
      )
        humo(q, q.dn.motor + (q.muerto ? 0.3 : 0));
  }
  for (const f of vivos) f(dt, anim.value);
  if (fogatas.length) {
    let f0 = fogatas[0],
      d = 1e9;
    for (const f of fogatas) {
      const q = abs(f.z - EST.b.z);
      if (q < d) {
        d = q;
        f0 = f;
      }
      if (q < 70 && Math.random() < dt * 26)
        fire.add(
          f.x + rr(0.5),
          f.y + 0.35,
          f.z + rr(0.5),
          rr(0.5),
          1.2 + Math.random() * 1.6,
          rr(0.5),
          0.55 + Math.random() * 0.4,
          Math.random() < 0.5 ? 0xff7a1c : 0xffc04a,
          0.55,
          0.08,
        );
    }
    fogL.position.set(f0.x, f0.y + 1.2, f0.z);
    fogL.intensity = d < 80 ? 2.6 + 0.7 * vn(anim.value * 9, 2) : 0;
  } else fogL.intensity = 0;
  {
    const h = R.domElement.height / (2 * Math.tan((cam.fov * PI) / 360));
    for (const q of [dust, clod, fire, drop, conf]) q.up(dt, h);
  }
  niebla(dt);
  EST.shake *= exp(-6 * dt);
  const espera = posando(); // se pregunta siempre: así el piloto se guarda al irse a otra parte
  if (EST.state === 'menu' && EST.hoja === 'camara') {
    placeCam(1);
    EST.fov = EST.camM > 1 ? abierto(EST.camM === 2 ? 98 : 106) : 54;
  } else if (mirandoInterior()) {
    mirarInterior(dt);
  } else if (espera) {
    posar(dt);
  } else if (EST.state === 'menu') {
    EST.orbit += dt * 0.1;
    const w = innerWidth > 640,
      g = EST.panel === 'garage',
      D2 = w ? (g ? 5.4 : 6.6) : 9.6,
      ab = w ? (g ? 0.95 : 0.62) + sin(EST.orbit) * 0.3 : 0.5 + sin(EST.orbit) * 0.18,
      alt2 = (e) => ground(EST.b.x + sin(EST.b.h + e) * D2, EST.b.z + cos(EST.b.h + e) * D2, EST.b.i).y,
      a = EST.b.h + (alt2(0.62) > alt2(-0.62) + 0.4 ? -1 : 1) * ab;
    cam.position.set(EST.b.x + sin(a) * D2, EST.b.y + (w ? 1.5 : 2.2), EST.b.z + cos(a) * D2);
    const k = w ? min(1.7, 0.95 * cam.aspect) : 0;
    look.set(EST.b.x - cos(a) * k, EST.b.y + (w ? 0.95 : -1.5), EST.b.z + sin(a) * k);
    cam.position.y = max(cam.position.y, ground(cam.position.x, cam.position.z, EST.b.i).y + 0.7);
    cam.lookAt(look);
    EST.fov = w ? 42 : 50;
  } else if (EST.foto) camFoto();
  else if (EST.state === 'replay');
  else if (EST.state === 'count' && EST.cd > 3.2) {
    const u = ss(4.7, 3.2, EST.cd);
    placeCam(1);
    const px = cam.position.x - EST.b.x,
      pz = cam.position.z - EST.b.z,
      R1 = hypot(px, pz),
      a = atan2(px, pz) + (1 - u) * 2.5,
      D2 = lerp(4.6, R1, u);
    cam.position.set(EST.b.x + sin(a) * D2, lerp(EST.b.y + 1.1, cam.position.y, u), EST.b.z + cos(a) * D2);
    look.set(EST.b.x, EST.b.y + 0.8, EST.b.z).lerp(lk, u);
    cam.lookAt(look);
    EST.fov = lerp(46, 54, u);
  } else if (EST.mira && EST.state === 'done') camMirar(dt);
  else if (EST.state === 'done' && !EST.b.muerto && cine(dt));
  else if (
    (EST.state === 'run' || EST.state === 'done') &&
    EST.b.muerto &&
    (EST.camM > 1 ? EST.fueraT > 2.9 : EST.fueraT > 0.75)
  )
    camChoque(dt);
  else if (EST.state !== 'pause') {
    placeCam(1 - exp(-(EST.b.air ? 2.5 : 5.5) * dt), dt);
    const p2 = esPov();
    EST.fov +=
      ((p2
        ? abierto((EST.camM === 2 ? 96 : 104) + min(36, max(0, EST.b.v)) * 0.36)
        : 52 + 26 * ss(6, 37, EST.b.v) + max(0, EST.b.v - 37) * 0.4) +
        (calm ? 0 : (EST.b.tur > 0 ? 9 : 0) + 3 * (EST.b.reb || 0)) -
        clamp(-cAc, 0, 14) * 0.45 -
        EST.fov) *
      min(1, 4 * dt);
  }
  cam.fov = min(
    94,
    (cam.aspect < 1 && EST.state !== 'menu' && EST.state !== 'replay' && !esPov() ? EST.fov * 1.2 : EST.fov) *
      (EST.state === 'run' || EST.state === 'count' || EST.hoja === 'camara' ? CV.fov : 1),
  );
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  nombres();
  far.position.set(cam.position.x, cam.position.y - 5, cam.position.z);
  // sombra: caja que sigue al carro en pasos de un téxel, para que no tiemble
  sd.set(...TH.sun).normalize();
  const ce = mirado() || EST.b, // a quién sigue la cámara
    hx = ce.x + sin(EST.camH) * (EST.state === 'menu' || ce !== EST.b ? 0 : EST.SR * 0.62),
    hz = ce.z + cos(EST.camH) * (EST.state === 'menu' || ce !== EST.b ? 0 : EST.SR * 0.62);
  lx.set(0, 1, 0).cross(sd).normalize();
  ly.copy(sd).cross(lx);
  const u = (2 * EST.SR) / sun.shadow.mapSize.x;
  look.set(hx, ce.y, hz);
  const sx = Math.round(look.dot(lx) / u) * u,
    sy = Math.round(look.dot(ly) / u) * u,
    sz = look.dot(sd);
  sun.target.position.set(0, 0, 0).addScaledVector(lx, sx).addScaledVector(ly, sy).addScaledVector(sd, sz);
  sun.position.copy(sun.target.position).addScaledVector(sd, 120);
  if (TH.night) {
    lamp.position.copy(pt(ce, 0, 1.05, 2.15));
    lamp.target.position.copy(pt(ce, 0, -0.55, 19));
    lamp.intensity = (EST.me.roto && EST.zona[0] > 0.8 ? 3 : 6.5) * destello();
  }
  aire(EST.b, (EST.state === 'run' && !esPov()) || (EST.state === 'run' && EST.camM === 3));
  ver();
  if (cal > (coarse ? 1 : 2)) {
    R.shadowMap.autoUpdate = false;
    R.shadowMap.needsUpdate = (EST.parS ^= 1) === 1;
  } else R.shadowMap.autoUpdate = true;
  EST.veloc = EST.state === 'run' ? clamp((EST.b.v - 13) / 170, 0, 0.125) : 0;
  if (clima) clima.material.uniforms.h.value = R.domElement.height * 0.8;
  if (EST.msgT > 0 && (EST.msgT -= dt) <= 0) $('msg').style.opacity = 0;
  if (EST.wait > 0) EST.wait -= dt;
  if (EST.state === 'run' || EST.state === 'done') {
    $('clock').textContent = fmt(EST.t);
    while (EST.nextN < EST.cua.length && EST.cua[EST.nextN].s < EST.b.s + 2) EST.nextN++;
    const n = EST.cua[EST.nextN],
      ds = n ? n.s - EST.b.s : 999,
      vivo = EST.state === 'run' && !EST.b.muerto,
      on = vivo && n && ds < max(80, EST.b.v * 5) && n.s < EST.FIN;
    if (vivo && EST.canto < EST.cua.length) {
      if (EST.canto < EST.nextN) EST.canto = EST.nextN;
      const q = EST.cua[EST.canto];
      if (q && q.s < EST.FIN && q.s - EST.b.s < max(30, EST.b.v * 4.1 + 8)) {
        const [x, k] = frase(EST.canto);
        EST.canto = k;
        if (sv.avv) hablar(x, true);
      }
    }
    $('note').style.opacity = on ? 1 : 0;
    if (on) {
      if ($('note').n !== n || $('note').c !== EST.cua) {
        $('note').c = EST.cua;
        $('note').n = n;
        $('np').setAttribute('d', dibujo(n));
        $('nt').textContent = nota(n);
        for (const j of [1, 2]) {
          const q = EST.cua[EST.nextN + j],
            e = $('n' + j),
            si = q && q.s < EST.FIN && q.s - n.s < 170;
          e.style.visibility = si ? '' : 'hidden';
          if (si) {
            e.querySelector('path').setAttribute('d', dibujo(q));
            e.lastElementChild.textContent = q.a ? numc(q.r) : '';
          }
        }
      }
      const vc = n.a ? sqrt(9.81 * dato('lat', n.s) * 0.85 * n.r) : 99,
        fd = max(0, EST.b.v * EST.b.v - vc * vc) / (2 * 7.4 * min(1.35, dato('lon', EST.b.s))),
        pel = n.a && EST.b.v > vc * 1.12 ? (ds < fd + EST.b.v * 0.35 ? 2 : ds < fd * 1.7 + EST.b.v * 0.9 ? 1 : 0) : 0;
      if (pel !== EST.nP) {
        EST.nP = pel;
        $('note').className = 'k' + (pel ? ' p' + pel : '');
      }
      const x = pel === 2 ? '¡Frena!' : Math.round(ds / 5) * 5 + ' m' + (n.m && n.m.length ? ' · ' + n.m[0] : '');
      if (x !== EST.nD) {
        EST.nD = x;
        $('nd').textContent = x;
      }
    } else if (EST.nP) {
      EST.nP = 0;
      $('note').className = 'k';
    }
    if (vivo && (EST.dvT -= dt) <= 0) {
      EST.dvT = 0.2;
      const R2 = amigo() ? null : ritmoG();
      if (amigo()) diferencia();
      else if (R2 && EST.t > 2.5 && EST.wait <= 0) {
        let i = EST.dvI;
        while (i < R2.length - 1 && R2[i] < EST.b.s) i++;
        while (i > 0 && R2[i - 1] > EST.b.s) i--;
        EST.dvI = i;
        const s0 = R2[max(0, i - 1)],
          s1 = R2[i],
          tg = (i - 1 + (s1 > s0 ? (EST.b.s - s0) / (s1 - s0) : 0)) / 10,
          q = EST.t - tg;
        EST.dvS = EST.dvS == null ? q : lerp(EST.dvS, q, 0.5);
        $('delta').textContent =
          (EST.dvS <= 0 ? '−' : '+') +
          abs(EST.dvS).toFixed(1) +
          (vigente() ? ' ' + vigente().n : sv.t[ST.id] ? ' récord' : ' oro');
        $('delta').style.color = EST.dvS <= 0 ? '#9df07a' : '#ffb39a';
      }
    }
    if (EST.state === 'run' && EST.b.lejos && !EST.b.muerto) volver();
    if (EST.state === 'run' && !EST.b.muerto) {
      if (
        parado() ||
        EST.rep ||
        EST.b.xT == null ||
        abs(EST.b.s - EST.b.xS) > 3 ||
        !(keys.gas || keys.brake || (EST.pad && EST.pad.gas > 0.5))
      ) {
        EST.b.xS = EST.b.s;
        EST.b.xT = 0;
      } else EST.b.xT += dt;
      EST.b.dT = abs(EST.b.d) > 9 ? (EST.b.dT || 0) + dt : 0; // dando vueltas por el campo
      const mal =
        EST.b.volc > 1.2 ||
        EST.b.xT > 4 ||
        EST.b.dT > 5 ||
        (EST.b.quieto > 3 && (keys.gas || (EST.pad && EST.pad.gas > 0.5)) && EST.b.m.on && EST.b.m.g > 0);
      if (mal && (EST.avT += dt) > 0.1) $('volv').hidden = false;
      else if (!mal) {
        EST.avT = 0;
        $('volv').hidden = true;
      }
      if (EST.b.volc > 4.2) volver();
    } else $('volv').hidden = true;
  }
  {
    const a = EST.order + '.º',
      c = '' + Math.round(abs(EST.b.v) * 3.6);
    if (a !== EST.hA) {
      EST.hA = a;
      $('place').textContent = a;
    }
    if (c !== EST.hC) {
      EST.hC = c;
      $('kmh').textContent = c;
    }
  }
  if ((EST.mT -= dt) <= 0) {
    EST.mT = 0.05;
    mover(G && EST.state === 'run' ? G[min(gi | 0, G.length - 1)] : null);
  }
  if ((EST.sT2 += dt) > (BAJO ? 0.06 : 0.03)) {
    sonar(EST.sT2);
    EST.sT2 = 0;
  }
  pintaReparar();
  pintaHab();
  pintaPalanca(dt);
  if (!EST.panel) {
    const u = clamp(EST.b.rpm / 8000, 0, 1),
      c = consejo();
    $('ta').style.strokeDashoffset = 132 * (1 - u);
    $('ta').style.stroke = EST.b.rpm > 6900 ? '#ff4a2a' : EST.b.rpm > 4000 && EST.b.rpm < 6600 ? '#58c46a' : '';
    $('mg').textContent = EST.b.m.g === 0 ? 'N' : EST.b.m.g < 0 ? 'R' : EST.b.m.g;
    $('clu').style.width = 100 - EST.b.emb * 100 + '%';
    if ($('coach').textContent !== c) {
      $('coach').textContent = c;
      $('coach').hidden = !c;
    }
  }
  if (EST.rayo > 0) {
    EST.rayo -= dt;
    const f = EST.rayo > 0.3 || (EST.rayo < 0.2 && EST.rayo > 0.08);
    hemi.intensity = TH.hemi[2] * (f ? 2.6 : 1);
    if (EST.rayo <= 0) hemi.intensity = TH.hemi[2];
  }
  bocinas(dt);
  mandos();
  gasSolo();
}
