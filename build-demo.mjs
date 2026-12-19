// Separate, offline-only sample for the unfunded.ai phone and full-size view.
import fs from 'node:fs';
import { build } from 'esbuild';
import { DEMO } from './test/demo-household.mjs';
import { typeOf } from './src/types.js';

const family = structuredClone(DEMO);
let phone = 100, medicines = 0;
family.entries.forEach((e, i) => {
  e.id = 'sample-' + i;
  const f = e.fields;
  if (f.phone) f.phone = '(805) 555-0' + phone++;
  if (f.email) f.email = 'maria@example.com';
  if (f.address) f.address = '12 Oak Lane, Sample City';
  if (e.type === 'box') f.bank = 'Chase, Oak Lane branch';
  if (e.type === 'medicine') {
    f.name = 'Sample medicine ' + (++medicines);
    f.dose = 'See the sample prescription.';
  }
  if (f.plate) f.plate = 'DEMO' + i;
  if (f.vin) f.vin = 'Sample vehicle ID';
  if (f.routing) f.routing = 'Sample routing number';
  if (f.number) f.number = 'DEMO-' + (4100 + i);
  if (f.keys) f.keys = 'Ask Sam for the spare set.';
  if (f.key) f.key = 'Sam keeps the key.';
  if (f.kind === 'Spare keys') f.place = 'Ruth has the spare set.';
  if (f.kind === 'Alarm') delete f.notes;
  if (f.user) f.user = 'alex@example.com';
  for (const field of typeOf(e).fields) {
    if (field.kind === 'secret' && f[field.key]) f[field.key] = 'Sample only';
  }
});
const js = (await build({
  entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife',
  write: false, target: 'es2020', define: { DEMO: 'true' }
})).outputFiles[0].text;
if (/<\/script/i.test(js)) throw new Error('Invalid inline script');
const css = fs.readFileSync('src/style.css', 'utf8');
const icon = fs.readFileSync('static/icon-32.png').toString('base64');
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="format-detection" content="telephone=no,address=no,email=no">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">
<link rel="icon" href="data:image/png;base64,${icon}">
<title>In Case · The Morgan family demo</title>
<script>if(window.self!==window.top)document.documentElement.className+=" framed"</script>
<style>/* inside the phone on unfunded.ai: no scroll bar (it showed outside the phone on Windows); scrolling still works */html.framed{scrollbar-width:none}html.framed::-webkit-scrollbar,html.framed body::-webkit-scrollbar{display:none}</style>
<style>${css}
.demo-label{font-size:14px;font-weight:700;color:var(--grey);margin:0 0 14px}
.sample-paper{white-space:pre-wrap;overflow-wrap:anywhere;border-top:4px solid var(--ink);border-bottom:1px solid var(--line);padding:20px 0;width:100%;font-size:17px;line-height:1.65}
.sample-paper b{display:block;font-size:22px;letter-spacing:-.02em;margin-bottom:12px}
.sample-paper small{font-size:14px;color:var(--grey)}
.demo-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.demo-actions button{padding-inline:8px;font-size:17px}
</style></head>
<body><div id="app"></div>
<script type="application/json" id="sample">${JSON.stringify(family).replaceAll('<','\\u003c')}</script>
<script>${js}</script></body></html>`;
fs.mkdirSync('dist/demo', { recursive: true });
fs.writeFileSync('dist/demo/index.html', html);
console.log('Built the independent In Case demo with', family.entries.length, 'sample records.');
