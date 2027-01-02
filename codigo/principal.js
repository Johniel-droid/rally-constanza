import { limpiaNormas } from './datos/normas.js';
import * as T from 'three';
import { agarre, pisoEn, sectores } from './pistas/piso.js';
import { separar } from './vehiculos/fusion.js';
import { MOD, ficha } from './datos/vehiculos.js';
import { HB, recibe, usarMia } from './juego/habilidades.js';
import { censo } from './render/recursos.js';
import { B, Motor, mezclar, montarAudio, sfx } from './audio/mezcla.js';
import { rev, sonar } from './audio/motor.js';
import { Mu, Qm, paso } from './audio/musica.js';
import { pedirMotor } from './audio/motores.js';
import { GEN, MU, cocinar } from './audio/sintesis.js';
import { VOL } from './datos/ajustes.js';
import { RIV } from './datos/reglas.js';
import { STC } from './datos/tramos.js';
import { RAPIDEZ } from './entradas/volante.js';
import { danar, CAJA, DT, RR, espejo, fresh, recolocar } from './fisica/base.js';
import { step } from './fisica/carro.js';
import { bot } from './fisica/piloto.js';
import { ponerCaja } from './interfaz/caja.js';
import { marchaPara } from './interfaz/consejo.js';
import { ESC } from './interfaz/escuela.js';
import './interfaz/menu.js';
import './interfaz/historia.js';
import { CHA } from './mundo/decorado.js';
import { textoGo } from './interfaz/arrancar.js';
import { entrarPorEnlace } from './interfaz/sala.js';
import { di, ropas } from './juego/duelo.js';
import { CH, hablando } from './audio/charla.js';
import { DU, clasif, rivales } from './juego/mesa.js';
import { show } from './interfaz/paneles.js';
import { serie } from './interfaz/taller.js';
import { tarjetas } from './interfaz/tramos.js';
import { volver } from './juego/acciones.js';
import { adaptar, loop, paso0, ritmo } from './juego/bucle.js';
import { fantasma, vestir } from './juego/garaje.js';
import { preparar } from './juego/preparar.js';
import { tocar } from './juego/bocina.js';
import { lavar } from './vehiculos/parabrisas.js';
import { recibirReto } from './juego/reto.js';
import { aGrabacion, cifrar, descifrar } from './juego/reto_datos.js';
import { premiar } from './juego/estrellas.js';
import { repetir } from './juego/repeticion.js';
import { start } from './juego/salida.js';
import { tick } from './juego/tick.js';
import { keys } from './nucleo/entradas.js';
import { D, EST } from './nucleo/estado.js';
import { AVISO, sv } from './nucleo/guardado.js';
import { $, abs, ang, atan2, clamp, cos, max, min, sin } from './nucleo/mate.js';
import { frase } from './pistas/notas.js';
import {
  H,
  K,
  START,
  X,
  Y,
  Z,
  anc,
  at,
  base,
  bump,
  cargarTrazo,
  chA,
  cre,
  ground,
  lad,
  lag,
  llanos,
  obstacles,
  rios,
} from './pistas/pista.js';
import { MARGEN, cal, calidad, medir, nivel, subirSiSobra, ver } from './render/calidad.js';
import { BAJO, estimar, nombreGpu } from './render/equipo.js';
import { R, S, cam, sun } from './render/escena.js';
import { M, landM, roadM } from './render/materiales.js';
import { flama, apagarFX, dust, nF } from './render/particulas.js';
import { dibujar } from './render/postproceso.js';
import { manchar } from './vehiculos/parabrisas.js';
import { BM, MUGRE } from './vehiculos/pintura.js';

import './juego/contexto.js';
import './juego/partida.js';
import './interfaz/ajustes.js';
import './interfaz/letra.js';
import './entradas/teclado.js';
import './entradas/pantalla.js';
import './entradas/botones.js';
import './juego/foto_modo.js';
import './vehiculos/retrovisor.js';
cocinar(1);
for (const q of RIV) pedirMotor(q[3], false);
pedirMotor(sv.mod, true); // el motor de tu carro queda listo mientras miras el menú
window.rally = {
  get CHA() {
    return CHA;
  },
  get llanos() {
    return llanos;
  },
  get fin() {
    return EST.FIN;
  },
  DU,
  CH,
  hablando,
  ropa: () => ropas(DU.otros.map((q) => q.yo))[0],
  ropas: () => ropas(rivales()),
  serie: () => serie(),
  clasif,
  di,
  get bus() {
    return B.todo ? +B.todo.gain.value.toFixed(3) : null;
  },
  HB,
  recibe,
  usar: usarMia,
  cifras: MOD,
  paso1: (q, i) => step(q, i),
  nuevo: (s, d, o) => fresh(s, d, o),
  calidad,
  adaptar,
  medir,
  nivel,
  MARGEN,
  subirSiSobra,
  estimar,
  BAJO,
  nombreGpu,
  ver,
  censo,
  set semilla(v) {
    EST.semilla = v;
  },
  separar,
  get rm() {
    return EST.rm;
  },
  K: (s) => at(K, s),
  arreglos: () =>
    Object.fromEntries(Object.entries({ X, Z, H, K, bump, base, anc, cre, chA }).map(([k, v]) => [k, [...v]])),
  perf: (a, z) => {
    const o = [];
    for (let i = a; i < z; i += 6)
      o.push([i, (1 / (K[i] || 1e-9)) | 0, base[i].toFixed(1), lad[i].toFixed(1), cre[i].toFixed(4)].join(','));
    return o.join(' | ');
  },
  S,
  R,
  sun,
  M,
  landM,
  roadM,
  BM,
  get cal() {
    return cal;
  },
  get bands() {
    return EST.bands;
  },
  cam,
  MU,
  GEN,
  montarAudio,
  Motor,
  rev,
  sonar,
  Mu,
  paso,
  VOL,
  sfx,
  mezclar,
  Qm,
  D,
  premiar,
  tocar,
  flama: () => flama(EST.b, EST.me.escape),
  lavar: () => lavar(EST.me),
  cifrar,
  descifrar,
  aGrabacion,
  tac: EST.tac,
  get reto() {
    return EST.reto;
  },
  get rec() {
    return EST.rec;
  },
  get STAGES() {
    return EST.STAGES;
  },
  ESC,
  ponerCaja,
  tick,
  start,
  cambiar: (i) => preparar(i),
  render: dibujar,
  repetir,
  apagarFX,
  volver,
  /* para las pruebas: arma un tramo con otro clima, como si lo pidiera una sala */
  probarClima: (i, c, reg = {}) => {
    EST.mode = 'amigo';
    EST.norma = limpiaNormas({ clima: c, ...reg });
    preparar(i);
  },
  EST,
  limpiaNormas,
  golpe: (v) => danar(EST.b, 0, 0, 2, new T.Vector3(0, 0, -1), v, 'arbol'),
  get b() {
    return EST.b;
  },
  get me() {
    return EST.me;
  },
  get riv() {
    return EST.riv;
  },
  obstacles,
  probar: (sd, tm, sk = 1, re = null) => {
    cargarTrazo({ seed: sd, tema: tm, name: '', id: '', real: re });
    const q = fresh(START, 0),
      w = [];
    let s = 0,
      mv = 0,
      air = 0,
      hit = 0;
    while (q.s < EST.FIN && s < 400) {
      step(q, bot(q, sk));
      s += DT;
      mv = max(mv, q.v);
      air = max(air, q.airT);
      for (const g of q.golpes) hit = max(hit, g.vi);
      q.golpes.length = 0;
      if (q.pide) {
        q.pide = false;
        w.push(q.s | 0);
        recolocar(q);
        s += 5;
      }
      if (!isFinite(q.P.x)) {
        w.push('NaN');
        break;
      }
    }
    return [EST.N, +s.toFixed(1), (mv * 3.6) | 0, +air.toFixed(2), +hit.toFixed(1), w.join(' ')];
  },
  MUGRE,
  cuad: () => EST.notes.slice(0, 30).map((n, i) => n.s + ' ' + frase(i)[0]),
  dust,
  nF,
  pb: () => EST.me.pb,
  manchar: (n, a) => manchar(EST.me, n, '#6a4028', a),
  sv,
  vestir: () => vestir(),
  show: (p) => show(p),
  _ad: (d, n) => {
    for (let i = 0; i < n; i++) adaptar(ritmo(d));
  },
  get esc() {
    return [+EST.esc.toFixed(2), cal, R.domElement.width, +paso0.toFixed(4)];
  },
  info: () => [
    EST.state,
    +EST.t.toFixed(1),
    EST.b.s | 0,
    +(EST.b.d || 0).toFixed(1),
    (EST.b.v * 3.6) | 0,
    EST.b.m.g,
    EST.b.rpm | 0,
    EST.order,
    +EST.b.dn.tot.toFixed(2),
    R.info.render.calls,
    R.info.render.triangles,
  ],
  setS: (s, v, d = 0) => {
    const q = fresh(s, d);
    EST.b.P.copy(q.P);
    EST.b.Q.copy(q.Q);
    EST.b.A.set(0, 0, 0);
    espejo(EST.b);
    EST.b.V.set(sin(EST.b.h) * v, 0, cos(EST.b.h) * v);
    EST.b.m.g = marchaPara(v);
    EST.b.m.om = v / RR;
    EST.b.m.we = EST.b.m.om * CAJA[EST.b.m.g + 1] * (EST.b.rel || 1);
    EST.b.i = q.i;
    EST.b.s = q.s;
    EST.b.d = q.d;
    espejo(EST.b);
  },
  alt: (x, z) => Y(x, z),
  tris: () => {
    let n = 0,
      c = 0;
    S.traverseVisible((o) => {
      if (o.isMesh) {
        const g = o.geometry;
        n += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
        c++;
      }
    });
    return [n | 0, c];
  },
  bot,
  pasos: () => ({ anc: [...anc], rios: rios.map((q) => ({ ...q })), llanos }),
  /* pone el carro en un punto, a cierta velocidad y rumbo */
  lanzar: (s, d, v, giro = 0) => {
    const q = fresh(s, d, {});
    q.V.set(sin(q.h + giro) * v, 0, cos(q.h + giro) * v);
    q.m.g = max(1, marchaPara(v));
    return q;
  },
  /* ¿hay algo dibujado por encima del suelo en este sitio? Rayos hacia abajo dentro del radio */
  dibujado: (x, z, r) => {
    const R0 = new T.Raycaster(),
      ab = new T.Vector3(0, -1, 0),
      L = EST.W.children.filter((o) => o.material !== landM && o.material !== roadM && !o.isLine);
    for (let k = 0; k < 17; k++) {
      const a = k * 2.4,
        q = r * (k / 17) ** 0.5,
        px = x + cos(a) * q,
        pz = z + sin(a) * q,
        y = Y(px, pz);
      R0.set(new T.Vector3(px, y + 60, pz), ab);
      if (R0.intersectObjects(L, true).some((h) => h.point.y > y + 0.12)) return true;
    }
    return false;
  },
  sectores: () => sectores.map((q) => [q.s, q.p.n]),
  agarre: (s, d) => ({ ...agarre(s, d, {}) }),
  pisoEn: (s, d) => pisoEn(s, d).n,
  terreno: (x, z, i) => ground(x, z, i),
  /* banco de pruebas en llano: tm es el nombre de un piso */
  banco: (tm, mod) => {
    cargarTrazo({ seed: -1, tema: 'tierra', pisos: [[0, tm]], name: '', id: '' });
    chA.fill(0);
    const o = {},
      nu = () => {
        const q = fresh(100, 0, mod == null ? {} : ficha(MOD[mod]));
        for (let i = 0; i < 60; i++) step(q, { quieto: true, gas: 0.8 });
        return q;
      };
    let q = nu(),
      s = 0;
    while (q.v < 27.78 && s < 20) {
      step(q, { gas: 1 });
      s += DT;
    }
    o.c100 = +s.toFixed(2);
    if (mod != null) {
      const z = nu();
      let t = 0;
      o.c60 = o.c140 = 0;
      while (t < 24 && z.s < EST.N - 40) {
        step(z, { gas: 1 });
        t += DT;
        if (!o.c60 && z.v > 16.67) o.c60 = +t.toFixed(2);
        if (!o.c140 && z.v > 38.9) o.c140 = +t.toFixed(2);
        o.punta = +max(o.punta || 0, z.v * 3.6).toFixed(0);
      }
      o.fin = [+t.toFixed(1), z.s | 0, EST.N];
    }
    const s0 = q.s;
    while (q.v > 1 && s < 40) {
      step(q, { brake: 1 });
      s += DT;
    }
    o.freno100 = +(q.s - s0).toFixed(1);
    for (const v of [14, 22]) {
      q = nu();
      while (q.v < v) step(q, { gas: 1 });
      for (let i = 0; i < 30; i++) step(q, { gas: 0.25 });
      let st = 0,
        t9 = 0,
        mx = 0,
        g = 0,
        n = 0;
      const h0 = q.h;
      for (let i = 0; i < 240; i++) {
        st = min(1, st + DT * RAPIDEZ());
        step(q, { steer: st, gas: 0.55 });
        const w = -q.A.y;
        mx = max(mx, w);
        if (!t9 && abs(ang(q.h - h0)) > 0.26) t9 = i * DT;
        if (i > 90) {
          g += (abs(w) * q.vel) / 9.81;
          n++;
        }
      }
      o['v' + v] = {
        giro15grados: +t9.toFixed(2),
        omegaMax: +mx.toFixed(2),
        g: +(g / n).toFixed(2),
        deriva: +(ang(atan2(q.vx, q.vz) - q.h) * 57.3).toFixed(0),
        kmh: (q.v * 3.6) | 0,
      };
    }
    return JSON.stringify(o);
  },
  /* tiempo de cada modelo en un tramo con el mismo piloto automático */
  cronos: (k) => {
    cargarTrazo(EST.STAGES[k]);
    return MOD.map((m) => {
      const q = fresh(START - 3, 0, ficha(m));
      let s = 0;
      while (q.s < EST.FIN && s < 500) {
        step(q, bot(q, 1));
        s += DT;
        q.golpes.length = 0;
        if (q.pide) {
          q.pide = false;
          recolocar(q);
          s += 5;
        }
      }
      return s;
    });
  },
  get notes() {
    return EST.notes;
  },
  get lag() {
    return lag;
  },
  keys,
};
/* avisos del guardado: dañado al leer, o el navegador no deja escribir */
const avisar = () => {
  const t = AVISO.guardar || AVISO.leer;
  $('avi').textContent = t;
  $('avi').hidden = !t;
};
let ready = false;
const go = () => {
  if (ready) return;
  ready = true;
  EST.STAGES = STC;
  tarjetas();
  vestir();
  fantasma();
  // con el modo de la última vez la pista ya sale con su ancho y «Arrancar» no la arma otra vez
  if (sv.modo === 'race' || sv.modo === 'hab') EST.mode = 'race';
  const i = clamp(sv.stage | 0, 0, EST.STAGES.length - 1);
  document.querySelectorAll('.st')[i].setAttribute('aria-pressed', true);
  try {
    preparar(i);
  } catch (e) {
    // si el tramo guardado no se deja preparar, se entra por el primero
    if (!i) throw e;
    console.error(e);
    preparar(0);
  }
  avisar();
  arranque.listo = true;
  arranque.quitar();
  $('go').disabled = false;
  textoGo();
  show('home');
  entrarPorEnlace();
  recibirReto();
  requestAnimationFrame(loop);
  setTimeout(() => {
    const c = $('carga');
    c.style.opacity = 0;
    c.style.pointerEvents = 'none';
    setTimeout(() => c.remove(), 700);
  }, 500);
};
(document.fonts && document.fonts.load ? document.fonts.load('italic 900 40px Kanit') : Promise.resolve()).then(
  () => setTimeout(go, 80),
  go,
);
setTimeout(go, 1800);
