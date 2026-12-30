// une los módulos, la página y el estilo en dist/index.html, sin dependencias externas críticas
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
const des = process.argv.includes('--desarrollo');
const r = await build({
  entryPoints: ['codigo/principal.js'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  minify: !des,
  legalComments: 'inline',
  loader: { '.jpg': 'dataurl' },
  logLevel: 'warning',
  metafile: true,
});
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = readFileSync('estatico/pagina.html', 'utf8')
  .replace('/*ESTILO*/', () => readFileSync('estatico/estilo.css', 'utf8'))
  .replace('/*CODIGO*/', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
copyFileSync('portada.jpg', 'dist/portada.jpg');
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
