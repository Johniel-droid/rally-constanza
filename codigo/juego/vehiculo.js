import { soltarRuedas } from '../vehiculos/fusion.js';
import { STC, STM } from '../datos/tramos.js';
import { MOD, MOTOS } from '../datos/vehiculos.js';
import { pinG } from '../interfaz/taller.js';
import { tarjetas } from '../interfaz/tramos.js';
import { fantasma, vestir } from './garaje.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { tirar } from '../vehiculos/taller.js';

export const ponerVeh = (v) => {
  v = v ? 1 : 0;
  if (v !== EST.VEH) {
    sv.pc = sv.pc || {};
    sv.pc[EST.VEH] = [sv.c1, sv.c2, sv.c3];
    const q = sv.pc[v] || (v ? MOTOS[sv.mm] : MOD[sv.mod]).col;
    [sv.c1, sv.c2, sv.c3] = q;
    setTimeout(() => pinG());
  }
  sv.veh = EST.VEH = v ? 1 : 0;
  EST.STAGES = EST.VEH ? STM : STC;
  sv.stage = Math.min(sv.stage, EST.STAGES.length - 1);
  tarjetas();
  save();
  document.body.dataset.veh = EST.VEH ? 'moto' : 'carro';
  vestir();
  fantasma();
  EST.rm.forEach(tirar);
  soltarRuedas();
  EST.rm = [];
  EST.rmK = '';
  EST.riv = [];
};
