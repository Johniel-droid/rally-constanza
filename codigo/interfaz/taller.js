import * as T from 'three';
import { ALE, CASC, DIS, DISM, EMB, MOD, MOTOS, RINN, VID } from '../datos/vehiculos.js';
import { vestir } from '../juego/garaje.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, clamp, floor } from '../nucleo/mate.js';

const CO = [
  0xe8431c, 0xc4202c, 0xf2a516, 0xe9d23a, 0x2f8f3a, 0x14857c, 0x3fa3c9, 0x1d5fb8, 0x1d3f86, 0x7a3aa0, 0xc92f5e,
  0x6b4a30, 0xf1ece0, 0x8d9296, 0x25272b,
];
const CR3 = [0xd9a13a, 0xe8e6df, 0x2a2c2e, 0xc92f2f, 0x1d5fb8, 0x2f8f3a, 0xe8431c, 0x9aa1a6];
/* garaje: cada fila cambia una pieza y el carro se rearma al momento */
export const barras = () => {
  const m = EST.VEH ? MOTOS[sv.mm] : MOD[sv.mod],
    v = EST.VEH
      ? ['Potencia', 'Agarre en tierra', 'Agarre en barro', 'Control en el aire', 'Suspensión'].map((n, i) => [
          n,
          (m.b[i] - 0.66) / 0.32,
        ])
      : ['Potencia', 'Agarre en tierra', 'Agarre en asfalto', 'Derrape', 'Resistencia'].map((n, i) => [
          n,
          (m.b[i] - 0.62) / 0.36,
        ]);
  $('gst').innerHTML = v
    .map(([n, x]) => `<span>${n}</span><i><b style="width:${Math.round(clamp(x, 0.08, 1) * 100)}%"></b></i>`)
    .join('');
  $('gde').textContent = m.d;
};
/* colores de serie: se ponen solos al cambiar de modelo, salvo que ya hayas pintado el carro a tu gusto */
const deSerie = () =>
  [[0xf1ece0, 0xe8431c, 0xf4efe2], ...MOD.map((m) => m.col), ...MOTOS.map((m) => m.col)].some(
    (q) => q[0] === sv.c1 && q[1] === sv.c2 && q[2] === sv.c3,
  );
export const serie = () => {
  const m = EST.VEH ? MOTOS[sv.mm] : MOD[sv.mod];
  [sv.c1, sv.c2, sv.c3] = m.col;
  if (EST.VEH) {
    sv.rcm = m.col[3];
    sv.md = 0;
    sv.cas = -1;
  } else {
    sv.rc = m.col[3];
    sv.dis = m.ds;
    sv.rn = m.rs;
    sv.ale = 1;
  }
  save();
  pinG();
  vestir();
};
export let pinG = () => {};
const FIL = [
  ['mod', 'Modelo', MOD.map((m) => m.n)],
  ['mm', 'Modelo', MOTOS.map((m) => m.n), 1],
  ['md', 'Diseño', DISM, 1],
  ['cas', 'Casco', ['Como la moto', ...CASC.map((q) => q[0])], 1],
  ['dis', 'Diseño', DIS],
  ['ale', 'Alerón', ALE],
  ['rn', 'Rines', RINN],
  ['vd', 'Vidrios', VID.map((v) => v[0])],
  ['emb', 'Emblema', EMB],
  ['pat', 'Patrocinador', ['Café Cordillera', 'Taller El Moro', 'Fresas Valle Nuevo', 'Gomas Yaque']],
  ['far', 'Faros extra', ['Solo de noche', 'Siempre']],
];
for (const [k, n, L] of FIL) {
  const d = document.createElement('div');
  d.className = 'fil ' + (FIL.find((q) => q[0] === k)[3] ? 'solo-m' : 'solo-c');
  const des = k === 'cas' ? 1 : 0;
  d.innerHTML = `<span>${n}</span><button aria-label="${n}: anterior">‹</button><output></output><button aria-label="${n}: siguiente">›</button>`;
  const [a, z] = d.querySelectorAll('button'),
    o = d.querySelector('output'),
    pin = () => {
      o.textContent = L[sv[k] + des] || L[0];
    },
    go = (q) => {
      sv[k] = ((sv[k] + des + q + L.length) % L.length) - des;
      save();
      pin();
      vestir();
      if (k === 'mod' || k === 'mm') barras();
      if ((k === 'mod' || k === 'mm') && deSerie()) serie();
    };
  a.onclick = () => go(-1);
  z.onclick = () => go(1);
  pin();
  $(k === 'mod' || k === 'mm' ? 'gmo' : 'gfi').append(d);
}
barras();
[
  ['s1', 'c1', CO],
  ['s2', 'c2', CO],
  ['s3', 'c3', CO],
  ['s4', 'rc', CR3],
  ['s5', 'rcm', CR3],
].forEach(([id, k, L]) => {
  L.forEach((v) => {
    const q = document.createElement('button'),
      h = '#' + new T.Color(v).getHexString();
    q.style.background = h;
    q.setAttribute('aria-label', 'Color ' + h);
    q.setAttribute('aria-pressed', sv[k] === v);
    q.onclick = () => {
      sv[k] = v;
      save();
      vestir();
      [...$(id).children].forEach((o, i) => o.setAttribute('aria-pressed', L[i] === v));
    };
    $(id).append(q);
  });
});
$('num').value = sv.n;
$('num').oninput = () => {
  const v = $('num').value.replace(/\D/g, '').slice(0, 3);
  $('num').value = v;
  sv.n = v || '1';
  save();
  vestir();
};
$('nom').value = sv.nom;
$('nom').oninput = () => {
  sv.nom = $('nom').value.toUpperCase().slice(0, 14);
  save();
  vestir();
};
pinG = () => {
  {
    const F = FIL.filter((q) => q[0] !== 'mod' && q[0] !== 'mm');
    document
      .querySelectorAll('#gfi .fil')
      .forEach((d, i) => (d.querySelector('output').textContent = F[i][2][sv[F[i][0]] + (F[i][0] === 'cas' ? 1 : 0)]));
  }
  [
    ['s1', 'c1', CO],
    ['s2', 'c2', CO],
    ['s3', 'c3', CO],
    ['s4', 'rc', CR3],
    ['s5', 'rcm', CR3],
  ].forEach(([id, k, L]) => [...$(id).children].forEach((o, i) => o.setAttribute('aria-pressed', L[i] === sv[k])));
};
$('azar').onclick = () => {
  const r = (n) => floor(Math.random() * n);
  Object.assign(sv, {
    md: r(4),
    cas: r(7) - 1,
    rcm: CR3[r(8)],
    dis: r(8),
    ale: r(4),
    rn: r(5),
    vd: r(5),
    emb: r(9),
    pat: r(4),
    c1: CO[r(15)],
    c2: CO[r(15)],
    c3: CO[r(15)],
    rc: CR3[r(8)],
  });
  save();
  pinG();
  vestir();
};
$('ser').onclick = serie;
export const migrar = () => {
  if (sv.fab === 2) return;
  if (sv.mm === 2) sv.mm = 5;
  const viejo = deSerie();
  sv.fab = 2;
  if (viejo) {
    if (EST.VEH) {
      sv.pc = { 0: MOD[sv.mod].col.slice(0, 3) };
      [sv.c1, sv.c2, sv.c3, sv.rcm] = MOTOS[sv.mm].col;
    } else {
      const m = MOD[sv.mod];
      [sv.c1, sv.c2, sv.c3, sv.rc] = m.col;
      sv.dis = m.ds;
      sv.rn = m.rs;
      sv.ale = 1;
    }
  }
  save();
  pinG();
  document
    .querySelectorAll('#gmo .fil')
    .forEach((d, k) => (d.querySelector('output').textContent = k ? MOTOS[sv.mm].n : MOD[sv.mod].n));
  barras();
};
