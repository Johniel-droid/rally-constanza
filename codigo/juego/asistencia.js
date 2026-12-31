import { conClima } from '../datos/climas.js';
import { fuera } from '../interfaz/cuadro.js';
import { show } from '../interfaz/paneles.js';
import { EST } from '../nucleo/estado.js';
import { $ } from '../nucleo/mate.js';
import { MINUTOS, arreglar, arreglos, consejo } from './dano_rally.js';
import { guardarRally } from './rally_guardado.js';

/* ── parque de asistencia, entre un tramo y otro del rally completo ── */
let lista = [],
  va = [],
  salir = null;
const usados = () => lista.filter((a) => va.includes(a.k)).reduce((s, a) => s + a.min, 0);
const pinta = () => {
  const u = usados();
  $('asm').textContent = `${u} de ${MINUTOS} minutos`;
  $('asb').style.width = (u / MINUTOS) * 100 + '%';
  [...$('asl').children].forEach((b, i) => {
    const a = lista[i],
      si = va.includes(a.k);
    b.setAttribute('aria-pressed', si);
    b.disabled = !si && u + a.min > MINUTOS;
  });
};
export const abrirAsistencia = (sigue) => {
  salir = sigue;
  const c = EST.cp,
    st = EST.STAGES[c.L[c.i]];
  lista = arreglos(c.d);
  va = consejo(lista);
  $('asp').textContent =
    `Los mecánicos tienen ${MINUTOS} minutos. Sigue el tramo ${c.i + 1} de ${c.L.length}: ${st.name}${conClima(c.c[c.i])}.`;
  $('asl').replaceChildren(
    ...lista.map((a) => {
      const b = document.createElement('button'),
        t = document.createElement('b'),
        q = document.createElement('span'),
        m = document.createElement('i');
      t.textContent = a.n;
      q.textContent = a.q;
      m.textContent = a.min + ' min';
      b.append(t, m, q);
      b.dataset.k = a.k;
      b.onclick = () => {
        va = va.includes(a.k) ? va.filter((k) => k !== a.k) : [...va, a.k];
        pinta();
      };
      return b;
    }),
  );
  pinta();
  $('asg').firstElementChild.textContent = 'Salir al tramo';
  fuera();
  show('asis');
};
$('asg').onclick = () => {
  if (!EST.cp) return;
  EST.cp.d = arreglar(EST.cp.d, va);
  EST.cp.a = 1; // ya pasó por la asistencia: seguir otro día no da otros veinte minutos
  guardarRally();
  salir($('asg'));
};
