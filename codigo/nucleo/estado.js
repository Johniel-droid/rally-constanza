/* Estado compartido de la partida. Solo vive aquí lo que más de un módulo necesita cambiar. */
export const EST = {
  STAGES: undefined,
  N: undefined,
  curves: undefined,
  lips: undefined,
  notes: undefined,
  FIN: undefined,
  obIdx: null,
  SR: undefined,
  W: undefined,
  bands: [],
  montones: [],
  env: null,
  sinGL: false,
  boc: 0, // segundos que faltan de bocina
  /* ganchos: quien los pone importa a quien los llama, y así no hay vueltas entre módulos */
  antesDeDibujar: null,
  trasDibujar: null,
  alCuadro: null,
  cabina: false, // se está viendo desde adentro del carro
  pacas: null,
  caA: null,
  caT: 0,
  cPOV: undefined,
  FX: null,
  veloc: 0,
  sound: true,
  VM: null,
  VRc: [],
  VR: [],
  rayo: 0,
  animo: 0,
  camM: 0,
  pad: null,
  cp: null,
  hab: false, // carrera con habilidades
  conHab: false, // la próxima carrera sola será con habilidades
  lar: null, // minijuego de arranque en marcha
  den: 1, // cuánto adorno se dibuja (yerba, matas, caña)
  lod: 60, // metros desde los que un carro se dibuja simplificado
  mitad: false, // dibujar uno de cada dos cuadros: último recurso de la calidad automática
  mira: 0, // amigo al que estoy viendo correr después de terminar
  foto: null, // modo foto abierto
  reto: null, // fantasma que llegó en un enlace
  rrec: [],
  gol: [],
  gi2: 0,
  rp: 0,
  rc0: null,
  rcS: -99,
  me: undefined,
  gh: undefined,
  mode: 'tt',
  b: undefined,
  riv: [],
  state: 'menu',
  t: 0,
  cd: 0,
  rec: [],
  spl: [],
  said: 0,
  msgT: 0,
  camH: 0,
  camY: 0,
  acc: 0,
  last: 0,
  fov: 60,
  orbit: 0,
  hablo: false, // mi micrófono está encendido
  hablan: false, // un amigo está hablando
  shake: 0,
  order: 1,
  wait: 0,
  oro: 60,
  nextN: 0,
  canto: 0,
  dvT: 0,
  dvI: 1,
  dvS: null,
  oroR: [],
  oroS: [],
  recS: null,
  panel: 'home',
  zona: [0, 0, 0, 0],
  avT: 0,
  cals: 0,
  pistaK: '',
  pistaT: -1,
  abierto: false, // menú abierto con la carrera en marcha (contra un amigo no hay pausa)
  cua: [], // notas que canta el copiloto: las del tramo menos las que la persona apagó
  hoja: '', // pestaña abierta en Ajustes
  rep: null, // reparación en marcha
  repN: 0, // reparaciones usadas en esta carrera
  norma: null, // reglas de la sala en que estoy
  reg: null, // reglas de la carrera en marcha contra un amigo
  pasM: [], // a qué hora pasé cada 10 m, y a qué hora pasó mi amigo
  pasO: [],
  rmK: '',
  rm: [],
  nP: 0,
  nD: '',
  parS: 0,
  hA: '',
  hC: '',
  mT: 0,
  sT2: 0,
  cR: 0,
  cSv: 0,
  esc: 1,
  prB: 1,
  gaS: 0,
  frS: 0,
  stS: 0,
  fueraT: 0,
  golpeT: 99,
};
export const D = { auto: 0, hold: false };
export const ESCUELA = { q: { on: false } };
