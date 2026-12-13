// Builds In Case: dist/public/index.html (online) and dist/public/home.html (the home copy template).
import { build } from 'esbuild';
import fs from 'fs';

let js = (await build({ entryPoints: ['src/app.js'], define: { DEMO: 'false' }, bundle: true, minify: true, format: 'iife', write: false, target: 'es2020' })).outputFiles[0].text;
js = js.replace(/<!--/g, '\\x3C!--'); // only ever inside strings here
if (/<\/script/i.test(js) || /<!--/.test(js)) throw new Error('app code contains a script-breaking sequence');
const css = fs.readFileSync('src/style.css', 'utf8');
const nm = (p) => fs.readFileSync(new URL('./node_modules/' + p, import.meta.url));
const safe = (t) => t.replace(/<\/script/gi, '<\\/script');
const tess = safe(nm('tesseract.js/dist/tesseract.min.js').toString('utf8'));
const lang = nm('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz').toString('base64');
const ocr = [
  `(function(){var s=atob(${JSON.stringify(lang)}),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);`,
  `self.fetch=function(x){x=String(x);if(/eng\\.traineddata(\\.gz)?$/.test(x))return Promise.resolve(new Response(u));return Promise.reject(new Error('In Case never goes online to read photos'));};})();`,
  nm('tesseract.js-core/tesseract-core-lstm.wasm.js').toString('utf8'),
  ';if(typeof TesseractCore!=="undefined")self.TesseractCore=TesseractCore;',
  nm('tesseract.js/dist/worker.min.js').toString('utf8'),
].join('\n');
const V = '<!-' + '-vault-' + '->', VE = '<!-' + '-/vault-' + '->';

function page(mode) {
  const csp = mode === 'online'
    ? "default-src 'self'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; style-src 'unsafe-inline'; connect-src 'self' blob:; img-src 'self' data: blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'"
    : "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; style-src 'unsafe-inline'; connect-src blob:; img-src data: blob:; base-uri 'none'; form-action 'none'";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow">
<title>In Case</title>
${mode === 'online' ? '<link rel="icon" href="/icon-32.png"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/manifest.webmanifest">' : '<link rel="icon" href="data:image/png;base64,' + fs.readFileSync('static/icon-32.png').toString('base64') + '">'}
<meta name="apple-mobile-web-app-title" content="In Case"><meta name="apple-mobile-web-app-capable" content="yes">
<style>${css}</style>
${V}<script id="vault" type="application/json">{}</script>${VE}
<script>window.IN_CASE_MODE=${JSON.stringify(mode)};</script>
<script>${tess}</script>
${mode === 'home' ? '<script type="text/plain" id="ocr-worker">' + safe(ocr) + '</script>' : ''}
</head><body><div id="app"></div>
<script>${js}</script>
</body></html>`;
}
fs.mkdirSync('dist/public', { recursive: true });
fs.writeFileSync('dist/public/index.html', page('online'));
fs.writeFileSync('dist/public/home.html', page('home'));
fs.writeFileSync('dist/public/ocr.js', ocr);
for (const f of fs.readdirSync('static')) fs.copyFileSync('static/' + f, 'dist/public/' + f);
fs.writeFileSync('dist/public/manifest.webmanifest', JSON.stringify({ name: 'In Case', short_name: 'In Case', start_url: '/', display: 'standalone', background_color: '#0B0B0F', theme_color: '#FFFFFF',
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }));
fs.copyFileSync('worker/worker.js', 'dist/worker.js');
console.log('built', Math.round(fs.statSync('dist/public/index.html').size / 1024) + ' KB');
