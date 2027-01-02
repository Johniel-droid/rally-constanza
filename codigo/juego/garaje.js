import { pilotoDe } from '../datos/pilotos.js';
import { fundir } from '../vehiculos/fusion.js';
import { acabado } from './estrellas.js';
import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { cieloDe } from './normas.js';
import { S } from '../render/escena.js';
import { hacerCarro } from '../vehiculos/modelo_carro.js';
import { armarParabrisas } from '../vehiculos/parabrisas.js';
import { acabar } from '../vehiculos/pintura.js';
import { armarRotura } from '../vehiculos/rotura.js';
import { tirar } from '../vehiculos/taller.js';

export const fantasma = () => {
  if (EST.gh) tirar(EST.gh);
  EST.gh = hacerCarro({ c1: 0xffffff, c2: 0xffffff, n: '', ghost: true });
  S.add(EST.gh.root);
  EST.gh.root.visible = false;
};
/* con más de un vehículo en pista, el camino es más ancho */
export const ancha = () => EST.mode === 'race' || EST.mode === 'amigo';
export const claveP = () => 'c' + (ancha() ? 1 : 0) + cieloDe();
export const vestir = () => {
  if (EST.me) tirar(EST.me);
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
    pil: pilotoDe(sv),
    inr: sv.inr,
  });
  if (acabado()) for (const m of [EST.me.pin.g, EST.me.pin.gf]) acabar(m, acabado());
  EST.me.far = sv.far;
  EST.me.mio = true;
  armarRotura(EST.me);
  armarParabrisas(EST.me);
  // el interior, el capó, el parabrisas y la carrocería cambian según la cámara y los golpes
  fundir(EST.me, [EST.me.In, EST.me.piezas.capo && EST.me.piezas.capo.G, EST.me.vid, EST.me.cuerpo, EST.me.banda]);
  S.add(EST.me.root);
  if (EST.alVestir) EST.alVestir();
};
