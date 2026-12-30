// sin navegador: dependencias entre módulos
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { parse } from 'acorn';

const lista = (d) =>
  readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? lista(join(d, f)) : [join(d, f)]));
const mods = lista('codigo').filter((f) => f.endsWith('.js'));
const G = new Map(
  mods.map((f) => [
    f,
    parse(readFileSync(f, 'utf8'), { sourceType: 'module', ecmaVersion: 2022 })
      .body.filter((n) => /^(Import|Export(Named|All))/.test(n.type) && n.source && n.source.value[0] === '.')
      .map((n) => normalize(join(dirname(f), n.source.value))),
  ]),
);
test('no hay dependencias circulares', () => {
  const st = new Map(),
    ciclos = [];
  const ir = (f, cam) => {
    if (st.get(f) === 2) return;
    if (st.get(f) === 1) return ciclos.push([...cam.slice(cam.indexOf(f)), f].join(' → '));
    st.set(f, 1);
    for (const g of G.get(f) || []) ir(g, [...cam, f]);
    st.set(f, 2);
  };
  for (const f of mods) ir(f, []);
  assert.deepEqual(ciclos, []);
});
test('todo módulo se usa desde principal.js', () => {
  const v = new Set();
  const ir = (f) => {
    if (v.has(f)) return;
    v.add(f);
    (G.get(f) || []).forEach(ir);
  };
  ir('codigo/principal.js');
  assert.deepEqual(
    mods.filter((f) => !v.has(f)),
    [],
  );
});
test('la física no depende de la pantalla', () => {
  const malos = mods
    .filter((f) => f.startsWith('codigo/fisica/'))
    .flatMap((f) =>
      G.get(f)
        .filter((g) => /\/(render|interfaz|audio|camara|vehiculos)\//.test(g))
        .map((g) => f + ' → ' + g),
    );
  assert.deepEqual(malos, []);
});
test('la página no pide nada a otros sitios', () => {
  const h = readFileSync('dist/index.html', 'utf8');
  assert.ok(!/<(script|link|img)[^>]+(src|href)="https?:/.test(h));
});
