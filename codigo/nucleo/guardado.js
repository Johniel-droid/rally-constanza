import { VOL } from '../datos/ajustes.js';
import { EST } from './estado.js';

const KEY = 'rally-constanza-2';
export let sv = {};
try {
  sv = JSON.parse(localStorage.getItem(KEY));
  if (!sv) {
    sv = JSON.parse(localStorage.getItem('rally-constanza-1')) || {};
    sv.t = {};
  }
} catch (e) {}
sv = sv || {};
sv.t = sv.t || {};
sv = Object.assign(
  {
    c1: 0xf1ece0,
    c2: 0xe8431c,
    n: '25',
    level: 1,
    stage: 0,
    snd: true,
    caja: 'auto',
    coach: true,
    dano: 'real',
    c3: 0xf4efe2,
    mod: 0,
    dis: 0,
    ale: 1,
    rn: 0,
    rc: 0xd9a13a,
    vd: 0,
    emb: 0,
    pat: 1,
    far: 0,
    nom: '',
    veh: 0,
    mm: 0,
    md: 0,
    rcm: 0x2b2d30,
    cas: -1,
  },
  sv,
);
export const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(sv));
  } catch (e) {}
};
EST.sound = sv.snd;
Object.assign(VOL, sv.vol || {});
