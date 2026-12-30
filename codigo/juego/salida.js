import { azar, sembrar } from "../nucleo/azar.js";
import { audio } from "../audio/mezcla.js";
import { placeCam } from "../camara/camara.js";
import { cineOff } from "../camara/meta.js";
import { pil } from "../camara/piloto.js";
import { GUIA, PACE, RIV } from "../datos/reglas.js";
import { MOD, MOTOS } from "../datos/vehiculos.js";
import { DANO, fresh } from "../fisica/base.js";
import { show } from "../interfaz/paneles.js";
import { ESP, claveP } from "./garaje.js";
import { pintarDano } from "./golpes.js";
import { preparar } from "./preparar.js";
import { restaurar } from "../mundo/pacas.js";
import { EST } from "../nucleo/estado.js";
import { sv } from "../nucleo/guardado.js";
import { $, floor, fmt } from "../nucleo/mate.js";
import { SP, ST, START, TH } from "../pistas/pista.js";
import { borrarHuella } from "../render/clima.js";
import { S } from "../render/escena.js";
import { hacerCarro } from "../vehiculos/modelo_carro.js";
import { hacerMoto } from "../vehiculos/modelo_moto.js";
import { limpiarParabrisas } from "../vehiculos/parabrisas.js";
import { reparar } from "../vehiculos/taller.js";

export let sps = [];
export function start(m) {
  if (typeof m === "string") EST.mode = m;
  if (claveP() !== EST.pistaK) preparar(sv.stage);
  sembrar(EST.semilla ?? (Math.random() * 2 ** 31) | 0);
  audio();
  const race = EST.mode === "race",
    pos = (i) =>
      ST.mx
        ? [START - 3, -3.15 + 0.9 * i]
        : [START - 3 - 6.2 * floor(i / 2), i % 2 ? 1.85 : -1.85];
  if (race && !EST.rm.length)
    EST.rm = RIV.map((q, i) => {
      const o = EST.VEH
        ? hacerMoto({
            c1: q[0],
            c2: q[1],
            c3: q[5],
            n: q[2],
            mm: i % 5,
            md: i % 4,
            rc: [0x2b2d30, q[1], 0xd9a13a][i % 3],
          })
        : hacerCarro({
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
          });
      S.add(o.root);
      return o;
    });
  restaurar();
  DANO.real = sv.dano === "real";
  EST.fueraT = 0;
  EST.b = fresh(...(race ? pos(6) : [START - 3, 0]), {
    modo: sv.caja,
    guia: GUIA[sv.guia ?? 0],
    pow: MOD[sv.mod].pot,
    muK: TH.liso ? MOD[sv.mod].as : MOD[sv.mod].ti,
    der: MOD[sv.mod].der,
    ...(MOD[sv.mod].du !== 1 ? { duro: MOD[sv.mod].du } : {}),
    ...(EST.VEH
      ? {
          ...ESP(),
          pow: 1,
          muK:
            ST.tema === "lodo" || ST.tema === "escarcha"
              ? MOTOS[sv.mm].ba
              : MOTOS[sv.mm].ti,
          duro: undefined,
        }
      : {}),
  });
  EST.b.lane = 0;
  EST.riv = race
    ? RIV.map((q, i) =>
        fresh(...pos(i < 6 ? i : 7), {
          lane: [-1.2, 1.2, -0.4, 1.5, 0.4, -1.6, 0.9][i],
          duro: 0.55,
          ...(EST.VEH ? { moto: 1, mm: i % 5, guia: 1 } : {}),
          rt: 0.05 + azar() * 0.3,
          pace:
            PACE[sv.level] + [0.02, -0.01, 0.0, -0.03, -0.045, -0.02, -0.06][i],
        }),
      )
    : [];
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
  EST.me.pb.col = "";
  EST.golpeT = 99;
  $("golpeV").style.opacity = 0;
  EST.rm.forEach((m) => (m.root.visible = race));
  borrarHuella();
  EST.rrec = race ? RIV.map(() => []) : [];
  EST.gol = [];
  EST.zona = [0, 0, 0, 0];
  pintarDano();
  $("rep").hidden = true;
  EST.t = 0;
  EST.cd = 4.7;
  EST.said = 4;
  EST.rec = [];
  EST.spl = [];
  EST.state = "count";
  EST.vtA = 1;
  $("vta").hidden = !ST.mx;
  $("vta").textContent = "Vuelta 1 de 2";
  EST.camH = EST.b.h;
  EST.acc = 0;
  EST.order = race ? RIV.length + 1 : 1;
  EST.nextN = 0;
  EST.canto = 0;
  EST.dvI = 1;
  EST.dvS = null;
  EST.recS = null;
  EST.cals = 0;
  EST.stS = 0;
  $("pos").hidden = !race && !EST.cp;
  if (EST.cp)
    EST.order = 1 + EST.cp.T.slice(1).filter((x) => x < EST.cp.T[0]).length;
  show("");
  $("hud").hidden = false;
  document.body.classList.add("run");
  document.activeElement && document.activeElement.blur();
  $("clock").textContent = fmt(0);
  $("delta").textContent = "";
  $("clock").style.opacity = 0;
  $("note").style.opacity = 0;
  placeCam(1);
  EST.gaS = EST.frS = 0;
}
