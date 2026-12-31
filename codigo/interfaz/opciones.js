/* fila de una regla con todas sus opciones a la vista. `al` recibe la clave, el valor y lo que hace */
export const filaRegla = ([k, t, ops], al) => {
  const d = document.createElement('div'),
    p = document.createElement('span');
  d.className = 'opc';
  d.setAttribute('role', 'group');
  d.setAttribute('aria-label', t);
  p.textContent = t;
  d.append(
    p,
    ...ops.map(([v, tx, que]) => {
      const b = document.createElement('button');
      b.textContent = tx;
      b.dataset.k = k;
      b.dataset.v = v;
      b.onclick = () => al(k, v, que);
      return b;
    }),
  );
  return d;
};
export const marcaReglas = (caja, r) => {
  for (const b of caja.querySelectorAll('button[data-k]'))
    b.setAttribute('aria-pressed', r[b.dataset.k] === b.dataset.v);
};
