import * as T from 'three';
import { ALE, DIS, EMB, MOD, RINN, VID } from '../datos/vehiculos.js';
import { FORMAS } from '../datos/formas.js';
import { ACABADOS, TOPE, total } from '../juego/estrellas.js';
import { vestir } from '../juego/garaje.js';
import { CARAS, CASCOS, COPILOTOS, CUERPOS, DISENOS, PIELES, TRAJES, VISORES, pilotoDe } from '../datos/pilotos.js';
import { mirarInterior, pararPiloto } from '../camara/posar.js';
import {
  ADORNOS,
  AROS,
  BUTACAS,
  CAMBIOS,
  FRENTES,
  JAULAS,
  LUCES,
  PALANCAS,
  PARTES_IN,
  RELOJES,
  interiorDe,
} from '../datos/interiores.js';
import { EST } from '../nucleo/estado.js';
import { pestanas } from './pestanas.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, coma, floor } from '../nucleo/mate.js';

const CO = [
  0xe8431c, 0xc4202c, 0xf2a516, 0xe9d23a, 0x2f8f3a, 0x14857c, 0x3fa3c9, 0x1d5fb8, 0x1d3f86, 0x7a3aa0, 0xc92f5e,
  0x6b4a30, 0xf1ece0, 0x8d9296, 0x25272b,
];
const CR3 = [0xd9a13a, 0xe8e6df, 0x2a2c2e, 0xc92f2f, 0x1d5fb8, 0x2f8f3a, 0xe8431c, 0x9aa1a6];
/* garaje: cada fila cambia una pieza y el carro se rearma al momento. Las cifras son las medidas en pista con ese carro;
   la barra lo compara con los demás, y la marca es el promedio */
const CIFRAS = [
  ['0 a 100 km/h', (m) => m.m[0], (v) => coma(v) + ' s', -1],
  ['Velocidad máxima', (m) => m.m[1], (v) => v + ' km/h', 1],
  ['Frenado desde 100', (m) => m.m[2], (v) => Math.round(v) + ' m', -1],
  ['Agarre en asfalto', (m) => m.m[3], (v) => v.toFixed(2).replace('.', ',') + ' g', 1],
  ['Agarre en tierra', (m) => m.m[4], (v) => v.toFixed(2).replace('.', ',') + ' g', 1],
  [
    'Rapidez al girar',
    (m) => m.agi,
    (v) => ['Lenta', 'Normal', 'Rápida', 'Muy rápida'][v < 1 ? 0 : v < 1.1 ? 1 : v < 1.25 ? 2 : 3],
    1,
  ],
  [
    'Derrape',
    (m) => m.der,
    (v) => ['Poco', 'Normal', 'Bastante', 'Mucho'][v < 0.9 ? 0 : v < 1.1 ? 1 : v < 1.35 ? 2 : 3],
    1,
  ],
  ['Aguante', (m) => 1 / m.du, (v) => ['Frágil', 'Normal', 'Fuerte'][v < 0.8 ? 0 : v < 1.04 ? 1 : 2], 1],
];
export const barras = () => {
  const m = MOD[sv.mod];
  $('gst').innerHTML = CIFRAS.map(([n, f, t, s]) => {
    const l = MOD.map(f),
      a = Math.min(...l),
      z = Math.max(...l),
      u = (v) => 12 + 88 * (s > 0 ? (v - a) / (z - a) : (z - v) / (z - a)),
      me = l.reduce((x, v) => x + u(v), 0) / l.length;
    return `<span>${n}</span><i style="--m:${me.toFixed(0)}%"><b style="width:${u(f(m)).toFixed(0)}%"></b></i><em>${t(f(m))}</em>`;
  }).join('');
  $('gde').innerHTML = `<b>${m.n}.</b> ${m.d}`;
};
/* colores de serie: se ponen solos al cambiar de modelo, salvo que ya hayas pintado el carro a tu gusto */
const deSerie = () =>
  [[0xf1ece0, 0xe8431c, 0xf4efe2], ...MOD.map((m) => m.col)].some(
    (q) => q[0] === sv.c1 && q[1] === sv.c2 && q[2] === sv.c3,
  );
export const serie = () => {
  const m = MOD[sv.mod];
  [sv.c1, sv.c2, sv.c3] = m.col;
  sv.rc = m.col[3];
  sv.dis = m.ds;
  sv.rn = m.rs;
  sv.ale = 1;
  save();
  pinG();
  vestir();
};
export let pinG = () => {};
const FIL = [
  ['dis', 'Diseño', DIS],
  ['ale', 'Alerón', ALE],
  ['rn', 'Rines', RINN],
  ['vd', 'Vidrios', VID.map((v) => v[0])],
  ['emb', 'Emblema', EMB],
  ['pat', 'Patrocinador', ['Café Cordillera', 'Taller El Moro', 'Fresas Valle Nuevo', 'Gomas Yaque']],
  ['far', 'Faros extra', ['Solo de noche', 'Siempre']],
  ['aca', 'Acabado', ACABADOS.map((q) => q[0])],
];
for (const [k, n, L] of FIL) {
  const d = document.createElement('div');
  d.className = 'fil';
  d.innerHTML = `<span>${n}</span><button aria-label="${n}: anterior">‹</button><output></output><button aria-label="${n}: siguiente">›</button>`;
  const [a, z] = d.querySelectorAll('button'),
    o = d.querySelector('output'),
    pin = () => {
      o.textContent = L[sv[k]] || L[0];
      if (k === 'aca') {
        const falta = ACABADOS[sv.aca][1] - total();
        o.classList.toggle('cerrado', falta > 0);
        $('gac').textContent =
          falta > 0
            ? `${ACABADOS[sv.aca][0]} se abre con ${ACABADOS[sv.aca][1]} estrellas. Llevas ${total()} de ${TOPE}.`
            : `Llevas ${total()} de ${TOPE} estrellas. Se ganan con los retos de cada tramo.`;
      }
    },
    go = (q) => {
      sv[k] = (sv[k] + q + L.length) % L.length;
      save();
      pin();
      vestir();
    };
  a.onclick = () => go(-1);
  z.onclick = () => go(1);
  pin();
  $('gfi').append(d);
  if (k === 'aca') $('gar').addEventListener('click', pin);
}
/* tira de modelos: la silueta sale de la misma forma con la que se arma el carro */
const silueta = (F) => {
  const x = (z) => ((2.35 - z) * 20).toFixed(1),
    y = (h) => ((1.52 - h) * 20).toFixed(1),
    p = (L) => L.map(([z, h]) => x(z) + ' ' + y(h)).join('L'),
    C = F.cab,
    en = (L, z) => L.reduce((a, q) => (Math.abs(q[0] - z) < Math.abs(a[0] - z) ? q : a))[1],
    alza = (L) => [...L].sort((a, b) => b[0] - a[0]),
    capo = alza(F.yc).filter((q) => q[0] > C.zA),
    techo = alza(C.yr).filter((q) => q[0] <= C.zB + 0.05 && q[0] >= C.zC - 0.1),
    cola = alza(F.yc).filter((q) => q[0] < C.zD),
    R = F.ala.R,
    bajo = en(F.yb, 0),
    arco = (c) => `L${x(c - R)} ${y(bajo)}A${R * 20} ${R * 20} 0 0 1 ${x(c + R)} ${y(bajo)}`;
  return `<svg viewBox="0 0 94 31" aria-hidden="true"><path d="M${p([[F.zF, en(F.yb, F.zF)], ...capo, [C.zA, en(F.yc, C.zA)], ...techo, [C.zD, en(F.yc, C.zD)], ...cola, [F.zR, en(F.yb, F.zR)]])}${arco(-1.23)}${arco(1.27)}Z"/><path class="v" d="M${p(
    [
      [C.zA - 0.16, en(F.ys, C.zA) + 0.06],
      [C.zB - 0.02, en(C.yr, C.zB) - 0.07],
      [C.zC, en(C.yr, C.zC) - 0.08],
      [C.zD + 0.2, en(F.ys, C.zD) + 0.06],
    ],
  )}Z"/><circle cx="${x(1.27)}" cy="${y(0.36)}" r="6.6"/><circle cx="${x(-1.23)}" cy="${y(0.36)}" r="6.6"/></svg>`;
};
const MO = MOD.map((m, i) => {
  const b = document.createElement('button');
  b.innerHTML = silueta(FORMAS[i]) + `<span>${m.n.split(' ')[0]}</span>`;
  b.setAttribute('aria-label', m.n);
  b.onclick = () => {
    const de = deSerie();
    sv.mod = i;
    save();
    marca();
    barras();
    if (de) serie();
    else vestir();
  };
  $('gmo').append(b);
  return b;
});
const marca = () => MO.forEach((b, i) => b.setAttribute('aria-pressed', i === sv.mod));
marca();
barras();
pestanas('gat', 'garage', (k) => {
  EST.hojaG = k;
  if (k === 'piloto') {
    pintaPiloto();
    pararPiloto();
  }
  if (k === 'interior') pintaInterior();
});
[
  ['s1', 'c1', CO],
  ['s2', 'c2', CO],
  ['s3', 'c3', CO],
  ['s4', 'rc', CR3],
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
    const F = FIL;
    document
      .querySelectorAll('#gfi .fil')
      .forEach((d, i) => (d.querySelector('output').textContent = F[i][2][sv[F[i][0]]]));
  }
  [
    ['s1', 'c1', CO],
    ['s2', 'c2', CO],
    ['s3', 'c3', CO],
    ['s4', 'rc', CR3],
  ].forEach(([id, k, L]) => [...$(id).children].forEach((o, i) => o.setAttribute('aria-pressed', L[i] === sv[k])));
};
$('azar').onclick = () => {
  const r = (n) => floor(Math.random() * n);
  // en la pestaña del piloto, solo cambia el piloto
  if (EST.hojaG === 'interior')
    return ponInterior({
      re: r(RELOJES.length),
      ca: r(FRENTES.length),
      ar: r(AROS.length),
      as: r(BUTACAS.length),
      ja: r(JAULAS.length),
      pa: r(PALANCAS.length),
      ad: r(ADORNOS.length),
      cm: r(2),
      lu: r(LUCES.length),
      ct: [...CO, ...NEGROS][r(17)],
      cf: CO[r(15)],
      cj: [...CO, ...NEGROS][r(17)],
      cc: CO[r(15)],
      cv: CO[r(15)],
    });
  if (EST.hojaG === 'piloto')
    return ponPiloto({
      ...sv.pi,
      ca: r(CASCOS.length),
      cd: r(DISENOS.length),
      vi: r(VISORES.length),
      td: r(TRAJES.length),
      k1: CO[r(15)],
      k2: CO[r(15)],
      t1: CO[r(15)],
      t2: CO[r(15)],
      gu: CO[r(15)],
    });
  Object.assign(sv, {
    dis: r(DIS.length),
    ale: r(4),
    rn: r(RINN.length),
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
/* ── piloto e interior ── filas para la forma y una sola paleta: primero se escoge qué parte se pinta */
const panel = ({ filas: F, partes: P, leer, poner, colores, ids: [iF, iP, iS] }) => {
  const filas = F.map(([k, n, L]) => {
    const d = document.createElement('div');
    d.className = 'fil';
    d.innerHTML = `<span>${n}</span><button aria-label="${n}: anterior">‹</button><output></output><button aria-label="${n}: siguiente">›</button>`;
    const [a, z] = d.querySelectorAll('button'),
      go = (q) => poner(k, (leer()[k] + q + L.length) % L.length);
    a.onclick = () => go(-1);
    z.onclick = () => go(1);
    $(iF).append(d);
    return () => (d.querySelector('output').textContent = L[leer()[k]]);
  });
  let parte = P[0][0];
  const partes = P.map(([k, n]) => {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => {
      parte = k;
      EST.parteG = k;
      pinta();
    };
    $(iP).append(b);
    return [k, b];
  });
  const pinta = () => {
    const q = leer();
    filas.forEach((f) => f());
    for (const [k, b] of partes) b.setAttribute('aria-pressed', k === parte);
    $(iS).replaceChildren(
      ...colores(parte).map((v) => {
        const b = document.createElement('button'),
          h = '#' + new T.Color(v).getHexString();
        b.style.background = h;
        b.setAttribute('aria-label', 'Color ' + h);
        b.setAttribute('aria-pressed', q[parte] === v);
        b.onclick = () => poner(parte, v);
        return b;
      }),
    );
  };
  return pinta;
};
const NEGROS = [0x1b1d20, 0x3a3f45];
const pintaPiloto = panel({
  ids: ['gpi', 'gpp', 'gps'],
  filas: [
    ['ca', 'Casco', CASCOS],
    ['cd', 'Dibujo', DISENOS],
    ['vi', 'Visor', VISORES],
    ['td', 'Traje', TRAJES],
    ['cu', 'Cuerpo', CUERPOS],
    ['ba', 'Cara', CARAS],
    ['co', 'Copiloto', COPILOTOS],
  ],
  partes: [
    ['k1', 'Casco'],
    ['k2', 'Dibujo'],
    ['t1', 'Traje'],
    ['t2', 'Franjas'],
    ['gu', 'Guantes'],
    ['pl', 'Piel'],
  ],
  leer: () => pilotoDe(sv),
  poner: (k, v) => ponPiloto({ ...sv.pi, [k]: v }),
  colores: (k) => (k === 'pl' ? PIELES : [...CO, NEGROS[0]]),
});
const ponPiloto = (pi) => {
  sv.pi = pi;
  save();
  vestir();
  pararPiloto();
  pintaPiloto();
};
$('gpr').onclick = () => {
  const { k1, k2, t1, t2, ...resto } = sv.pi || {};
  ponPiloto(resto);
};
/* de qué lado se mira: lo de las butacas, hacia atrás; lo demás, hacia el tablero */
const ATRAS = new Set(['as', 'ja', 'ct', 'cf', 'cj']);
const pintaInterior = panel({
  ids: ['gii', 'gip', 'gis'],
  filas: [
    ['re', 'Relojes', RELOJES],
    ['ca', 'Tablero', FRENTES],
    ['ar', 'Volante', AROS],
    ['cm', 'Cambios', CAMBIOS],
    ['pa', 'Palanca', PALANCAS],
    ['as', 'Butacas', BUTACAS],
    ['ja', 'Jaula', JAULAS],
    ['ad', 'Muñeco', ADORNOS],
    ['lu', 'Luz', LUCES],
  ],
  partes: PARTES_IN,
  leer: () => interiorDe(sv.mod, sv.inr, [sv.c1, sv.c2, sv.c3]),
  poner: (k, v) => {
    EST.parteG = k;
    ponInterior({ ...sv.inr, [k]: v });
  },
  colores: () => [...CO, ...NEGROS],
});
/* paletas o palanca: es del interior de cada carro, pero también se cambia en Ajustes, y en el celular mueve los botones */
const pintaCambios = () => {
  const q = interiorDe(sv.mod, sv.inr, []).cm;
  $('cmb').firstElementChild.textContent = CAMBIOS[q];
  document.body.dataset.cm = q;
};
const ponInterior = (q) => {
  sv.inr = q;
  save();
  vestir();
  pintaInterior();
};
$('cmb').onclick = () => {
  ponInterior({ ...sv.inr, cm: 1 - interiorDe(sv.mod, sv.inr, []).cm });
};
mirarInterior.cerca = () => EST.parteG === 'ad';
mirarInterior.atras = () => ATRAS.has(EST.parteG);
$('ser').onclick = () =>
  EST.hojaG === 'piloto' ? ponPiloto({}) : EST.hojaG === 'interior' ? ponInterior({}) : serie();
pintaPiloto();
pintaInterior();
pintaCambios();
EST.alVestir = pintaCambios; // cada carro trae lo suyo
