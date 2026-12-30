import { ESCUELA } from '../nucleo/estado.js';
import { audio, sfx } from '../audio/mezcla.js';
import { AUTO, CAJA, DT, RPS, RR, VMAX, motorNuevo, tren } from '../fisica/base.js';
import { ponerCaja } from './caja.js';
import { show } from './paneles.js';
import { inicio } from '../juego/pausa.js';
import { start } from '../juego/salida.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, PI, abs, clamp, cos, hypot, lerp, max, min, sin } from '../nucleo/mate.js';

/* ═════════ ESCUELA DE CAMBIOS ═════════
   Un banco de pruebas con el mismo motor, embrague y caja de la pista. Se aprende haciendo: cada paso se
   marca solo cuando lo logras, y cada error explica qué pasó. */
export const ESC = (() => {
  const q = (ESCUELA.q = {
    on: false,
    les: sv.les || 0,
    paso: 0,
    ke: {},
    ped: { emb: 0, gas: 0, fre: 0 },
    emb: 0,
    m: motorNuevo(),
    t: 0,
    vis: 0,
    road: 0,
    max: 0,
  });
  const kmh = () => q.m.om * RR * 3.6,
    rpm = () => q.m.we * RPS,
    g = () => q.m.g;
  const LEC = [
    {
      t: 'Los tres pedales',
      i: 'De izquierda a derecha: embrague, freno y gas. El embrague separa el motor de las ruedas: pisado, el motor gira libre; arriba, mueve el carro.',
      p: [
        ['Pisa el embrague hasta el fondo y mira cómo se separan los discos', () => q.emb > 0.92],
        ['Suéltalo y mira cómo se vuelven a juntar', () => q.emb < 0.06 && q.vis > 0.4],
        ['En neutro, dale gas: suben las rpm pero el carro no se mueve', () => g() === 0 && rpm() > 2400],
        ['Suelta el gas', () => (q.gas || 0) < 0.05 && rpm() < 1600],
      ],
      ini: () => poner(0, 0),
    },
    {
      t: 'Arrancar sin que se cale',
      i: 'Con el motor unido a ruedas quietas, se ahoga y se apaga: eso es calar. El truco es soltar el embrague poco a poco, con algo de gas.',
      p: [
        ['Pisa el embrague a fondo', () => q.emb > 0.9],
        ['Con el embrague pisado, mete 1.ª', () => g() === 1],
        [
          'Dale un poco de gas: entre 1500 y 3500 rpm',
          () => g() === 1 && rpm() > 1500 && rpm() < 3500 && (q.gas || 0) > 0.05,
        ],
        ['Suelta el embrague despacio hasta rodar a 15 km/h', () => g() === 1 && q.emb < 0.15 && kmh() > 15],
      ],
      ini: () => poner(0, 0),
    },
    {
      t: 'Subir de marcha',
      i: 'Cada marcha tiene un tope. Cuando la aguja llega a la zona verde alta, suelta el gas, pisa el embrague, mueve la palanca y vuelve a acelerar. En una marcha más alta, las rpm bajan y el carro sigue ganando velocidad.',
      p: [
        ['Acelera en 1.ª hasta la zona verde (4000 a 6500 rpm)', () => g() === 1 && rpm() > 4000],
        ['Embrague, mete 2.ª y suelta el embrague', () => g() === 2 && q.emb < 0.2 && kmh() > 18],
        ['Repite: verde otra vez y mete 3.ª', () => g() === 3 && q.emb < 0.2],
        ['Llega a 80 km/h', () => kmh() > 80],
      ],
      ini: () => poner(1, 18),
    },
    {
      t: 'Frenar y bajar de marcha',
      i: 'Para una curva: primero frena, después baja la marcha. Si bajas demasiado rápido, las ruedas obligan al motor a pasarse de vueltas (zona roja), y eso lo rompe.',
      p: [
        ['Vas en 4.ª. Frena hasta menos de 65 km/h', () => kmh() < 65 && kmh() > 8],
        ['Embrague, mete 3.ª y suelta', () => g() === 3 && q.emb < 0.2],
        ['Sigue frenando hasta menos de 42 km/h', () => kmh() < 42 && kmh() > 8],
        ['Mete 2.ª y sal acelerando hasta 55 km/h', () => g() === 2 && q.emb < 0.2 && kmh() > 55],
      ],
      ini: () => poner(4, 115),
    },
    {
      t: '¿Subo, bajo o me quedo?',
      i: 'El oído ayuda: si el motor grita, sube; si tiembla y no jala, baja.',
      quiz: [
        {
          q: 'Vas en 2.ª, a fondo en una recta. El motor grita.',
          rpm: 6700,
          g: 2,
          r: 1,
          x: 'A 6700 rpm ya no hay más fuerza: en 3.ª sigues ganando velocidad.',
        },
        {
          q: 'Subes una loma en 4.ª. El carro tiembla y pierde velocidad.',
          rpm: 1500,
          g: 4,
          r: -1,
          x: 'A 1500 rpm el motor casi no tiene fuerza. En 3.ª suben las rpm y vuelve a jalar.',
        },
        {
          q: 'Sales de una curva en 3.ª y el carro empuja con fuerza.',
          rpm: 4300,
          g: 3,
          r: 0,
          x: 'A 4300 rpm está en su punto más fuerte. Aprovéchalo y sube cuando llegues a unas 6300.',
        },
        {
          q: 'Viene una horquilla. Ya frenaste a 40 km/h y sigues en 4.ª.',
          rpm: 2000,
          g: 4,
          r: -1,
          x: 'Baja a 2.ª antes de girar, para salir de la curva con fuerza.',
        },
      ],
    },
  ];
  function poner(ga, v) {
    q.m = motorNuevo();
    q.m.g = ga;
    q.m.om = v / 3.6 / RR;
    q.m.we = ga ? max(95, q.m.om * CAJA[ga + 1]) : 95;
    q.emb = 0;
    q.vis = 0;
  }
  const aviso = (x, mal) => {
    const e = $('eav');
    e.textContent = x;
    e.className = mal ? 'mal' : '';
    q.av = mal ? 5 : 3.2;
  };
  /* palanca en H */
  const PO = { '-1': [2, 1], 0: [1, 0.5], 1: [0, 0], 2: [0, 1], 3: [1, 0], 4: [1, 1], 5: [2, 0] },
    px = (k) => [30 + PO[k][0] * 50, 26 + PO[k][1] * 88];
  function meter(k) {
    if (!q.on || LEC[q.les].quiz) return;
    k = +k;
    if (k === q.m.g) return;
    const v = kmh();
    if (k !== 0 && q.emb < 0.55) {
      sfx('rasca', { v: 0.7 });
      $('hsv').classList.remove('tie');
      void $('hsv').getBoundingClientRect();
      $('hsv').classList.add('tie');
      aviso('Rascó: los engranajes giran a distinta velocidad. Pisa el embrague y prueba otra vez.', 1);
      return;
    }
    if (k === -1 && v > 4) {
      sfx('rasca', { v: 0.7 });
      aviso('La reversa solo entra con el carro parado.', 1);
      return;
    }
    if (k > 0 && v / 3.6 > VMAX(k) * 1.03) {
      aviso(
        `Vas muy rápido para la ${k}.ª: el motor pasaría de ${Math.round(((v / 3.6 / RR) * CAJA[k + 1] * RPS) / 100) * 100} rpm. Frena primero.`,
        1,
      );
      sfx('rasca', { v: 0.4 });
      return;
    }
    q.m.g = k;
    sfx('cambio', { v: 0.8, eco: 0 });
    if (k > 1 && v < VMAX(k) * 3.6 * 0.16)
      aviso(`En ${k}.ª y tan lento, el motor no tiene fuerza. Usa una más baja.`, 1);
  }
  const H0 = $('hsv');
  H0.innerHTML =
    '<path d="M30 26V114M80 26V114M130 26V114M30 70H130" fill="none" stroke="#06120f" stroke-width="17" stroke-linecap="round"/><path d="M30 26V114M80 26V114M130 26V114M30 70H130" fill="none" stroke="#2c5a4e" stroke-width="9" stroke-linecap="round"/>' +
    Object.keys(PO)
      .filter((k) => k !== '0')
      .map(
        (k) =>
          `<g class="pos" data-g="${k}"><circle cx="${px(k)[0]}" cy="${px(k)[1]}" r="21" fill="#fff" fill-opacity="0"/><text x="${px(k)[0] + (k === '-1' ? 0 : 0)}" y="${px(k)[1] + (PO[k][1] ? 31 : -17)}" text-anchor="middle" font-size="17" font-family="Kanit,Arial" font-weight="700" font-style="italic" fill="#fff3da">${k === '-1' ? 'R' : k}</text></g>`,
      )
      .join('') +
    '<circle id="hk" r="16" fill="#ff7d1f" stroke="#fff3da" stroke-width="3"/>';
  const pt = (e) => {
      const r = H0.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 160, ((e.clientY - r.top) / r.height) * 166 - 10];
    },
    cerca = ([x, y]) => {
      let b2 = '0',
        d = 1e9;
      for (const k in PO) {
        const [a, c] = px(k),
          w = hypot(a - x, c - y);
        if (w < d) {
          d = w;
          b2 = k;
        }
      }
      return b2;
    };
  let arr = null;
  H0.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio();
    H0.setPointerCapture(e.pointerId);
    arr = pt(e);
  });
  H0.addEventListener('pointermove', (e) => {
    if (arr) arr = pt(e);
  });
  const fin = (e) => {
    if (!arr) return;
    const k = cerca(pt(e));
    arr = null;
    meter(k);
  };
  H0.addEventListener('pointerup', fin);
  H0.addEventListener('pointercancel', () => (arr = null));
  /* pedales: más abajo = más pisado */
  document.querySelectorAll('#ped [data-p]').forEach((e) => {
    const k = e.dataset.p,
      s = (v) => {
        q.ped[k] = v;
        e.dataset.t = v > 0 ? 1 : '';
      },
      mv = (ev) => {
        const r = e.getBoundingClientRect();
        s(clamp(((ev.clientY - r.top) / r.height) * 1.25, 0.05, 1));
      };
    e.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      audio();
      e.setPointerCapture(ev.pointerId);
      mv(ev);
    });
    e.addEventListener('pointermove', (ev) => {
      if (e.dataset.t) mv(ev);
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, () => s(0));
  });
  const TE = {
    ArrowUp: 'gas',
    KeyW: 'gas',
    ArrowDown: 'fre',
    KeyS: 'fre',
    KeyC: 'emb',
    ShiftLeft: 'emb',
    ShiftRight: 'emb',
  };
  const tecla = (e, ab) => {
    if (!q.on) return false;
    const k = TE[e.code];
    if (k) {
      q.ke[k] = ab;
      e.preventDefault();
      return true;
    }
    if (!ab || e.repeat) return false;
    if (/^Digit[0-5]$/.test(e.code)) {
      meter(e.code[5]);
      return true;
    }
    if (e.code === 'KeyR') {
      meter(-1);
      return true;
    }
    if (e.code === 'KeyN') {
      meter(0);
      return true;
    }
    if (e.code === 'KeyE' && q.m.g < 5) {
      meter(q.m.g + 1);
      return true;
    }
    if (e.code === 'KeyQ' && q.m.g > 0) {
      meter(q.m.g - 1);
      return true;
    }
    return false;
  };
  /* dibujo del interior */
  const dib = $('trv');
  dib.innerHTML = `<defs><linearGradient id="me" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9d2d2"/><stop offset="1" stop-color="#76868a"/></linearGradient></defs>
   <rect x="8" y="34" width="104" height="92" rx="9" fill="#14342c" stroke="#3d6f63" stroke-width="2"/><g id="pis"></g><path d="M22 112H98" stroke="url(#me)" stroke-width="7"/><path d="M98 80H150" stroke="url(#me)" stroke-width="9"/>
   <g id="vol1"></g><g id="dis"><g id="dir2"></g></g><path id="ej2" d="M196 80H232" stroke="url(#me)" stroke-width="9"/>
   <rect x="228" y="26" width="112" height="108" rx="9" fill="#14342c" stroke="#3d6f63" stroke-width="2"/><g id="en1"></g><g id="en2"></g><path d="M340 106H398" stroke="url(#me)" stroke-width="9"/><g id="rue"></g><path d="M356 126H444" stroke="#8a4f2c" stroke-width="5"/><path id="pol" d="" stroke="#c98a4e" stroke-width="3" stroke-linecap="round" fill="none"/>
   <g font-family="Kanit,Arial" font-size="14" fill="#d5e2da" text-anchor="middle"><text x="60" y="150">Motor</text><text x="172" y="150">Embrague</text><text x="284" y="150">Caja: <tspan id="tma">neutro</tspan></text><text x="400" y="150">Ruedas</text></g><text id="tes" x="172" y="20" font-family="Kanit,Arial" font-size="14" font-weight="700" fill="#ff7d1f" text-anchor="middle"></text>`;
  const dent = (cx, cy, r, n, a, c) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const t = a + (i / n) * 2 * PI,
        w = (PI / n) * 0.5;
      for (const [u, k] of [
        [-w * 1.5, r - 3],
        [-w * 0.8, r + 4],
        [w * 0.8, r + 4],
        [w * 1.5, r - 3],
      ])
        d += (d ? 'L' : 'M') + (cx + cos(t + u) * k).toFixed(1) + ' ' + (cy + sin(t + u) * k).toFixed(1);
    }
    return `<path d="${d}Z" fill="${c}" stroke="#06120f" stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="5" fill="#06120f"/><path d="M${cx} ${cy}L${(cx + cos(a) * (r - 6)).toFixed(1)} ${(cy + sin(a) * (r - 6)).toFixed(1)}" stroke="#06120f" stroke-width="3"/>`;
  };
  let am = 0,
    aw = 0;
  const pintar = (dt) => {
    const L = LEC[q.les];
    am += q.m.we * dt * 0.16;
    aw += q.m.om * dt * 0.5;
    const ex = q.emb,
      sep = ex * 17,
      sl = clamp(abs(q.m.resb || 0) / 160, 0, 1) * (1 - ex) * (q.m.g ? 1 : 0);
    $('pis').innerHTML = [0, 1, 2, 3]
      .map((i) => {
        const y = 62 + 12 * sin(am * 1.6 + (i % 3 ? PI : 0)),
          x = 26 + i * 20;
        return `<path d="M${x + 7} ${y + 12}L${x + 7 + 5 * cos(am * 1.6 + (i % 3 ? PI : 0))} 112" stroke="#8b9a9c" stroke-width="3"/><rect x="${x}" y="${y}" width="15" height="15" rx="2" fill="${q.m.on && sin(am * 0.8 + i * 1.57) > 0.86 ? '#ff9a3c' : '#d6dede'}"/>`;
      })
      .join('');
    const disco = (x, a, c) => {
      let r = '';
      for (let i = 0; i < 5; i++) {
        const y = 80 + 34 * sin(a + i * PI * 0.4);
        if (cos(a + i * PI * 0.4) > 0) r += `<path d="M${x - 4} ${y.toFixed(1)}h8" stroke="#06120f" stroke-width="3"/>`;
      }
      return (
        `<rect x="${x - 6}" y="42" width="12" height="76" rx="4" fill="${c}" stroke="#06120f" stroke-width="1.5"/>` + r
      );
    };
    const cal = `rgb(255,${Math.round(125 + 90 * sl)},${Math.round(31 + 110 * sl)})`;
    $('vol1').innerHTML = disco(158, am, cal);
    const ad = q.m.g ? aw * (CAJA[q.m.g + 1] / 17.4) * 5 : am * (1 - ex);
    $('dis').setAttribute('transform', `translate(${sep} 0)`);
    $('dir2').innerHTML = disco(172, ad, '#fff3da');
    $('ej2').setAttribute('d', `M${178 + sep} 80H232`);
    $('tes').textContent =
      ex > 0.85
        ? 'Separados: el motor gira libre'
        : ex > 0.12
          ? 'Resbalando: pasa parte de la fuerza'
          : q.m.g
            ? 'Unidos: el motor mueve las ruedas'
            : 'Unidos, pero en neutro';
    const ga = q.m.g,
      R1 = ga ? (ga === -1 ? 15 : 11 + ga * 3.7) : 18,
      R2 = 44 - R1,
      y1 = 36 + (ga ? R1 : 18);
    $('en1').innerHTML = dent(284, y1, R1, Math.round(R1 / 2), ad * 0.7, '#ff7d1f');
    $('en2').innerHTML = dent(
      284,
      ga ? y1 + R1 + R2 + 2 : 110,
      ga ? R2 : 13,
      Math.round((ga ? R2 : 13) / 2),
      -ad * 0.7 * (ga ? R1 / R2 : 0),
      '#d9e2df',
    );
    $('tma').textContent = ga === 0 ? 'neutro' : ga < 0 ? 'reversa' : ga + '.ª';
    let sp = '';
    for (let i = 0; i < 6; i++) {
      const t = aw * 2 + (i * PI) / 3;
      sp += `M400 92L${(400 + cos(t) * 22).toFixed(1)} ${(92 + sin(t) * 22).toFixed(1)}`;
    }
    $('rue').innerHTML =
      `<circle cx="400" cy="92" r="32" fill="#1b1a19"/><circle cx="400" cy="92" r="23" fill="#2f3437"/><path d="${sp}" stroke="#d9a13a" stroke-width="5"/><circle cx="400" cy="92" r="5" fill="#d9a13a"/>`;
    const v = kmh();
    $('pol').setAttribute(
      'd',
      v > 4
        ? [0, 1, 2]
            .map((i) => {
              const u = (q.t * 2.2 + i / 3) % 1;
              return `M${364 - u * 16} ${120 - u * 12}h${-(3 + min(14, v * 0.12)).toFixed(0)}`;
            })
            .join('')
        : '',
    );
    const [hx, hy] = arr || px(q.m.g);
    const k = $('hk');
    k.setAttribute('cx', clamp(hx, 22, 138));
    k.setAttribute('cy', clamp(hy, 18, 122));
    const r = L.quiz && q.paso < L.quiz.length ? L.quiz[q.paso].rpm + 40 * sin(q.t * 30) : rpm(),
      u = clamp(r / 8000, 0, 1);
    $('eag').setAttribute('transform', `rotate(${-120 + 240 * u} 80 80)`);
    $('erp').textContent = Math.round(r / 50) * 50;
    $('ekm').textContent = L.quiz ? '' : Math.round(abs(kmh())) + ' km/h';
    for (const [id, vv] of [
      ['emb', q.emb],
      ['fre', q.ped.fre || (q.ke.fre ? 1 : 0)],
      ['gas', q.gas || 0],
    ])
      $('p-' + id).style.height = (vv * 100).toFixed(0) + '%';
    q.road += q.m.om * RR * dt;
    $('eca').style.backgroundPositionX = `${-q.road * 9}px,${-q.road * 3}px`;
  };
  const arco = (a, c, k) => {
    const P = (u) => {
      const t = ((-210 + (240 * u) / 8000) * PI) / 180;
      return `${(80 + cos(t) * 62).toFixed(1)} ${(80 + sin(t) * 62).toFixed(1)}`;
    };
    return `<path d="M${P(a)}A62 62 0 ${((c - a) / 8000) * 240 > 180 ? 1 : 0} 1 ${P(c)}" stroke="${k}" stroke-width="11" fill="none"/>`;
  };
  $('eta').innerHTML =
    arco(0, 1600, '#5a7f86') +
    arco(1600, 4000, '#cfd9c4') +
    arco(4000, 6500, '#58c46a') +
    arco(6500, 8000, '#e5432a') +
    [0, 1, 2, 3, 4, 5, 6, 7, 8]
      .map((i) => {
        const t = ((-210 + 30 * i) * PI) / 180;
        return `<text x="${80 + cos(t) * 44}" y="${85 + sin(t) * 44}" font-size="14" text-anchor="middle" font-family="Kanit,Arial" fill="#fff3da">${i}</text>`;
      })
      .join('') +
    '<g id="eag"><path d="M80 88V26" stroke="#ff7d1f" stroke-width="5" stroke-linecap="round"/></g><circle cx="80" cy="80" r="8" fill="#fff3da"/><text id="erp" x="80" y="122" font-size="19" font-weight="700" text-anchor="middle" font-family="Kanit,Arial" fill="#fff3da"></text><text x="80" y="137" font-size="13" text-anchor="middle" font-family="Kanit,Arial" fill="#bcd0c6">rpm</text>';
  function lista() {
    const L = LEC[q.les];
    $('etl').textContent = q.les + 1 + '. ' + L.t;
    $('ein').textContent = L.i;
    $('banco').hidden = !!L.quiz;
    $('equ').hidden = !L.quiz;
    $('epa').innerHTML = '';
    $('elk').innerHTML = LEC.map(
      (l, i) =>
        `<button data-l="${i}" aria-pressed="${i === q.les}" aria-label="Lección ${i + 1}: ${l.t}">${(sv.lh || [])[i] ? '✓' : i + 1}</button>`,
    ).join('');
    $('elk')
      .querySelectorAll('button')
      .forEach((e) => (e.onclick = () => abrir(+e.dataset.l)));
    if (L.quiz) {
      if (q.paso >= L.quiz.length) {
        logrado();
        return;
      }
      const Q = L.quiz[q.paso];
      $('eqt').textContent = Q.q;
      $('eqr').textContent = '';
      $('eqb').innerHTML = [
        ['Subir marcha', 1],
        ['Quedarme', 0],
        ['Bajar marcha', -1],
      ]
        .map((o) => `<button class="b" data-r="${o[1]}"><span>${o[0]}</span></button>`)
        .join('');
      $('eqb')
        .querySelectorAll('button')
        .forEach(
          (e) =>
            (e.onclick = () => {
              const ok = +e.dataset.r === Q.r;
              $('eqr').textContent = (ok ? 'Correcto. ' : 'No. ') + Q.x;
              sfx(ok ? 'parcial' : 'rasca', { v: 0.5 });
              $('eqb').innerHTML = '<button class="b main"><span>Seguir</span></button>';
              $('eqb').firstChild.onclick = () => {
                q.paso++;
                lista();
              };
            }),
        );
    } else
      $('epa').innerHTML = L.p
        .map((p, i) => `<li class="${i < q.paso ? 'ok' : i === q.paso ? 'ya' : ''}">${p[0]}</li>`)
        .join('');
  }
  function logrado() {
    sv.lh = sv.lh || [];
    sv.lh[q.les] = 1;
    save();
    sfx('perfecto', { v: 0.7 });
    if (LEC[q.les].quiz) {
      $('eqt').textContent = 'Ya sabes cuándo cambiar.';
      $('eqr').textContent =
        'Ahora en la pista. En «Secuencial» el carro pisa el embrague por ti; en «Manual» lo haces todo.';
      $('eqb').innerHTML =
        '<button class="b main" data-m="semi"><span>Pista, secuencial</span></button><button class="b" data-m="manual"><span>Pista, manual</span></button>';
      $('eqb')
        .querySelectorAll('button')
        .forEach(
          (e) =>
            (e.onclick = () => {
              ponerCaja(e.dataset.m);
              cerrar();
              start('tt');
            }),
        );
    } else {
      aviso('¡Lección lograda!');
      $('esg').hidden = false;
    }
  }
  function abrir(i) {
    q.on = true;
    q.les = sv.les = clamp(i, 0, LEC.length - 1);
    save();
    q.paso = 0;
    q.ok = false;
    $('esg').hidden = true;
    $('eav').textContent = '';
    const L = LEC[q.les];
    if (L.ini) L.ini();
    lista();
    show('escuela');
  }
  const cerrar = () => {
    q.on = false;
    q.ke = {};
    q.ped = { emb: 0, gas: 0, fre: 0 };
  };
  $('esg').onclick = () => abrir(q.les + 1);
  $('ere').onclick = () => abrir(q.les);
  $('ecl').onclick = () => {
    cerrar();
    inicio();
  };
  function tick2(dt) {
    if (!q.on) return;
    q.t += dt;
    const L = LEC[q.les],
      ob = q.ped.emb || (q.ke.emb ? 1 : 0);
    q.emb = q.ped.emb
      ? lerp(q.emb, q.ped.emb, min(1, dt * 22))
      : q.emb < ob
        ? min(ob, q.emb + dt * 7)
        : max(ob, q.emb - dt * 0.95);
    q.gas = lerp(
      q.gas || 0,
      q.ped.gas || (q.ke.gas ? (q.m.g === 0 || q.emb > 0.5 ? 0.4 : 0.85) : 0),
      min(1, dt * (q.ke.gas ? 7 : 9)),
    );
    const fr = q.ped.fre || (q.ke.fre ? 0.7 : 0),
      m = q.m;
    if (!L.quiz) {
      let r = dt;
      while (r > 1e-4) {
        const h = min(r, DT);
        tren(
          m,
          q.gas,
          q.emb,
          h,
          9 + AUTO.masa * RR * RR,
          (o) => clamp(o * 30, -1, 1) * (fr * 2900 + 48) + o * RR * abs(o * RR) * 0.5 * RR,
        );
        if (abs(m.om) < 0.05 && !m.g) m.om = 0;
        r -= h;
        if (m.calo) {
          sfx('calado', { v: 0.9 });
          aviso(
            'Se caló: el motor se ahogó porque el embrague subió muy rápido o faltó gas. Pisa el embrague y arranca solo.',
            1,
          );
        }
      }
      if (!m.on && q.emb > 0.7) {
        q.ar = (q.ar || 0) + dt;
        if (q.ar > 0.4) {
          if (q.ar < 0.9 && !q.ars) {
            sfx('arranque', { v: 0.7 });
            q.ars = 1;
          }
          if (q.ar > 1.05) {
            m.on = true;
            m.we = 110;
            q.ar = 0;
            q.ars = 0;
          }
        }
      }
      if (q.emb > 0.9) q.vis = 1;
      if (rpm() > 7250 && !q.lim) {
        q.lim = 1;
        aviso('El motor llegó al tope y corta la chispa para protegerse. Toca subir de marcha.', 1);
      }
      if (rpm() < 6000) q.lim = 0;
      if (q.av > 0 && (q.av -= dt) <= 0) $('eav').textContent = '';
      if (q.paso < L.p.length && L.p[q.paso][1]()) {
        q.paso++;
        sfx('parcial', { v: 0.45 });
        lista();
        if (q.paso >= L.p.length && !q.ok) {
          q.ok = true;
          logrado();
        }
      }
    }
    pintar(dt);
  }
  return { q, abrir, cerrar, tick: tick2, tecla, LEC, meter, kmh, rpm };
})();
