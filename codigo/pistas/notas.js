import { EST } from '../nucleo/estado.js';
import { sv } from '../nucleo/guardado.js';
import { PI, abs, clamp, cos, max, min, sin } from '../nucleo/mate.js';
import { K, at, lad, near, obstacles } from './pista.js';
import { LARGO } from './trazador.js';

/* notas del copiloto: 1 es la curva más cerrada y 6 la más abierta */
const NOM = {
  cresta: 'Cresta',
  rampa: 'Rampa',
  mesa: 'Mesa',
  dubis: 'Lomos seguidos',
  triple: 'Triple',
  ritmo: 'Sección de ritmo',
  salto: 'Salto',
  doble: 'Doble salto',
  ondas: 'Baches',
  lomas: 'Lomas',
  vado: 'Vado, agua',
  puente: 'Puente angosto',
  estrecho: 'Paso angosto',
  cumbre: 'Subida con salto',
  caida: 'Escalón abajo',
  meseta: 'Meseta grande',
  camello: 'Lomos de camello',
};
export const numc = (r) => (r < 20 ? 1 : r < 29 ? 2 : r < 38 ? 3 : r < 54 ? 4 : r < 72 ? 5 : 6);
export const nota = (n) => {
  if (n.t) return n.t;
  if (n.f) return NOM[n.f];
  const l = n.a > 0 ? 'zquierda' : 'erecha',
    c = numc(n.r);
  return c === 1
    ? 'Horquilla ' + (n.a > 0 ? 'i' : 'd') + l
    : (n.a > 0 ? 'I' : 'D') + l + ' ' + c + ((n.r * abs(n.a) * PI) / 180 > 62 ? ' larga' : '');
};
/* EL COPILOTO. Prepara el cuaderno de notas del tramo: mira si la curva cierra o abre, si hay algo duro por dentro o un barranco por fuera,
   y encadena lo que viene pegado. Canta por tiempo, no por distancia: siempre con unos cuatro segundos de ventaja. */
const finN = (n) => n.s + (n.f ? LARGO[n.f] - 16 : n.l || 10);
export const cuaderno = () => {
  for (let i = 0; i < EST.notes.length; i++) {
    const n = EST.notes[i];
    n.m = [];
    if (n.a) {
      const l = n.l || 20,
        med = (p, q) => {
          let t = 0,
            k = 0;
          for (let u = n.s + l * p; u < n.s + l * q; u += 2) {
            t += abs(at(K, u));
            k++;
          }
          return t / max(1, k);
        },
        u = med(0.1, 0.45),
        v = med(0.55, 0.9),
        q = v / max(u, 0.002);
      if (l > 22 && n.r < 60) {
        if (q > 1.35) n.m.push('cierra');
        else if (q < 0.62) n.m.push('abre');
      }
      const e = n.a > 0 ? 1 : -1;
      if (
        n.r < 60 &&
        obstacles.some(
          (o) =>
            o.s > n.s - 4 &&
            o.s < n.s + l &&
            (o.k === 'riel' || o.k === 'piedra') &&
            ((z) => z.d * e > 0 && abs(z.d) < 7)(near(o.x, o.z)),
        )
      )
        n.m.push('no cortes');
      else if (n.r < 38 && at(lad, n.s + l / 2) * -e < -1.3) n.m.push('barranco');
    }
  }
  elegirNotas();
};
/* deja solo los avisos que la persona quiere y vuelve a encadenarlos. Se puede cambiar en plena carrera */
const PASOS = ['piso', 'vado', 'puente', 'estrecho'];
const quiere = (n) => (n.a ? sv.avc : PASOS.includes(n.f) || !n.f ? sv.avp : sv.avr);
export const elegirNotas = () => {
  EST.cua = EST.notes.filter(quiere);
  EST.cua.forEach((n, i) => {
    const g = EST.cua[i + 1];
    n.ju = !!g && g.s - finN(n) < 24;
    n.di = g ? Math.round((g.s - finN(n)) / 10) * 10 : 0;
  });
  EST.nextN = EST.canto = 0;
};
export const frase = (i) => {
  let x = '',
    k = i;
  for (; k < EST.cua.length && k < i + 2; k++) {
    const n = EST.cua[k],
      y = nota(n);
    x +=
      (k > i ? (EST.cua[k - 1].f && n.a ? ', ojo, ' : y[0] === 'I' ? ' e ' : ' y ') : '') +
      (k > i ? y.toLowerCase() : y) +
      (n.m && n.m.length ? ', ' + n.m.join(', ') : '');
    if (!n.ju) {
      if (n.di >= 50) x += ', ' + n.di;
      k++;
      break;
    }
  }
  return [x, k];
};
export const dibujo = (n) => {
  if (n.f)
    return n.f === 'ondas' || n.f === 'lomas' || n.f === 'dubis' || n.f === 'ritmo' || n.f === 'camello'
      ? 'M5 32Q11 16 17 32T29 32T41 32'
      : n.f === 'puente' || n.f === 'estrecho'
        ? 'M8 6Q20 14 20 24Q20 34 8 42M40 6Q28 14 28 24Q28 34 40 42'
        : n.f === 'piso'
          ? 'M6 16H42M6 24H14M20 24H28M34 24H42M10 33H16M24 33H30M38 33H42'
          : n.f === 'vado'
            ? 'M6 20Q12 12 18 20T30 20T42 20M6 34Q12 26 18 34T30 34T42 34'
            : n.f === 'mesa' || n.f === 'meseta'
              ? 'M4 38L15 18H33L44 38'
              : n.f === 'cumbre'
                ? 'M4 38L20 28L26 18H44'
                : n.f === 'caida'
                  ? 'M4 18H22L34 38H44'
                  : n.f === 'salto' || n.f === 'rampa'
                    ? 'M5 38L22 18H30L43 38'
                    : n.f === 'doble' || n.f === 'triple'
                      ? 'M4 38L13 20H17L24 34L31 20H35L44 38'
                      : 'M5 36Q24 6 43 36';
  const q = (clamp(abs(n.a), 30, 150) * PI) / 180,
    e = n.a > 0 ? -1 : 1,
    x = 24 - e * 7,
    y = 24,
    ex = x + e * 17 * sin(min(q, PI / 2)) * (q > PI / 2 ? 1 : 1),
    ey = y - 17 * cos(q) * 0.9,
    dx = e * sin(q),
    dy = -cos(q),
    A = [ex - dx * 9 - dy * 8, ey - dy * 9 + dx * 8],
    B = [ex - dx * 9 + dy * 8, ey - dy * 9 - dx * 8];
  return `M${x} 43V${y + 3}Q${x} ${y - 8} ${ex} ${ey}M${A}L${ex} ${ey}L${B}`;
};
