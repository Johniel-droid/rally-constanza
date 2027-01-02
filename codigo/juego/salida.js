import { fundir, soltarRuedas } from '../vehiculos/fusion.js';
import { azar, sembrar } from '../nucleo/azar.js';
import { audio } from '../audio/mezcla.js';
import { placeCam } from '../camara/camara.js';
import { cineOff } from '../camara/meta.js';
import { pil } from '../camara/piloto.js';
import { GUIA, PACE, RIV } from '../datos/reglas.js';
import { IGUAL, MOD, ficha } from '../datos/vehiculos.js';
import { DANO, fresh } from '../fisica/base.js';
import { pintarRivales } from '../interfaz/mapa.js';
import { show } from '../interfaz/paneles.js';
import { ropas } from './duelo.js';
import { DU, amigo, corrido, rivales, yo } from './mesa.js';
import { aplicaNormas, cajaDe } from './normas.js';
import { claveP } from './garaje.js';
import { ponerDano } from './dano_rally.js';
import { pintarDano } from './golpes.js';
import { subirSiSobra } from '../render/calidad.js';
import { armarHab } from './habilidades.js';
import { prepararLargada } from './largada.js';
import { preparar } from './preparar.js';
import { restaurar } from '../mundo/pacas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { $, floor, fmt } from '../nucleo/mate.js';
import { SP, START } from '../pistas/pista.js';
import { borrarHuella } from '../render/clima.js';
import { S } from '../render/escena.js';
import { calentar } from '../render/calentar.js';
import { pilotoDe, rivalDe } from '../datos/pilotos.js';
import { hacerCarro } from '../vehiculos/modelo_carro.js';
import { limpiarParabrisas } from '../vehiculos/parabrisas.js';
import { reparar, tirar } from '../vehiculos/taller.js';

export let sps = [];
export function start(m) {
  if (typeof m === 'string') {
    EST.conHab = m === 'hab';
    EST.mode = EST.conHab ? 'race' : m;
  }
  subirSiSobra();
  if (claveP() !== EST.pistaK) preparar(sv.stage, true);
  sembrar(EST.semilla ?? (Math.random() * 2 ** 31) | 0);
  audio();
  const race = EST.mode === 'race',
    duo = amigo(),
    ellos = duo ? rivales() : [],
    vestidos = duo ? ropas(ellos) : [],
    par = (y) => pos(DU.sal.q.indexOf(y)),
    casa = duo && DU.sal.h === yo(),
    pos = (i) => [START - 3 - 6.2 * floor(i / 2), i % 2 ? 1.85 : -1.85];
  // los modelos de los rivales sirven de una carrera a otra; se rehacen al cambiar de tipo o de amigo
  const rk = race ? 'race' : duo ? JSON.stringify(vestidos) : EST.rmK;
  if (rk !== EST.rmK && EST.rm.length) {
    EST.rm.forEach(tirar);
    soltarRuedas();
    EST.rm = [];
  }
  EST.rmK = rk;
  if (duo && !EST.rm.length)
    EST.rm = vestidos.map((a) => {
      const o = hacerCarro({ ...a, cart: a.pat, pil: pilotoDe(a) });
      S.add(o.root);
      fundir(o);
      return o;
    });
  if (race && !EST.rm.length)
    EST.rm = RIV.map((q, i) => {
      const o = hacerCarro({
        c1: q[0],
        c2: q[1],
        n: q[2],
        cart: i,
        mod: q[3],
        dis: q[4],
        c3: q[5],
        ale: 1 + (i % 3),
        rn: i % 5,
        rc: [0xd9a13a, 0xe8e6df, 0x2a2c2e, 0xd8d9da, 0xc92f2f][i % 5],
        emb: [0, 3, 6, 2, 7, 1, 8][i],
        vd: i % 2,
        pil: rivalDe(i, q[0], q[1]),
      });
      S.add(o.root);
      fundir(o);
      return o;
    });
  restaurar();
  aplicaNormas(duo && EST.norma ? { ...EST.norma } : null);
  const r = EST.reg,
    md = r && r.carro === 'igual' ? IGUAL : MOD[sv.mod],
    dn = r ? r.dano : sv.dano;
  DANO.real = dn === 'real';
  // en Carnaval los golpes vienen de las habilidades: el carro no se daña
  EST.hab = duo ? !!r && r.hab === 'si' : race && EST.conHab;
  if (EST.hab) DANO.real = false;
  DANO.no = dn === 'no' || EST.hab;
  EST.abierto = false;
  EST.fueraT = 0;
  EST.b = fresh(...(race ? pos(6) : duo ? par(yo()) : [START - 3, 0]), {
    modo: cajaDe(),
    guia: r && r.guia !== 'libre' ? (r.guia === 'si' ? 1 : 0) : GUIA[sv.guia ?? 0],
    ...ficha(md),
  });
  EST.b.lane = 0;
  // con ventaja, uno sale después
  EST.b.para = r && r.vent !== '0' && (r.vent[0] === 'c') === !casa ? +r.vent[1] : 0;
  EST.paraN = 0;
  EST.pasM = [];
  EST.pasO = [];
  EST.riv = race
    ? RIV.map((q, i) =>
        fresh(...pos(i < 6 ? i : 7), {
          lane: [-1.2, 1.2, -0.4, 1.5, 0.4, -1.6, 0.9][i],
          ...ficha(MOD[q[3]]),
          fza: MOD[q[3]].pot,
          duro: 0.55,
          rt: 0.36 - (PACE[sv.level] - 0.84) * 1.25 + (azar() - 0.5) * 0.42,
          pace: PACE[sv.level] + [0.02, -0.01, 0.0, -0.03, -0.045, -0.02, -0.06][i],
        }),
      )
    : [];
  if (duo) EST.riv = ellos.map((y) => fresh(...par(y), { red: 1, viejo: true, de: y }));
  sps = SP();
  [EST.me, ...EST.rm].forEach(reparar);
  EST.me.fat = 0;
  EST.caA = null;
  cineOff();
  if (pil) {
    pil.on = 0;
    pil.G.visible = false;
  }
  limpiarParabrisas(EST.me);
  EST.me.pb.col = '';
  EST.golpeT = 99;
  $('golpeV').style.opacity = 0;
  EST.rm.forEach((m) => (m.root.visible = race || duo));
  borrarHuella();
  EST.rrec = race ? RIV.map(() => []) : duo ? ellos.map(() => []) : [];
  EST.rep = null;
  EST.repN = 0;
  EST.gol = [];
  EST.zona = [0, 0, 0, 0];
  pintarDano();
  if (EST.cp) ponerDano(EST.cp.d);
  $('rep').hidden = true;
  prepararLargada();
  armarHab();
  EST.t = 0;
  EST.cd = duo ? 0.2 - corrido() : 4.7;
  EST.said = 4;
  EST.rec = [];
  EST.spl = [];
  EST.state = 'count';
  EST.camH = EST.b.h;
  EST.acc = 0;
  EST.order = race ? RIV.length + 1 : 1;
  EST.mira = 0;
  $('poc').textContent = duo ? DU.sal.q.length : RIV.length + 1;
  pintarRivales();
  EST.nextN = 0;
  EST.canto = 0;
  EST.dvI = 1;
  EST.dvS = null;
  EST.recS = null;
  EST.cals = 0;
  EST.stS = 0;
  $('pos').hidden = !race && !duo && !EST.cp;
  if (EST.cp) EST.order = 1 + EST.cp.T.slice(1).filter((x) => x < EST.cp.T[0]).length;
  show('');
  $('hud').hidden = false;
  document.body.classList.add('run');
  document.activeElement && document.activeElement.blur();
  $('clock').textContent = fmt(0);
  $('delta').textContent = '';
  $('clock').style.opacity = 0;
  $('note').style.opacity = 0;
  placeCam(1);
  calentar();
  EST.gaS = EST.frS = 0;
}
