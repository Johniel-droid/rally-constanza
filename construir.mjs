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
// toda letra se multiplica por --f, que es el tamaño que elige la persona en Ajustes; el logo no
const escala = (css) =>
  css
    .split('}')
    .map((r) =>
      /(\.lg|#logo|#carga|#fps)[^{]*\{/.test(r)
        ? r
        : r
            .replace(/font-size:([^;!}]+)/g, (m, v) =>
              /var\(--f\)/.test(v) || /em$/.test(v) ? m : `font-size:calc(${v}*var(--f))`,
            )
            .replace(/font:500 16px/, 'font:500 calc(16px*var(--f))'),
    )
    .join('}');
const html = readFileSync('estatico/pagina.html', 'utf8')
  .replace(/<style>([\s\S]*?)<\/style>/g, (m, c) => `<style>${escala(c)}</style>`)
  .replace('/*ESTILO*/', () => fuentes + escala(readFileSync('estatico/estilo.css', 'utf8')))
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
    `<meta property="og:image" content="${CASA}portada.jpg"><meta property="og:title" content="Rally Constanza"><meta property="og:description" content="Te reto a una carrera de rally. Se juega en el navegador, sin instalar nada."><meta property="og:url" content="${CASA}"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icono-192.png"><link rel="apple-touch-icon" href="icono-192.png"><meta name="theme-color" content="#0b211d"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><script>if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))</script>`,
  ),
);
copyFileSync('portada.jpg', 'docs/portada.jpg');
writeFileSync('docs/.nojekyll', '');
// instalable en el celular y con partida sin conexión
const version = createHash('sha1').update(html).digest('hex').slice(0, 8);
writeFileSync('docs/sw.js', readFileSync('estatico/sw.js', 'utf8').replace('@@CAJA@@', version));
for (const f of ['manifest.webmanifest', 'icono-192.png', 'icono-512.png']) copyFileSync('estatico/' + f, 'docs/' + f);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
