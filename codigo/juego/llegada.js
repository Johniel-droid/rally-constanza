import { sfx } from '../audio/mezcla.js';
import { cineIni } from '../camara/meta.js';
import { ORD, RIV } from '../datos/reglas.js';
import { STC } from '../datos/tramos.js';
import { show } from '../interfaz/paneles.js';
import { cuadro } from '../interfaz/cuadro.js';
import { tarjetas } from '../interfaz/tramos.js';
import { medalla } from '../interfaz/ficha.js';
import { termina } from './duelo.js';
import { amigo, clasif, corrido, puesto, resultado } from './mesa.js';
import { cajaDe } from './normas.js';
import { cierreAmigo } from './duelo_fin.js';
import { premiar } from './estrellas.js';
import { apuntar } from './historial.js';
import { HB } from './habilidades.js';
import { finReto } from './reto_datos.js';
import { cierre, sumar } from './clasificacion.js';
import { EST } from '../nucleo/estado.js';
import { save, sv } from '../nucleo/guardado.js';
import { $, abs, fmt, max } from '../nucleo/mate.js';
import { ST, START } from '../pistas/pista.js';

const CAUSA = {
  arbol: 'contra un árbol',
  piedra: 'contra una piedra',
  tronco: 'contra unos troncos',
  torre: 'contra el arco',
  casa: 'contra algo que no se mueve',
  poste: 'contra una carpa',
  riel: 'contra la baranda',
  carro: 'contra otro carro',
  suelo: 'contra el terreno',
  caida: 'al caer del salto',
  paca: 'contra una paca',
};
/* se acabó: el carro ya no funciona */
export function abandonar() {
  EST.state = 'done';
  const m = EST.b.muerto,
    km = max(0, (EST.b.s - START) / 1000)
      .toFixed(1)
      .replace('.', ','),
    tot = ((EST.FIN - START) / 1000).toFixed(1).replace('.', ','),
    por =
      m.tipo === 'vuelco'
        ? 'El carro quedó volcado.'
        : `Pegaste ${CAUSA[m.tipo] || ''} a ${m.kmh} km/h y ${'el carro'} ya no funciona.`;
  $('hud').hidden = true;
  EST.abierto = false;
  apuntar('car');
  apuntar('abn');
  apuntar('m', max(0, EST.b.s - START));
  apuntar('seg', EST.t);
  save();
  if (amigo()) {
    termina(null);
    return cierreAmigo(por);
  }
  if (EST.cp) {
    sumar(EST.oro * 1.25 + 60);
    return cierre('Abandono en ' + ST.name, por + ' Te suman 60 s de penalización.', true);
  }
  cuadro(
    'Abandono',
    por,
    [
      ['Llegaste al km', km + ' de ' + tot],
      ['Tiempo en pista', fmt(EST.t)],
      [
        'Daños',
        m.tipo === 'vuelco'
          ? 'Carro volcado'
          : EST.b.dn.motor > 0.25
            ? 'Motor roto'
            : EST.b.llanta
              ? 'Rueda rota'
              : 'Carrocería destruida',
      ],
    ],
    'Intentar otra vez',
    false,
  );
}
const dano = () => {
  const d = EST.b.dn.tot;
  return d < 0.05 ? 'Carro intacto' : d < 0.3 ? 'Rasguños' : d < 0.65 ? 'Golpeado' : 'Destrozado';
};
export function finish() {
  EST.state = 'done';
  if (EST.abierto) {
    EST.abierto = false;
    show('');
  }
  const duo = amigo();
  EST.b.modo = 'auto';
  EST.b.m.g = max(1, EST.b.m.g);
  EST.b.m.on = true;
  if (duo) EST.t = corrido();
  const tt = EST.t,
    old = sv.t[ST.id],
    race = EST.mode === 'race',
    pos = EST.order,
    won = isFinite(tt) && (!old || tt < old.t) && !EST.hab;
  const rt = finReto(tt);
  const nuevas = premiar(tt);
  if (nuevas.length) tarjetas();
  if (EST.hab && !duo) {
    apuntar('carn');
    apuntar('dad', HB.dados);
  }
  if (won && !duo) sv.t[ST.id] = { t: tt, rec: EST.rec, spl: EST.spl };
  Object.keys(sv.t)
    .filter((k) => k.startsWith('hoy-') && !k.startsWith(STC[0].id))
    .forEach((k) => delete sv.t[k]);
  apuntar('car');
  apuntar('m', EST.FIN - START);
  apuntar('seg', tt);
  if (duo) termina(+tt.toFixed(3));
  if ((race && pos === 1) || (duo && resultado() > 0)) apuntar('gan');
  if (EST.cp) sumar(tt);
  save();
  sfx('perfecto', { v: 0.9, r: 0.75 });
  EST.animo = 1;
  $('msg').style.opacity = 0;
  const df = (x, o) => (o == null ? '' : '  (' + (x <= o ? '−' : '+') + abs(x - o).toFixed(2) + ')');
  cineIni(
    duo
      ? puesto() > 1
        ? ORD[puesto()] + (clasif().length > 2 ? ' de ' + clasif().length : '')
        : '¡Ganaste!'
      : race
        ? pos === 1
          ? '¡Ganaste!'
          : ORD[pos]
        : EST.cp
          ? ORD[EST.cp.puesto]
          : rt
            ? rt[0]
            : won && old
              ? '¡Nuevo récord!'
              : '¡Meta!',
    fmt(tt) + (race || duo || EST.cp ? '' : '  ·  ' + medalla(tt).split('.')[0]),
    () => {
      if (EST.state !== 'done') return;
      $('hud').hidden = true;
      $('cine').hidden = true;
      $('cine').classList.remove('on');
      if (duo) return cierreAmigo();
      if (EST.cp) {
        cierre(
          ORD[EST.cp.puesto] + ' en ' + ST.name,
          'Tramo ' + (EST.cp.i + 1) + ' de ' + EST.cp.L.length + '. Tiempo: ' + fmt(tt) + '.',
        );
        return;
      }
      cuadro(
        race ? (pos === 1 ? '¡Ganaste!' : ORD[pos] + ' de ' + (RIV.length + 1)) : rt ? rt[0] : fmt(tt),
        rt ? rt[1] : medalla(tt),
        [
          ...(race
            ? [
                ['Tiempo', fmt(tt) + (EST.hab ? '' : df(tt, old && old.t))],
                ...(EST.hab ? [['Golpes que diste', String(HB.dados)]] : []),
              ]
            : [
                ...EST.spl.map((x, i) => ['Parcial ' + (i + 1), fmt(x) + df(x, old && old.spl[i])]),
                ['Final', fmt(tt) + df(tt, old && old.t)],
              ]),
          ...nuevas,
          ...(EST.largo === 'perfecta' ? [['Arranque', 'Perfecto']] : []),
          ...(EST.hab
            ? []
            : [['Daños', EST.repN ? 'Reparado ' + EST.repN + (EST.repN > 1 ? ' veces' : ' vez') : dano()]]),
          ...(EST.b.pen ? [['Penalización', '+' + EST.b.pen + ' s']] : []),
          ...(cajaDe() === 'manual' ? [['Veces que se caló', String(EST.cals)]] : []),
        ],
        race ? 'Revancha' : 'Otra vez',
        false,
      );
    },
  );
}
