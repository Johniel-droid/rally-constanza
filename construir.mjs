// une los módulos, la página y el estilo en dist/index.html, sin dependencias externas críticas
import { createHash } from 'node:crypto';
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
const js0 = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
// la versión sale del propio código: dos personas solo corren juntas si tienen la misma
const js = js0.replaceAll('@@VERSION@@', createHash('sha1').update(js0).digest('hex').slice(0, 8));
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
// docs/ es lo que sirve GitHub Pages: lo mismo, con los datos que WhatsApp y otros usan para la vista previa
const CASA = 'https://johniel-droid.github.io/rally-constanza/';
mkdirSync('docs', { recursive: true });
writeFileSync(
  'docs/index.html',
  html.replace(
    '<meta property="og:image" content="portada.jpg">',
    `<meta property="og:image" content="${CASA}portada.jpg"><meta property="og:title" content="Rally Constanza"><meta property="og:description" content="Te reto a una carrera de rally o motocross. Se juega en el navegador, sin instalar nada."><meta property="og:url" content="${CASA}">`,
  ),
);
copyFileSync('portada.jpg', 'docs/portada.jpg');
writeFileSync('docs/.nojekyll', '');
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
