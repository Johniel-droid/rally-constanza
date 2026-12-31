import * as T from 'three';
import { DANO } from '../fisica/base.js';
import { EST } from '../nucleo/estado.js';
import { abs, max, min } from '../nucleo/mate.js';
import { abollar } from '../vehiculos/danos.js';
import { pintarDano } from './golpes.js';

/* ═════════ DAÑO QUE PASA DE UN TRAMO AL SIGUIENTE ═════════
   { m: motor, d: dirección, c: chapa, z: golpe por lado, r: ruedas (0 sana, 1 dañada, 2 perdida) } */
export const hayDano = (d) => !!d && (d.m > 0.03 || abs(d.d) > 0.015 || d.c > 0.05 || d.r.some(Boolean));
/* cómo llegó el carro a la meta */
export const tomarDano = () => {
  const b = EST.b,
    d = {
      m: +min(0.9, b.dn.motor).toFixed(3),
      d: +b.dn.dir.toFixed(4),
      c: +min(0.8, b.dn.tot).toFixed(3),
      z: EST.zona.map((v) => +min(1, v).toFixed(2)),
      r: [0, 1, 2, 3].map((i) => (b.llanta ? b.llanta[i] : 0)),
    };
  return hayDano(d) ? d : null;
};
/* sale con lo que no se arregló: la mecánica, el marcador y la carrocería abollada por donde estaba */
const LADO = [
  [0.35, 0.1, 2, 0, 0, -1],
  [-0.35, 0.1, -2, 0, 0, 1],
  [0.85, 0.1, 0.3, -1, 0, 0],
  [-0.85, 0.1, 0.3, 1, 0, 0],
];
export const ponerDano = (d) => {
  if (!hayDano(d) || DANO.no) return;
  const b = EST.b;
  b.dn = { motor: d.m, dir: d.d, tot: d.c };
  if (DANO.real && d.r.some(Boolean)) b.llanta = [...d.r];
  EST.zona = [...d.z];
  pintarDano();
  LADO.forEach(([x, y, z, nx, ny, nz], i) => {
    if (d.c < 0.05 || d.z[i] < 0.08) return;
    const g = {
      p: new T.Vector3(x, y, z),
      n: new T.Vector3(nx, ny, nz),
      sev: min(0.4, 0.08 + d.z[i] * 0.4),
      rueda: -1,
    };
    abollar(EST.me, { ...g, callado: 1 }, b);
  });
  if (b.llanta) EST.me.chueca = b.llanta.map((v) => (v ? 1 : 0));
  d.r.forEach((v, i) => {
    if (v === 2 && DANO.real) EST.me.rus[i].G.visible = false;
  });
};

/* ── la asistencia ── cada arreglo cuesta minutos y no alcanza para todo si el golpe fue grande */
export const MINUTOS = 20;
export const arreglos = (d) => {
  const n = d.r.filter(Boolean).length,
    p = d.r.some((v) => v === 2);
  return [
    d.r.some(Boolean) && {
      k: 'r',
      n: n > 1 ? 'Cambiar ' + n + ' ruedas' : 'Cambiar una rueda',
      q: p ? 'Sin ella el carro casi no se deja llevar' : 'Está doblada: el carro agarra menos',
      min: 3 + 3 * n,
    },
    d.m > 0.03 && {
      k: 'm',
      n: 'Motor',
      q: 'Ha perdido ' + Math.round(d.m * 60) + ' % de fuerza',
      min: 4 + Math.round(d.m * 16),
    },
    abs(d.d) > 0.015 && {
      k: 'd',
      n: 'Dirección',
      q: 'El carro se va hacia ' + (d.d > 0 ? 'la izquierda' : 'la derecha'),
      min: 5,
    },
    d.c > 0.05 && {
      k: 'c',
      n: 'Carrocería',
      q: 'Está ' + (d.c > 0.45 ? 'muy ' : '') + 'golpeada: aguanta menos el próximo choque',
      min: 3 + Math.round(d.c * 11),
    },
  ].filter(Boolean);
};
/* lo que recomienda el mecánico: en orden de importancia, mientras alcance */
export const consejo = (l) => {
  let q = MINUTOS;
  return l.filter((a) => a.min <= q && (q -= a.min) >= 0).map((a) => a.k);
};
export const arreglar = (d, ks) => {
  const o = { ...d, z: [...d.z], r: [...d.r] };
  if (ks.includes('r')) o.r = [0, 0, 0, 0];
  if (ks.includes('m')) o.m = 0;
  if (ks.includes('d')) o.d = 0;
  if (ks.includes('c')) {
    o.c = 0;
    o.z = [0, 0, 0, 0];
  }
  o.c = max(0, o.c);
  return hayDano(o) ? o : null;
};
