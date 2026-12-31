import { fundir } from '../vehiculos/fusion.js';
import * as T from 'three';
import { CASC } from '../datos/vehiculos.js';
import { acabado } from './estrellas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { S } from '../render/escena.js';
import { hacerCarro } from '../vehiculos/modelo_carro.js';
import { hacerMoto } from '../vehiculos/modelo_moto.js';
import { armarVisor } from '../vehiculos/moto.js';
import { armarParabrisas } from '../vehiculos/parabrisas.js';
import { LUZ, acabar } from '../vehiculos/pintura.js';
import { armarRotura } from '../vehiculos/rotura.js';
import { tirar } from '../vehiculos/taller.js';

export const fantasma = () => {
  if (EST.gh) tirar(EST.gh);
  EST.gh = EST.VEH
    ? hacerMoto({ c1: 0xffffff, c2: 0xffffff, n: '', ghost: true })
    : hacerCarro({ c1: 0xffffff, c2: 0xffffff, n: '', ghost: true });
  S.add(EST.gh.root);
  EST.gh.root.visible = false;
};
export const ESP = () => (EST.VEH ? { moto: 1, mm: sv.mm } : {});
/* con más de un vehículo en pista, el camino es más ancho */
export const ancha = () => EST.mode === 'race' || EST.mode === 'amigo';
export const claveP = () => (EST.VEH ? 'm' : 'c') + (ancha() ? 1 : 0);
export const vestir = () => {
  if (EST.me) tirar(EST.me);
  if (EST.VEH) {
    EST.me = hacerMoto({
      c1: sv.c1,
      c2: sv.c2,
      c3: sv.c3,
      rc: sv.rcm,
      n: sv.n,
      mm: sv.mm,
      md: sv.md,
      cas: sv.cas < 0 ? null : CASC[sv.cas][1],
      aca: acabado(),
    });
    armarVisor(EST.me);
    if (EST.me.Mo.faro) {
      EST.me.luz = new T.Mesh(new T.CircleGeometry(0.075, 16).translate(0, 0.99, 0.7), LUZ([2.6, 2.4, 1.9]));
      EST.me.fork.add(EST.me.luz);
    }
    S.add(EST.me.root);
    return;
  }
  EST.me = hacerCarro({
    fino: 1,
    c1: sv.c1,
    c2: sv.c2,
    c3: sv.c3,
    n: sv.n,
    cart: sv.pat,
    mod: sv.mod,
    dis: sv.dis,
    ale: sv.ale,
    rn: sv.rn,
    rc: sv.rc,
    vd: sv.vd,
    emb: sv.emb,
    nom: sv.nom,
  });
  if (acabado()) for (const m of [EST.me.pin.g, EST.me.pin.gf]) acabar(m, acabado());
  EST.me.far = sv.far;
  EST.me.mio = true;
  armarRotura(EST.me);
  armarParabrisas(EST.me);
  // el interior, el capó, el parabrisas y la carrocería cambian según la cámara y los golpes
  fundir(EST.me, [EST.me.In, EST.me.piezas.capo && EST.me.piezas.capo.G, EST.me.vid, EST.me.cuerpo, EST.me.banda]);
  S.add(EST.me.root);
};
