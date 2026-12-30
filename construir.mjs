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
// Kanit (licencia SIL OFL 1.1) va dentro de la página: sin red también se ve igual
const fuentes = [
  [500, 'normal'],
  [700, 'italic'],
  [900, 'italic'],
]
  .map(([w, s]) => {
    const f = readFileSync(`node_modules/@fontsource/kanit/files/kanit-latin-${w}-${s}.woff2`).toString('base64');
    return `@font-face{font-family:Kanit;font-weight:${w};font-style:${s};font-display:swap;src:url(data:font/woff2;base64,${f}) format('woff2')}`;
  })
  .join('\n');
const html = readFileSync('estatico/pagina.html', 'utf8')
  .replace('/*ESTILO*/', () => fuentes + readFileSync('estatico/estilo.css', 'utf8'))
  .replace('/*ARRANQUE*/', () => readFileSync('estatico/arranque.js', 'utf8'))
  .replace('/*CODIGO*/', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
copyFileSync('portada.jpg', 'dist/portada.jpg');
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
