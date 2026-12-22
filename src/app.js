// In Case · the app. Same code runs online (your own Cloudflare) and at home (a file, no internet).
import { shortcut, forgetShortcut, canSetUp, enableDevice, verifyDevice } from './device.js';
import { prepareShortcut, openShortcut, makeWords, cleanWords, wordsLookRight, createVault, unlockVault, relock, signInKey, unb64, lockBytes, unlockBytes, newId, makeCards, dropCards, readCard, cardsOpen } from './lock.js';
import { SECTIONS, section, typeOf, entryTitle, missing, hasBelong, presetOf } from './types.js';
import { shrink, readPhoto, fillFromText } from './read.js';

// DEMO is a build-time flag. The public app and home copy always compile with it off.
const MODE = window.IN_CASE_MODE || 'online';   // 'online' or 'home'
// The one-file In Case: a household started inside the downloaded file itself, with no online copy.
const solo = () => MODE === 'home' && !!(state.contents && state.contents.fileOnly);
// The same empty app is also served as a page (unfunded.ai/in-case/open) so phones can start or open an In Case file.
// Its CSP lets it send nothing anywhere. ONPAGE = opened from a web address, not double-clicked as a file.
const ONPAGE = MODE === 'home' && location.protocol !== 'file:';
const saveHint = (kept) => solo() ? (kept || 'Changed here.') + ' To keep it in your In Case file, go Home and press Save.' : (kept || 'Changed here.') + ' Press Save this home copy to keep it.';
const LOCK_AFTER = 5 * 60 * 1000;
const CARDS_ON = false;                          // the three cards are built and tested but parked for now               // lock itself after 5 quiet minutes

const $app = () => document.getElementById('app');
const state = { vault: null, key: null, session: null, contents: null, version: 0, fileHandle: null, dirty: false };

/* ---------- tiny helpers ---------- */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, ''); else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
function screen(...kids) {
  state.typing = false;
  if (DEMO) kids.splice(1, 0, h('p', { class: 'demo-label' }, 'Morgan family demo · Use made-up details only.'));
  releasePhotos(); const a = $app(); a.replaceChildren(h('main', { class: 'screen' }, ...kids)); window.scrollTo(0, 0);
  if (!DEMO && !state.session) wake();
}
function heroScreen(top, hero, ...kids) { state.typing = false; releasePhotos(); const a = $app(); a.replaceChildren(h('div', { class: 'topbar' }, top), h('div', { class: 'hero' }, h('div', { class: 'hero-in' }, ...hero)), h('main', { class: 'screen under' }, ...kids)); window.scrollTo(0, 0); }
function busy(button, text) { button.disabled = true; button.dataset.label = button.textContent; button.textContent = text; }
function unbusy(button) { button.disabled = false; button.textContent = button.dataset.label || button.textContent; }
function say(el, text, kind) { el.textContent = text; el.className = 'say ' + (kind || ''); }
const when = (iso) => { try { return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };
// The In Case mark: square brackets, line 12 of 74, arms 29, square ends,
// a yellow dot 23.8 across in the middle. Beside the name it is exactly as tall as the capitals (the Tidy rule, see style.css).
const MARK = '<svg class="mk" viewBox="0 0 74 74" fill="currentColor" aria-hidden="true"><path d="M0 0H29V12H12V62H29V74H0Z"/><path d="M74 0H45V12H62V62H45V74H74Z"/><circle cx="37" cy="37" r="11.9" style="fill:var(--o)"/></svg>';
const LOGO = "<svg xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"In Case\" class=\"logo\" viewBox=\"-82.0 -1550.0 8889.0 1657.0\"><g fill=\"currentColor\"><rect x=\"0.0\" y=\"-1443.0\" width=\"234.0\" height=\"1443.0\" rx=\"0.0\"/><rect x=\"0.0\" y=\"-1443.0\" width=\"565.5\" height=\"234.0\" rx=\"0.0\"/><rect x=\"0.0\" y=\"-234.0\" width=\"565.5\" height=\"234.0\" rx=\"0.0\"/><rect x=\"1209.0\" y=\"-1443.0\" width=\"234.0\" height=\"1443.0\" rx=\"0.0\"/><rect x=\"877.5\" y=\"-1443.0\" width=\"565.5\" height=\"234.0\" rx=\"0.0\"/><rect x=\"877.5\" y=\"-234.0\" width=\"565.5\" height=\"234.0\" rx=\"0.0\"/><path d=\"M2603.0 0H2301.0V-1443H2603.0ZM2768.0 0V-1072H3050.0V-881H3056.0Q3100.0 -983 3184.5 -1037.5Q3269.0 -1092 3391.0 -1092Q3569.0 -1092 3666.0 -986.0Q3763.0 -880 3763.0 -691V0H3471.0V-630Q3471.0 -736 3421.0 -793.0Q3371.0 -850 3274.0 -850.0Q3177.0 -850 3118.5 -785.0Q3060.0 -720 3060.0 -615V0ZM4916.0 25Q4600.0 25 4416.5 -174.5Q4233.0 -374 4233.0 -722Q4233.0 -1069 4417.0 -1268.5Q4601.0 -1468 4916.0 -1468Q5088.0 -1468 5228.5 -1400.0Q5369.0 -1332 5454.0 -1208.0Q5539.0 -1084 5550.0 -925H5256.0Q5235.0 -1058 5141.5 -1138.0Q5048.0 -1218 4916.0 -1218Q4745.0 -1218 4643.0 -1084.0Q4541.0 -950 4541.0 -723Q4541.0 -492 4642.0 -358.5Q4743.0 -225 4917.0 -225Q5051.0 -225 5142.0 -299.0Q5233.0 -373 5257.0 -501H5551.0Q5526.0 -260 5354.0 -117.5Q5182.0 25 4916.0 25ZM6076.0 -194Q6173.0 -194 6240.5 -250.5Q6308.0 -307 6308.0 -393V-471L6082.0 -457Q6000.0 -451 5955.5 -416.0Q5911.0 -381 5911.0 -324Q5911.0 -264 5956.0 -229.0Q6001.0 -194 6076.0 -194ZM5980.0 17Q5825.0 17 5723.0 -74.0Q5621.0 -165 5621.0 -308Q5621.0 -454 5729.0 -537.0Q5837.0 -620 6038.0 -632L6308.0 -648V-719Q6308.0 -793 6259.5 -835.0Q6211.0 -877 6128.0 -877Q6048.0 -877 5997.5 -841.0Q5947.0 -805 5936.0 -744H5669.0Q5677.0 -902 5804.0 -998.5Q5931.0 -1095 6141.0 -1095Q6347.0 -1095 6471.0 -997.0Q6595.0 -899 6595.0 -737V0H6313.0V-164H6307.0Q6263.0 -80 6173.0 -31.5Q6083.0 17 5980.0 17ZM6715.0 -757Q6715.0 -910 6838.0 -1002.5Q6961.0 -1095 7167.0 -1095Q7368.0 -1095 7490.0 -1001.0Q7612.0 -907 7615.0 -751H7346.0Q7341.0 -816 7292.5 -853.0Q7244.0 -890 7163.0 -890Q7087.0 -890 7041.5 -858.5Q6996.0 -827 6996.0 -775Q6996.0 -697 7136.0 -664L7341.0 -620Q7502.0 -584 7572.5 -515.5Q7643.0 -447 7643.0 -327Q7643.0 -169 7511.0 -73.0Q7379.0 23 7166.0 23Q6954.0 23 6827.0 -71.0Q6700.0 -165 6688.0 -324H6973.0Q6984.0 -256 7035.5 -219.0Q7087.0 -182 7174.0 -182Q7257.0 -182 7304.5 -212.5Q7352.0 -243 7352.0 -296Q7352.0 -337 7322.0 -361.5Q7292.0 -386 7220.0 -403L7022.0 -447Q6715.0 -517 6715.0 -757ZM8219.0 -879Q8124.0 -879 8060.5 -814.0Q7997.0 -749 7989.0 -648H8444.0Q8439.0 -751 8377.5 -815.0Q8316.0 -879 8219.0 -879ZM8448.0 -328H8716.0Q8692.0 -170 8558.5 -73.5Q8425.0 23 8227.0 23Q7980.0 23 7839.5 -125.0Q7699.0 -273 7699.0 -531Q7699.0 -788 7839.0 -941.5Q7979.0 -1095 8216.0 -1095Q8449.0 -1095 8587.0 -949.0Q8725.0 -803 8725.0 -558V-469H7986.0V-451Q7986.0 -336 8053.5 -264.5Q8121.0 -193 8232.0 -193Q8312.0 -193 8370.0 -229.5Q8428.0 -266 8448.0 -328Z\"/></g><g><circle cx=\"721.5\" cy=\"-721.5\" r=\"232.1\" fill=\"#FFD000\"/></g></svg>";
const wordmark = () => { const d = h('div', { class: 'wordmark' }); d.innerHTML = LOGO; return d; };

/* ---------- where the locked data lives ---------- */
let ownerProof = '';
const online = DEMO ? null : {
  async hello() { const r = await fetch('api/hello', { cache: 'no-store' }); return r.json(); },
  async activate(activation) {
    const r = await fetch('api/activate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ activation }) });
    if (!r.ok) throw new Error((await r.json()).error);
    if (!(await r.json()).ok) throw new Error('owner');
  },
  async setup(key, vault, cardsKey) {
    if (!ownerProof) throw new Error('owner');
    const r = await fetch('api/setup', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key, vault, cardsKey, activation: ownerProof }) });
    if (!r.ok) throw new Error((await r.json()).error);
    ownerProof = '';
    return r.json();
  },
  async load(key) {
    const r = await fetch('api/vault', { headers: { 'x-incase-key': key }, cache: 'no-store' });
    if (r.status === 429) throw new Error('slow'); if (!r.ok) throw new Error('wrong-words'); return r.json();
  },
  async save(key, vault, base, extra) {
    const r = await fetch('api/vault', { method: 'PUT', headers: { 'x-incase-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ ...vault, ...(extra || {}), base }) });
    if (r.status === 409) throw new Error('changed'); if (!r.ok) throw new Error('save-failed'); return (await r.json()).version;
  },
  async erase(key, version, instance) { const r = await fetch('api/vault', { method: 'DELETE', headers: { 'x-incase-key': key, 'x-incase-version': String(version), 'x-incase-instance': instance || '' } }); if (r.status === 409) throw new Error('changed'); if (!r.ok) throw new Error('erase-failed'); },
  async photoPut(key, id, box) { const r = await fetch('api/photo/' + id, { method: 'PUT', headers: { 'x-incase-key': key, 'content-type': 'application/json' }, body: JSON.stringify(box) }); if (!r.ok) throw new Error('photo-save'); },
  async photoGet(key, id) { const r = await fetch('api/photo/' + id, { headers: { 'x-incase-key': key }, cache: 'no-store' }); if (!r.ok) throw new Error('photo-load'); return r.json(); },
  async photoDel(key, id) { await fetch('api/photo/' + id, { method: 'DELETE', headers: { 'x-incase-key': key } }); },
};

/* Photos are locked one by one. Online they sit next to the locked data; at home they are inside the file. */
const photoCache = new Map();
const photoURLs = new Set();
function releasePhotos() {
  for (const url of photoURLs) URL.revokeObjectURL(url);
  photoURLs.clear();
}
async function displayPhoto(fig, pid, alt) {
  const session = state.session;
  try {
    const bytes = await loadPhoto(pid);
    if (!fig.isConnected || !session || state.session !== session) return;
    const src = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
    photoURLs.add(src);
    const img = h('img', { alt, src });
    img.addEventListener('click', () => img.classList.toggle('big'));
    fig.append(img);
  } catch {
    if (fig.isConnected && state.session === session) fig.append(h('small', null, 'This photo couldn’t be opened.'));
  }
}
async function savePhoto(bytes) {
  const session = state.session;
  const id = newId(); const box = await lockBytes(session, bytes);
  if (session !== state.session) throw new Error('locked');
  if (MODE === 'online') await online.photoPut(state.key, id, box);
  else { state.vault.photos = { ...(state.vault.photos || {}), [id]: box }; state.dirty = true; }
  if (session !== state.session) throw new Error('locked');
  photoCache.set(id, bytes); return id;
}
async function loadPhoto(id) {
  const session = state.session;
  if (photoCache.has(id)) return photoCache.get(id);
  const box = MODE === 'online' ? await online.photoGet(state.key, id) : (state.vault.photos || {})[id];
  if (!box) throw new Error('no-photo');
  if (session !== state.session) throw new Error('locked');
  const bytes = await unlockBytes(session, box);
  if (session !== state.session) throw new Error('locked');
  photoCache.set(id, bytes); return bytes;
}
async function dropPhoto(id) {
  photoCache.delete(id);
  if (MODE === 'online') await online.photoDel(state.key, id);
  else if (state.vault.photos) { const p = { ...state.vault.photos }; delete p[id]; state.vault.photos = p; state.dirty = true; }
}

/* The page as it was when it opened: used to write a new home copy file. */
let PRISTINE = '';
function homeVaultFromPage() {
  const el = document.getElementById('vault');
  const t = el && el.textContent.trim();
  return t && t !== '{}' ? JSON.parse(t) : null;
}
function vaultFromFileText(text) {
  const LT = String.fromCharCode(60); const A = LT + '!--vault-->', B = LT + '!--/vault-->';
  const a = text.indexOf(A), b = text.indexOf(B, a + 1);
  if (a < 0 || b < 0) throw new Error('not-in-case');
  const m = text.slice(a + A.length, b).match(/<script id="vault" type="application\/json">([\s\S]*)<\/script>/);
  if (!m) throw new Error('not-in-case');
  const t = m[1].trim();
  if (!t || t === '{}') return null;
  const v = JSON.parse(t);
  if (!v || !v.kdf || !v.keys) throw new Error('not-in-case');
  return v;
}
function homeFileText(template, vault) {
  const LT = String.fromCharCode(60); const A = LT + '!--vault-->', B = LT + '!--/vault-->';
  const start = template.indexOf(A), end = template.indexOf(B);
  if (start < 0 || end < 0) throw new Error('template');
  return template.slice(0, start) + A + '<scr' + 'ipt id="vault" type="application/json">' + JSON.stringify(vault) + '<\/scr' + 'ipt>' + template.slice(end);
}
async function saveFile(text, name, beforeWrite) {
  const blob = new Blob([text], { type: 'text/html' });
  if (window.showSaveFilePicker) {
    try {
      const handle = (!beforeWrite && state.fileHandle) || await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'In Case', accept: { 'text/html': ['.html'] } }] });
      if (beforeWrite) {
        if ((await handle.getFile()).size > 0) throw new Error('existing-file');
        await beforeWrite();
      } else state.fileHandle = handle;
      const w = await handle.createWritable(); await w.write(blob); await w.close(); return 'saved';
    } catch (e) { state.fileHandle = null; if (e.name === 'AbortError') return 'cancelled'; if (e.name !== 'SecurityError' && e.name !== 'NotAllowedError') throw e; }
  }
  if (beforeWrite) await beforeWrite();
  // (20 Dec, testers) without a save picker every save is a new download: put the date and time in its name, so the newest is easy to find
  if (name === 'In Case.html') {
    const d = new Date(), m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()], hr = d.getHours() % 12 || 12;
    name = 'In Case ' + d.getDate() + ' ' + m + ' ' + d.getFullYear() + ' ' + hr + '.' + String(d.getMinutes()).padStart(2, '0') + (d.getHours() < 12 ? 'am' : 'pm') + '.html';
  }
  state.lastDownload = name.replace(/\.html$/, '');
  const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'downloaded';
}

/* ---------- locking itself after quiet time ---------- */
let quietTimer = null, deadline = 0;
// A suspended phone may not run a timer. Check elapsed time before
// accepting user input or completing an unlock.
function expireQuiet() {
  if (!deadline || Date.now() < deadline) return false;
  deadline = 0;
  clearTimeout(quietTimer);
  if (state.session) lockNow('quiet');
  else if (newWords || ownerProof) {
    newWords = null;
    ownerProof = '';
    screen(wordmark(), h('h1', null, 'Setup paused'),
      h('p', { class: 'lead' }, 'In Case paused after five quiet minutes. Continue to check whether setup finished. If you start again, use the new words.'),
      h('button', { class: 'go', onclick: start }, 'Continue'));
  } else {
    // Disconnect the old controls so a late request cannot reopen them.
    screen(wordmark(), h('h1', null, 'In Case is locked'),
      h('p', { class: 'lead' }, 'Five quiet minutes have passed. Open In Case again to continue.'),
      h('button', { class: 'go', onclick: start }, 'Continue'));
  }
  return true;
}
function armQuiet() {
  quietTimer = setTimeout(() => { if (!expireQuiet() && deadline) armQuiet(); }, Math.max(1, deadline - Date.now()));
}
function wake() {
  clearTimeout(quietTimer);
  deadline = 0;
  if (state.session || newWords || ownerProof || document.querySelector('.wordbox, #activation, .open-actions')) {
    deadline = Date.now() + LOCK_AFTER;
    armQuiet();
  }
}
if (!DEMO) {
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'input', 'click', 'wheel']) {
    addEventListener(ev, event => {
      if (expireQuiet()) { event.stopImmediatePropagation(); if (event.cancelable) event.preventDefault(); }
      else if (event.isTrusted) wake();
    }, { capture: true, passive: false });
  }
  for (const ev of ['pageshow', 'focus']) addEventListener(ev, expireQuiet);
  document.addEventListener('visibilitychange', expireQuiet);
}
// (20 Dec, testers) Lock with changes not yet in the file asks first. On a phone, closing the page later would lose them.
function lockAsk() {
  if (DEMO || MODE !== 'home' || !state.dirty) return lockNow('hand');
  const save = h('button', { class: 'go' }, 'Save, then lock');
  save.onclick = async () => { await saveHome(save); if (!state.dirty && state.session) lockNow('hand'); };
  screen(bar('Back', () => showHome()), h('h1', null, 'Save first?'),
    h('p', { class: 'lead' }, 'Your latest changes are not in your In Case file yet. Save them, or they are lost when you close In Case.'),
    h('div', { class: 'actions' }, save, h('button', { class: 'quiet', onclick: () => lockNow('hand') }, 'Lock without saving')));
}
function lockNow(why) {
  const wasTyping = state.typing;
  current = null;
  planOrigin = null;
  state.instance = state.vault?.instance;
  state.key = null; state.session = null; state.contents = null; photoCache.clear(); reading.clear();
  clearTimeout(quietTimer);
  // (20 Dec, testers) the changes are still in this page after a quiet lock, but not in the file: say so, so nobody closes the page and loses them
  showUnlock(why === 'quiet' ? (MODE === 'home' && state.dirty && !state.vault?.saved ? 'In Case locked itself after five quiet minutes. It is not saved to a file yet: open it with your six words and press Save my In Case.' : MODE === 'home' && state.dirty ? 'In Case locked itself after five quiet minutes. Your latest changes are not in your file yet: open it with your six words and press Save.' : wasTyping ? 'In Case locked itself after five quiet minutes. What you were typing was not kept.' : 'In Case locked itself after five quiet minutes.') : '');
}

/* ---------- screens ---------- */
function openSample() {
  clearTimeout(quietTimer);
  photoCache.clear(); reading.clear();
  state.session = {};
  state.contents = JSON.parse(document.getElementById('sample').textContent);
  showHome();
}

const samplePolicy = DEMO && [
  'Oak Harbor Mutual', 'Umbrella policy', 'Named insured: Alex Morgan',
  'Policy number: OH-8421', 'Claims: (805) 555-0149', 'Renewal: April 14, 2027'
];
function samplePaper() {
  return h('div', { class: 'sample-paper' }, h('small', null, 'Sample paper'),
    h('b', null, samplePolicy[0]), samplePolicy.slice(1).join('\n'));
}
function tryPaper() {
  const existing = state.contents.entries.find(e => e.samplePaper);
  if (existing) return showEntry(existing.id);
  const e = { id: newId(), section: 'insurance', type: 'policy', draft: true,
    samplePaper: true, photos: [], created: new Date().toISOString() };
  const read = fillFromText(typeOf(e), { text: samplePolicy.join('\n'), words: [] });
  e.fields = read.fields;
  // A deliberate last-digit misread only in the fictional practice document.
  e.fields.number = 'OH-8427';
  e.unsure = ['number'];
  state.contents.entries.push(e);
  showEntry(e.id);
}

async function start() {
  if (MODE === 'home') {
    // After an idle lock, keep any newer encrypted edits waiting to be saved.
    if (!state.vault) state.vault = homeVaultFromPage();
    if (!state.vault) return showWelcome();
    return showUnlock();
  }
  let hello;
  try { hello = await online.hello(); } catch (e) {
    return screen(wordmark(), h('h1', null, 'No connection.'), h('p', { class: 'lead' }, 'In Case can’t reach your online copy right now. Check the internet and try again.'), h('button', { class: 'go', onclick: start }, 'Try again'));
  }
  ownerProof = '';
  newWords = null;
  state.instance = hello.instance;
  if (hello.restoring) return showBringIn(true);
  state.kdf = hello.kdf; state.hasCards = !!hello.cards;
  if (hello.exists) showUnlock(); else showOwnerSetup(hello.database, hello.fromInstall);
}

function showOwnerSetup(database, fromInstall) {
  const input = h('input', { id: 'activation', type: 'password', autocomplete: 'off', autocorrect: 'off',
    autocapitalize: 'none', spellcheck: 'false', placeholder: 'Paste the code here', 'aria-describedby': 'activation-message' });
  const msg = h('p', { id: 'activation-message', class: 'say', role: 'alert' });
  const go = h('button', { class: 'go', onclick: async () => {
    const pasted = input.value.trim();
    const compact = pasted.toUpperCase().replace(/[\s-]/g, '');
    const install = fromInstall && /^IC1-[a-f0-9]{32}-[a-f0-9]{12}$/.test(pasted);
    if (!install && !/^[A-HJ-NP-Z2-9]{20}$/.test(compact)) {
      say(msg, fromInstall ? 'Paste the same code you used to install In Case.' : 'Copy the whole activation code from Cloudflare. It has four groups of five characters.', 'bad');
      return input.focus();
    }
    const code = install ? pasted : compact.match(/.{5}/g).join('-');
    busy(go, 'Checking…');
    try {
      await online.activate(code);
      if (!go.isConnected || expireQuiet()) return;
      input.value = '';
      ownerProof = code;
      showWelcome();
    } catch (e) {
      if (!go.isConnected || expireQuiet()) return;
      if (e.message === 'exists') return start();
      say(msg, e.message === 'slow' ? 'Too many tries. Wait 15 minutes and try again.' :
        e.message === 'owner' ? 'That code didn’t match. Check the address and copy the code again.' :
        'Couldn’t check the code. Check your internet connection and try again.', 'bad');
      unbusy(go);
    }
  } }, 'Continue');
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go.click(); });
  const help = h('details', { class: 'owner-help' },
    h('summary', null, fromInstall ? 'I lost the code' : 'Where do I find my code?'),
    h('ol', { class: 'steps owner-steps' },
      h('li', null, h('a', { href: 'https://dash.cloudflare.com/?to=/:account/workers/d1', target: '_blank', rel: 'noopener noreferrer' }, 'Open Cloudflare'), ' with the account you used to set up In Case. Choose ', h('b', null, database || 'in-case-data'), '.'),
      h('li', null, 'Choose ', h('b', null, 'Tables'), ', then ', h('b', null, 'activate_in_case'), '.'),
      h('li', null, 'Copy the code under ', h('b', null, 'activation_code'), ' and come back here.')));
  screen(wordmark(), h('h1', null, 'Finish setup'),
    h('p', { class: 'lead' }, fromInstall ? 'Paste the same code you just used to install In Case.' :
      'Only the owner can start this copy. Use the one-time code from your Cloudflare account.'),
    h('label', { class: 'owner-label', for: 'activation' }, 'Setup code'), input, msg,
    h('div', { class: 'actions' }, go), help,
    h('details', { class: 'owner-help' }, h('summary', null, 'Have the family envelope?'),
      h('p', null, 'Don’t enter the six words here. This copy is empty. Check the address on the envelope. If it matches, look for the home copy or printed handbook. Keep the six words private.')));
}

function showWelcome() {
  if (MODE === 'home' && ONPAGE) {
    const pick = h('input', { type: 'file', hidden: true, 'aria-label': 'Your In Case file' });
    const msg = h('p', { class: 'say', role: 'alert' });
    pick.addEventListener('change', async () => {
      const f = pick.files && pick.files[0]; pick.value = '';
      if (!f) return;
      try { state.vault = vaultFromFileText(await f.text()); } catch { return say(msg, 'That isn’t an In Case file. Choose the file you saved, called In Case.', 'bad'); }
      if (!state.vault) return say(msg, 'That In Case file is empty. Choose the one you saved after your six words.', 'bad');
      state.fileName = f.name; showUnlock();
    });
    return screen(
      wordmark(),
      h('h1', null, 'In Case'),
      h('p', { class: 'lead' }, 'Already have your In Case file? Open it here. Everything happens on this device. Nothing is sent anywhere.'),
      h('div', { class: 'actions' }, h('button', { class: 'go', onclick: () => pick.click() }, 'Open my In Case'), pick),
      msg,
      h('section', { class: 'blk' }, h('h2', null, 'New here?'),
        h('p', null, 'Get a pen and paper. In Case gives you six words that lock everything. Then you save one file, and that file is your In Case.'),
        h('div', { class: 'actions' }, h('button', { class: 'quiet', onclick: showWords }, 'Start a new In Case'))));
  }
  if (MODE === 'home') return screen(
    wordmark(),
    h('h1', null, 'Let’s get started'),
    h('p', { class: 'lead' }, 'Everything stays in this one file on your computer. Nothing goes on the internet.'),
    h('p', { class: 'lead' }, 'Get a pen and paper, or use your printer. In Case will give you six words to keep in a safe.'),
    h('div', { class: 'actions' }, h('button', { class: 'go', onclick: showWords }, 'Start')),
  );
  screen(
    wordmark(),
    h('h1', null, 'Let’s get started'),
    h('p', { class: 'lead' }, 'Get a pen and paper or use a private printer. In Case will give you six words to keep in a safe.'),
    h('div', { class: 'actions' },
      h('button', { class: 'go', onclick: showWords }, 'Start'),
      h('button', { class: 'quiet', onclick: showBringIn }, 'Bring in my home copy')),
  );
}

let newWords = null;
function showWords() {
  newWords = makeWords();
  screen(
    wordmark(),
    h('h1', null, 'Your six words'),
    h('p', { class: 'lead' }, 'Write these down in order. Anyone with the words can open everything. Don’t text them or take a photo. Nobody can recover them for you.'),
    h('ol', { class: 'words' }, newWords.map((w) => h('li', null, w))),
    h('div', { class: 'actions' },
      h('button', { class: 'go', onclick: showConfirm }, 'I wrote them down'),
      h('button', { class: 'quiet', onclick: () => showEnvelope(newWords, showWordsAgain) }, 'Print them for the envelope'),
      h('button', { class: 'quiet', onclick: showWords }, 'Give me other words')),
  );
}

function showConfirm() {
  const input = wordBoxes(() => document.querySelector('main .actions button')?.click());
  const msg = h('p', { class: 'say' });
  const go = h('button', { class: 'go', onclick: async () => {
    const typed = cleanWords(input.value);
    if (typed.join(' ') !== newWords.join(' ')) return say(msg, 'That doesn’t match. Check each box against your paper.', 'bad');
    busy(go, 'Locking…');
    try {
      const contents = { note: '', sections: {}, created: new Date().toISOString() };
      if (MODE === 'home') contents.fileOnly = true;
      const made = await createVault(newWords, contents);
      if (!go.isConnected || expireQuiet()) return;
      if (MODE === 'online') {
        const r = await online.setup(made.key, made.vault);
        if (!go.isConnected || expireQuiet()) return;
        state.version = r.version; made.vault.instance = r.instance;
      }
      Object.assign(state, { vault: made.vault, key: made.key, session: made.session, contents, kdf: made.vault.kdf });
      newWords = null; wake();
      if (MODE === 'home') { state.dirty = true; return showFirstSave(); }
      showHome('Your In Case is ready.');
    } catch (e) {
      if (go.isConnected && (e.message === 'exists' || e.message === 'owner')) return start();
      unbusy(go); say(msg, 'Couldn’t confirm setup. Keep your words and reopen In Case to check.', 'bad');
    }
  } }, 'Lock it with these words');
  screen(wordmark(), h('h1', null, 'Type them once'), h('p', { class: 'lead' }, 'One word in each box, in the same order as on your paper.'), input, msg,
    h('div', { class: 'actions' }, go, h('button', { class: 'quiet', onclick: () => { const keep = newWords; screen(); newWords = keep; showWordsAgain(); } }, 'Show the words again')));
  input.focus();
}
/* The one-file In Case: save the new household into a file right after the six words. */
function showFirstSave() {
  const go = h('button', { class: 'go', onclick: () => saveHome(go, true) }, 'Save my In Case');
  screen(wordmark(), h('h1', null, 'Save your In Case'),
    h('p', { class: 'lead' }, 'Everything you write goes into one locked file. Save it now, somewhere you will find it again.'),
    h('ol', { class: 'steps' },
      h('li', null, 'Press Save my In Case.'),
      h('li', null, 'On a computer, choose a place like Documents. On a phone, it goes to Files.'),
      h('li', null, ONPAGE ? 'Next time, come back to this page, press Open my In Case and choose that file.' : 'Next time, double-click that file and type your six words.')),
    h('div', { class: 'actions' }, go),
    ONPAGE ? null : h('p', { class: 'fine' }, 'The file you downloaded is empty. You can delete it once yours is saved.'));
}
function showWordsAgain() {
  screen(wordmark(), h('h1', null, 'Your six words'), h('ol', { class: 'words' }, newWords.map((w) => h('li', null, w))),
    h('div', { class: 'actions' }, h('button', { class: 'go', onclick: showConfirm }, 'I wrote them down'),
      h('button', { class: 'quiet', onclick: () => showEnvelope(newWords, showWordsAgain) }, 'Print them for the envelope')));
}

function deviceRow() {
  const salt = state.kdf?.salt;
  if (!salt) return null;
  if (shortcut(salt, state.vault.instance)) {
    return row('Passkey on this browser', 'You can still open In Case with your six words.', 'Turn off', () => {
      screen(bar('Back', () => showHome()), h('h1', null, 'Turn off this shortcut?'),
        h('p', { class: 'lead' }, 'You’ll need the six words to open In Case in this browser. You can set this up again. The passkey stays in your device’s password manager.'),
        h('div', { class: 'actions device-actions' },
          h('button', { class: 'quiet', onclick: () => showHome() }, 'Cancel'),
          h('button', { class: 'go', onclick: () => {
            try { forgetShortcut(salt); showHome('Passkey opening is off in this browser.'); }
            catch { showHome('Couldn’t turn it off. Try again.'); }
          } }, 'Turn off')));
    });
  }
  const item = row('Open with a passkey', 'Use Face ID, your fingerprint or your device code in this browser.', 'Set up', showDeviceSetup);
  item.hidden = true;
  canSetUp().then((ok) => { if (ok) item.hidden = false; });
  return item;
}

function showDeviceSetup() {
  const input = wordBoxes(() => go.click());
  const msg = h('p', { class: 'say', role: 'status' });
  const go = h('button', { class: 'go', onclick: async () => {
    const words = cleanWords(input.value);
    if (!wordsLookRight(words)) return say(msg, 'Check the six words, one in each box.', 'bad');
    busy(go, 'Checking…');
    try {
      const wrap = await prepareShortcut(state.vault, words, state.key);
      input.value = '';
      if (go.isConnected) showPasskeyPrompt(wrap);
    } catch {
      unbusy(go);
      say(msg, 'Couldn’t confirm those words. Check them against the envelope.', 'bad');
    } finally { words.fill(''); }
  } }, 'Check words');
  screen(bar('Back', () => showHome()), h('h1', null, 'Open with a passkey'),
    h('p', { class: 'lead' }, 'Anyone who can unlock this device may be able to open In Case. Only set this up on your own device.'),
    h('h2', null, 'Confirm your six words'), input, msg, h('div', { class: 'actions' }, go));
}

function showPasskeyPrompt(wrap) {
  const session = state.session;
  const msg = h('p', { class: 'say', role: 'status' });
  const active = () => state.session === session && go.isConnected && !expireQuiet();
  const go = h('button', { class: 'go', onclick: async () => {
    busy(go, 'Setting up…');
    try {
      if (await enableDevice(state.kdf.salt, wrap, active, state.vault.instance)) {
        showHome('Ready. Next time, tap “Open In Case” in this browser.');
        return;
      }
    } catch (e) {
      say(msg, e.message === 'unsupported' ? 'This passkey can’t open In Case. Keep using your six words.' :
        'Setup didn’t finish. You can still open In Case with your six words.', 'bad');
    } finally { unbusy(go); }
  } }, 'Set up passkey');
  screen(bar('Cancel', () => showHome()), h('h1', null, 'Save a passkey'),
    h('p', { class: 'lead' }, 'When your device asks “Save a passkey?”, tap Continue. Follow the prompts to confirm it’s you.'),
    h('p', null, 'Anyone who can unlock this device may be able to see everything now. Keep the six words in a safe in case you lose this device.'),
    msg, h('div', { class: 'actions' }, go));
}

function showUnlock(note, useWords = false) {
  const record = MODE === 'online' && shortcut(state.kdf?.salt, state.instance);
  const offer = MODE === 'online' && !record;
  const remember = h('input', { type: 'checkbox', autocomplete: 'off' });
  const choice = h('label', { class: 'save-choice', hidden: true }, remember,
    h('span', null, h('b', null, 'Skip the six words next time'),
      h('small', null, 'Only on your own device. Anyone who can unlock it could see everything.')));
  if (offer) canSetUp().then(ok => { if (ok) choice.hidden = false; });
  const input = wordBoxes(() => go.click());
  const msg = h('p', { class: 'say' }, note || '');
  const go = h('button', { class: 'go', onclick: async () => {
    const words = cleanWords(input.value);
    if (words.length !== 6) return say(msg, 'Fill in all six boxes, one word in each.', 'bad');
    if (!wordsLookRight(words)) return say(msg, 'One of those words isn’t on the In Case word list. Check the spelling against the paper.', 'bad');
    const enroll = offer && !choice.hidden && remember.checked;
    remember.disabled = true;
    busy(go, 'Opening…');
    try {
      let vault = state.vault;
      if (MODE === 'online') {
        if (!state.kdf) state.kdf = (await online.hello()).kdf;
        const key = await signInKey(words, state.kdf); vault = await online.load(key);
      }
      if (!go.isConnected || expireQuiet()) return;
      if (vault.restoring) return showBringIn(true);
      const opened = await unlockVault(vault, words);
      if (!go.isConnected || expireQuiet()) return;
      const wrap = enroll ? await prepareShortcut(vault, words, opened.key) : null;
      if (!go.isConnected || expireQuiet()) return;
      Object.assign(state, { vault, key: opened.key, session: opened.session, contents: opened.contents, version: vault.version, openedWith: 'words' });
      input.value = ''; wake();
      if (wrap) return showPasskeyPrompt(wrap);
      showHome();
    } catch (e) {
      remember.disabled = false;
      unbusy(go);
      if (e.message === 'slow') say(msg, 'Too many tries. Wait fifteen minutes, then try again.', 'bad');
      else say(msg, wordsLookRight(words) ? 'Those words don’t open this In Case. Check each word against the paper and try again.' : 'One of those words isn’t on the In Case word list. Check the spelling against the paper.', 'bad');
    } finally { words.fill(''); }
  } }, 'Open');
  const passkey = record && !useWords ? h('button', { class: 'go', onclick: async () => {
    busy(passkey, 'Opening…');
    fallback.disabled = true;
    try {
      const key = await verifyDevice(record);
      const opened = await openShortcut(record, key, online.load);
      if (!passkey.isConnected || expireQuiet() || shortcut(record.vault, record.instance)?.id !== record.id) return;
      Object.assign(state, opened, { openedWith: 'device' });
      input.value = ''; wake(); showHome();
    } catch (e) {
      say(msg, e.message === 'slow' ? 'Too many tries. Wait fifteen minutes, then try again.' :
        'The passkey didn’t open In Case. Try again or use your six words.', 'bad');
    } finally { unbusy(passkey); fallback.disabled = false; }
  } }, 'Open In Case') : null;
  const fallback = h('button', { class: 'quiet', onclick: () => showUnlock('', true) }, 'Use the six words instead');
  if (passkey) return screen(wordmark(), h('h1', null, 'Welcome back'),
    h('p', { class: 'lead' }, 'Tap below, then use your face, fingerprint or device code.'),
    msg, h('div', { class: 'actions open-actions' }, passkey, fallback));
  const withCards = !CARDS_ON ? false : MODE === 'home' ? !!(state.vault && state.vault.keys.some((k) => k.id === 'cards')) : state.hasCards;
  screen(record ? bar('Back', () => showUnlock()) : wordmark(), h('h1', null, 'Open In Case'),
    h('p', { class: 'lead' }, 'Use the six words you wrote down, or the paper in the envelope. Put one word in each box, in order.'), input, offer ? choice : null, msg,
    h('div', { class: 'actions' }, go, withCards ? h('button', { class: 'quiet', onclick: showOpenCards }, 'Open with two cards') : null),
    MODE === 'home' ? h('p', { class: 'where' }, 'In Case file · off the internet') : null);
  input.focus();
}

async function persist(msgEl, extra) {
  const { session, contents, key, version } = state;
  if (!session || !contents) return false;
  if (MODE === 'online') {
    delete contents.pendingHomeCode;
    delete contents.backupVersion;
    if (extra?.backupCode) {
      if (extra.base !== version) return false;
      contents.pendingHomeCode = extra.backupCode;
      contents.backupVersion = version + 1;
      extra = { backup: true };
    }
    try {
      const vault = await relock(state.vault, session, contents);
      if (session !== state.session) return false;
      vault.version = await online.save(key, vault, version, extra);
      if (session !== state.session) return false;
      state.version = vault.version;
      state.vault = vault;
    }
    catch (e) {
      delete contents.pendingHomeCode;
      delete contents.backupVersion;
      if (e.message === 'changed') { say(msgEl, 'In Case was changed on another device. Lock and open it again to see the newest version.', 'bad'); return false; }
      say(msgEl, 'Couldn’t save. Check the internet and try again.', 'bad'); return false;
    }
  } else {
    const vault = await relock(state.vault, session, contents);
    if (session !== state.session) return false;
    state.vault = vault;
    state.dirty = true;
  }
  return true;
}

function backupReminder(c, safety, refreshStatus) {
  const since = Date.parse(c.backupChecked || c.homeMade || c.created);
  if (Number.isFinite(since) && Date.now() - since < 90 * 86400000) return null;
  const msg = h('p', { class: 'say', role: 'status' });
  const jump = h('button', { class: 'ink small', onclick: () => {
    safety.scrollIntoView({ block: 'start' });
    safety.querySelector('button').focus({ preventScroll: true });
  } }, 'Keep it safe');
  const confirm = h('button', { class: 'quiet small', onclick: async () => {
    const old = c.backupChecked;
    busy(confirm, 'Saving…');
    c.backupChecked = new Date().toISOString();
    try {
      if (await persistQueued(msg)) {
        if (state.contents === c && confirm.isConnected) {
          refreshStatus();
          say(msg, MODE === 'home' ? (solo() ? 'Press Save to keep your reminder date.' : 'Save this home copy to keep your reminder date.') : 'We’ll remind you again in 90 days.', 'good');
          confirm.closest('.reminder').replaceChildren(msg);
        }
        return;
      }
    } catch { say(msg, 'Couldn’t save your reminder. Try again.', 'bad'); }
    c.backupChecked = old;
    unbusy(confirm);
  } }, 'Both up to date');
  return h('section', { class: 'blk reminder' }, h('h2', null, 'Time for a backup'),
    h('p', null, MODE === 'home' ? (solo() ? 'Check your saved In Case file is the newest one, and print a new handbook.' : 'Save a fresh home copy and print a new handbook.') : 'Update the home copy and print a fresh handbook.'),
    h('div', { class: 'actions' }, jump, confirm), msg);
}

function showHome(flash) {
  const c = state.contents; current = null; planOrigin = null;
  const msg = h('p', { class: 'say' }, flash || '');
  const note = h('textarea', { rows: 5, class: 'note', placeholder: 'Write the first thing your family should know. Where the papers are. Who to call first.' });
  note.value = c.note || '';
  const saveNote = !DEMO && solo() ? h('button', { class: 'go small', onclick: (ev) => withSavedNote(saveHome)(ev.currentTarget) }, 'Save') : h('button', { class: 'go small', onclick: async () => {
    busy(saveNote, 'Saving…'); c.note = note.value;
    const ok = await persistQueued(msg); unbusy(saveNote);
    if (ok) say(msg, DEMO ? 'Updated for this demo.' : MODE === 'online' ? 'Saved.' : saveHint(), 'good');
    refreshStatus();
  } }, 'Save');

  const status = h('p', { class: 'status' });
  function refreshStatus() {
    if (DEMO) { status.textContent = 'Morgan family demo · Reload to start over.'; return; }
    status.textContent = MODE === 'online'
      ? 'Online · your own copy · saved ' + when(state.vault.saved)
      : (solo() ? 'Your In Case file · ' : 'Home copy · off the internet · ') + (state.dirty ? 'not saved yet' : 'saved ' + when(state.vault.saved));
  }
  refreshStatus();

  const entries = c.entries || [];
  const counts = SECTIONS.map((s) => entries.filter((e) => e.section === s.id && !e.draft).length);
  const filled = counts.filter(Boolean).length;
  const tiles = h('div', { class: 'tiles' }, SECTIONS.map((s, i) => {
    const n = counts[i]; const dr = entries.filter((e) => e.section === s.id && e.draft).length;
    return h('button', { class: 'tile' + (n ? ' has' : ''), onclick: () => showSection(s.id) }, h('b', null, s.name),
      h('div', { class: 'cnt' }, n ? h('i', null, String(n)) : null, h('small', null, n ? s.unit[n === 1 ? 0 : 1] : dr ? dr + ' to check' : 'Empty')),
      h('div', { class: 'bar2' }, h('span', { style: 'width:' + (n ? 100 : 0) + '%' })));
  }));
  const hint = missing(entries)[0];
  const hintBox = hint ? h('section', { class: 'miss' }, h('h2', null, 'What’s missing'), h('p', null, hint.text),
    h('button', { class: 'ink', onclick: () => showSection(hint.section) }, 'Go to ' + section(hint.section).name)) : null;

  const withSavedNote = action => async button => {
    if (reading.size || state.session?.addingPhotos) return alertSoft('Wait for the photos to finish, then try again.');
    if (note.value !== (c.note || '') || state.session?.photoWarning) {
      c.note = note.value;
      if (!await persistQueued(msg) || !button.isConnected) return;
    }
    if (!button.isConnected || !state.session) return;
    note.readOnly = true;
    try { await action(button); } finally { note.readOnly = false; }
  };
  const safety = DEMO ? h('section', { class: 'blk' }, h('h2', null, 'Keep it safe'),
    row('Family handbook', 'See what the family would have on paper.', 'View', showHandbook))
    : MODE === 'online' ? h('section', { class: 'blk' },
    h('h2', null, 'Keep it safe'),
    row('Print the handbook', 'Who to call and where the papers are, for the family. No passwords or account numbers.', 'Print', showHandbook),
    row('Print the envelope sheet', 'The address and the six words, to seal in an envelope and keep in the safe.', 'Print', askForEnvelope),
    CARDS_ON ? cardsRow() : null,
    deviceRow(),
    row('Update the home copy', 'This file opens offline on a computer. On a phone, use your In Case web address.', 'Make it', withSavedNote(makeHomeCopy)),
    row('Erase the online copy', 'Only after your home copy opens. It asks for the code your home copy shows.', 'Erase', showErase),
  ) : solo() ? h('section', { class: 'blk' },
    h('h2', null, 'Keep it safe'),
    row('Save', 'Saves everything into your In Case file. Do it before you close In Case.', 'Save', withSavedNote(saveHome)),
    row('Print the handbook', 'Who to call and where the papers are, for the family. No passwords or account numbers.', 'Print', showHandbook),
    row('Print the envelope sheet', 'The six words and where the file is, to seal in an envelope and keep in the safe.', 'Print', askForEnvelope),
    h('p', { class: 'fine' }, 'Keep the file in iCloud Drive, Dropbox or Google Drive, so it is safe if a device breaks. It is locked, so only the six words open it.'),
  ) : h('section', { class: 'blk' },
    h('h2', null, 'Keep it safe'),
    row('Save this home copy', 'Saves your changes into the file. Pick your USB stick.', 'Save', withSavedNote(saveHome)),
    row('Print the handbook', 'Who to call and where the papers are, for the family. No passwords or account numbers.', 'Print', showHandbook),
    row('Print the envelope sheet', 'The six words, to seal in an envelope and keep in the safe.', 'Print', askForEnvelope),
    CARDS_ON ? cardsRow() : null,
    state.contents.homeCode ? h('div', { class: 'code' }, h('small', null, 'Home copy code'), h('b', null, state.contents.homeCode.replace(/(\d{3})(\d{3})/, '$1 $2')), h('small', null, 'Your online In Case asks for this before it erases itself.')) : null,
    h('p', { class: 'fine' }, 'To put it online again: open your online In Case and choose Bring in my home copy.'),
  );

  const topSave = !DEMO && solo() ? h('button', { class: 'go small', onclick: (ev) => withSavedNote(saveHome)(ev.currentTarget) }, 'Save') : null;   // (18 Dec) the click hands over the button itself; before, this Save did nothing
  heroScreen(h('header', { class: 'bar' }, wordmark(), topSave ? h('div', { class: 'barbtns' }, topSave, h('button', { class: 'quiet small', onclick: async () => { const n = document.querySelector('textarea.note'); if (n && n.value !== (state.contents.note || '')) { state.contents.note = n.value; await persistQueued(h('p')); } lockAsk(); } }, 'Lock')) : h('button', { class: 'quiet small', onclick: DEMO ? () => {
      if (confirm('Reset the Morgan family demo? This will clear your demo changes. This cannot be undone.')) openSample();
    } : lockAsk }, DEMO ? 'Reset' : 'Lock')), [
    h('h1', null, 'Your In Case'),
    h('div', { class: 'big9' }, h('b', null, String(filled)), h('span', null, 'of ' + SECTIONS.length + ' parts filled')),
    h('div', { class: 'segs' }, SECTIONS.map((s, i) => h('span', { class: counts[i] ? 'on' : '' }))),
    status,
    h('button', { class: 'go happened', onclick: showWhatHappened }, 'Something happened?'),
  ],
    msg, photoWarning(),
    DEMO ? h('div', { class: 'actions demo-actions' },
      h('button', { class: 'quiet', onclick: tryPaper }, 'Try a document'),
      h('button', { class: 'quiet', onclick: showHandbook }, 'Handbook')) : null,
    h('section', { class: 'blk' }, h('h2', null, DEMO ? 'Family note' : 'Start here'), h('p', { class: 'fine' }, DEMO ? 'Try changing the note. Use made-up details only.' : 'This note goes in the printed handbook. Keep passwords, codes and account numbers out of it. They are safe in the parts below.'), note, h('div', { class: 'actions' }, saveNote)),
    DEMO ? null : backupReminder(c, safety, refreshStatus),
    hintBox,
    h('section', { class: 'blk' }, h('h2', null, 'What’s inside'), tiles),
    safety,
  );
}
function row(title, text, label, fn) {
  const b = h('button', { class: 'quiet small' }, label);
  b.addEventListener('click', () => fn(b));
  return h('div', { class: 'row' }, h('div', null, h('b', null, title), h('small', null, text)), b);
}

/* Online -> make a home copy (a file with In Case and the locked data inside). */
async function makeHomeCopy(button) {
  busy(button, 'Making…');
  try {
    const session = state.session;
    await saveChain;
    if (reading.size) throw new Error('reading');
    const response = await fetch('home.html', { cache: 'no-store' });
    if (!response.ok) throw new Error('template');
    const template = await response.text();
    if (state.session !== session || !button.isConnected) return;
    const base = state.version;
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
    const homeVault = await relock(state.vault, state.session, { ...state.contents, pendingHomeCode: undefined, backupVersion: undefined, homeCode: code, homeMade: new Date().toISOString() });
    const ids = [...new Set((state.contents.entries || []).flatMap((e) => e.photos || []))];
    homeVault.photos = {};
    for (const pid of ids) {
      if (state.session !== session || !button.isConnected) return;
      const box = await online.photoGet(state.key, pid);
      const bytes = await unlockBytes(session, box);
      bytes.fill(0);
      homeVault.photos[pid] = box;
    }
    if (state.session !== session || !button.isConnected) return;
    const confirmCurrent = async () => {
      if (state.session !== session || !button.isConnected) throw new Error('cancelled');
      const latest = await online.load(state.key);
      if (state.session !== session || !button.isConnected) throw new Error('cancelled');
      if (state.version !== base || latest.version !== base || latest.instance !== homeVault.instance || latest.restoring)
        throw new Error('changed');
    };
    const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
    const result = await saveFile(homeFileText(template, homeVault), 'In Case home copy ' + stamp + '.html', confirmCurrent);
    unbusy(button);
    if (result === 'cancelled') return;
    if (state.session !== session || !button.isConnected) return;
    const saved = await persistQueuedWith(document.querySelector('.say'), { backupCode: code, base });
    if (state.session !== session || !button.isConnected) return;
    if (!saved) {
      const warning = h('p', { class: 'say bad', role: 'alert' }, 'We couldn’t confirm the new copy is current. The online copy stays locked against erasing. Reopen In Case and make a new home copy.');
      button.closest('.row').after(warning);
      warning.scrollIntoView({ block: 'center' });
      return;
    }
    screen(wordmark(), h('h1', null, result === 'saved' ? 'Your home copy is ready' : 'Check your download'),
      h('ol', { class: 'steps' },
        h('li', null, result === 'saved' ? 'It’s saved where you chose. Put it on a USB stick if it isn’t there already.' : 'Look for “In Case home copy” in your downloads. Keep your previous copy until you check the new one.'),
        h('li', null, 'On a phone? Move the file to a computer first. Open it in a web browser and enter the six words to check it works.'),
        h('li', null, 'Keep the USB stick in the safe. It’s wise to keep a second copy.')),
      h('div', { class: 'actions' }, h('button', { class: 'go', onclick: () => showHome() }, 'Done')));
  } catch (e) {
    unbusy(button);
    if (!button.isConnected) return;
    alertSoft(e.message === 'existing-file' ? 'Keep your previous copy. Choose a new file name for this backup.' :
      e.message === 'changed' ? 'In Case has newer changes. Lock it and open it again before making a home copy.' :
      'Couldn’t make the home copy. Try again.');
  }
}

function showErase() {
  const input = h('input', { inputmode: 'numeric', autocomplete: 'off', placeholder: '6-digit code', 'aria-label': 'Home copy code' });
  const msg = h('p', { class: 'say' });
  const go = h('button', { class: 'danger', disabled: true }, 'Erase the online copy');
  const version = state.version;
  const want = state.contents.backupVersion === version && state.contents.pendingHomeCode;
  input.addEventListener('input', () => { go.disabled = !(want && input.value.replace(/\D/g, '') === want); });
  go.addEventListener('click', async () => {
    busy(go, 'Erasing…');
    try { await online.erase(state.key, version, state.vault.instance); try { forgetShortcut(state.kdf.salt); } catch {} lockNow('hand'); screen(wordmark(), h('h1', null, 'The online copy is erased.'), h('p', { class: 'lead' }, 'Your In Case now lives only in your home copy. To remove In Case from Cloudflare completely, follow the last two steps on the setup page.')); }
    catch (e) { unbusy(go); say(msg, e.message === 'changed' ? 'Your online copy changed. Reopen In Case and make a fresh home copy first.' : 'Couldn’t erase. Try again.', 'bad'); }
  });
  screen(wordmark(), h('h1', null, 'Erase the online copy'),
    h('p', { class: 'lead' }, want ? 'Open your home copy, type your six words, and type the code it shows here.' : 'First make a home copy on this device with Update the home copy. Then open it, and type the code it shows here.'),
    input, msg, h('div', { class: 'actions' }, go, h('button', { class: 'quiet', onclick: () => showHome() }, 'Not now')),
    h('p', { class: 'fine' }, 'This permanently erases the online copy and its photos. This cannot be undone. Your home copy stays on your computer or USB stick.'));
}

async function saveHome(button, first) {
  busy(button, 'Saving…');
  const session = state.session;
  try {
    await saveChain;
    if (!button.isConnected || session !== state.session) return;
    if (reading.size || session.addingPhotos) return alertSoft('Wait for the photos to finish, then try again.');
    const snapshot = state.vault;
    const pending = saveChain;
    const result = await saveFile(homeFileText(PRISTINE, snapshot), solo() ? 'In Case.html' : 'In Case home copy.html');
    if (result === 'cancelled' || session !== state.session) return;
    const current = snapshot === state.vault && pending === saveChain && !reading.size && !session.addingPhotos;
    if ((result === 'saved' || (result === 'downloaded' && solo())) && current) state.dirty = false;
    if (!button.isConnected) return;
    if (!current) return alertSoft(solo() ? 'There are newer changes. Press Save again.' : 'There are newer changes. Save this home copy again.');
    if (solo()) return showHome(first ? (result === 'saved' ? 'Your In Case is saved. Start with the note below.' : 'Your In Case is saved in your downloads or Files, as “' + state.lastDownload + '”. Start with the note below.')
      : result === 'saved' ? 'Saved into your In Case file.'
      : 'Saved as a new file, “' + state.lastDownload + '”, in your downloads or Files. Next time, open the one with the newest date.');
    showHome(result === 'saved' ? 'Saved into the file.' : 'Check your downloads. Open the new file and check your changes before replacing the old copy.');
  } catch { if (button.isConnected) alertSoft('Couldn’t save the file. Keep the old copy and try again.'); }
  finally { unbusy(button); }
}

/* Online, empty: put a home copy back online. */
function showBringIn(resume = false) {
  resume = resume === true;
  const file = h('input', { type: 'file', 'aria-label': 'Your home copy' });
  const input = wordBoxes(() => document.querySelector('main .actions button')?.click());
  const msg = h('p', { class: 'say' });
  const go = h('button', { class: 'go', onclick: async () => {
    const f = file.files && file.files[0]; if (!f) return say(msg, 'First pick your home copy file.', 'bad');
    const words = cleanWords(input.value); if (words.length !== 6) return say(msg, 'Fill in all six boxes, one word in each.', 'bad');
    busy(go, 'Bringing it in…');
    try {
      const text = await f.text();
      const m = text.match(/<script id="vault" type="application\/json">([\s\S]*?)<\/script>/);
      if (!m) throw new Error('not-home');
      const vault = JSON.parse(m[1]);
      const opened = await unlockVault(vault, words);
      delete opened.contents.homeCode; delete opened.contents.pendingHomeCode; delete opened.contents.backupVersion; delete opened.contents.homeMade;
      const photos = vault.photos || {};
      const ids = [...new Set((opened.contents.entries || []).flatMap((e) => e.photos || []))];
      for (const id of ids) {
        try {
          if (!photos[id]) throw new Error();
          if (JSON.stringify(photos[id]).length > 1900 * 1024) throw new Error('oversized');
          const bytes = await unlockBytes(opened.session, photos[id]);
          bytes.fill(0);
        } catch (e) { if (e.message === 'oversized') throw e; throw new Error('missing-photo'); }
      }
      const source = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[1])))).join('.');
      const clean = await relock({ ...vault, photos: undefined }, opened.session, opened.contents);
      delete clean.photos; delete clean.restoring; clean.version = 1;
      // Allow room for the installation ID, base version and transfer marker.
      if (JSON.stringify(clean).length + source.length + 256 > 20 * 1024 * 1024) throw new Error('oversized');
      if (!go.isConnected || expireQuiet()) return;
      const hello = await online.hello();
      if (!go.isConnected || expireQuiet()) return;
      if (hello.exists) {
        if (!hello.restoring) throw new Error('exists');
        const previous = await online.load(opened.key);
        if (previous.restoring !== source) throw new Error('different-file');
        clean.instance = previous.instance;
      } else {
        const staged = ids.length ? { ...clean, restoring: source } : clean;
        clean.instance = (await online.setup(opened.key, staged, opened.contents.cards?.signIn)).instance;
      }
      if (ids.length) {
        for (const id of ids) await online.photoPut(opened.key, id, photos[id]);
        clean.version = await online.save(opened.key, clean, 1, { finishRestore: source });
      }
      if (!go.isConnected || expireQuiet()) return;
      Object.assign(state, { vault: clean, key: opened.key, session: opened.session, contents: opened.contents, version: clean.version, kdf: clean.kdf, openedWith: 'words', hasCards: !!(opened.contents.cards && opened.contents.cards.signIn) });
      wake(); showHome('Your home copy is online again.');
    } catch (e) {
      if (go.isConnected && (e.message === 'exists' || e.message === 'owner')) return start();
      unbusy(go); say(msg, e.message === 'oversized' ? 'This copy is too large to bring online. Keep the original and use a smaller copy.' :
      e.message === 'missing-photo' ? 'A photo is missing or unreadable. Use a complete home copy.' :
      e.message === 'different-file' ? 'Choose the same home copy you started with.' :
      e.message === 'exists' ? 'There’s already a copy online. Reopen In Case.' :
      e.message === 'not-home' ? 'That file isn’t an In Case home copy.' : e.message === 'wrong-words' ? 'Those words don’t open that home copy.' : 'Couldn’t finish. Keep your home copy and try again with the same file.', 'bad'); }
  } }, 'Bring it in');
  screen(wordmark(), h('h1', null, 'Bring in my home copy'), h('p', { class: 'lead' }, resume ? 'The transfer stopped. Choose the same home copy and enter its six words to finish bringing the photos online.' : 'Pick the In Case file from your USB stick, then type your six words.'), file, input, msg,
    h('div', { class: 'actions' }, go, resume ? null : h('button', { class: 'quiet', onclick: showWelcome }, 'Back')));
}


/* ---------- papers: sections, adding with photos, the quick check ---------- */
let current = null;
const reading = new Map();          // entry id -> true while its photo is being read
let saveChain = Promise.resolve();  // saves go one after the other, never two at once
function persistQueued(msgEl, extra, rollback) {
  const session = state.session;
  const run = saveChain.then(async () => {
    if (!session || state.session !== session) return false;
    const target = msgEl || document.querySelector('.say') || h('p', { class: 'say' });
    try {
      const saved = DEMO ? true : await persist(target, extra);
      if (!saved) rollback?.();
      else if (session === state.session) {
        session.photoWarning = '';
        document.querySelector('[data-photo-warning]')?.remove();
      }
      return saved;
    } catch {
      rollback?.();
      say(target, 'Couldn’t save this change. Try again.', 'bad');
      return false;
    }
  });
  saveChain = run.catch(() => {});
  return run;
}

async function removeEntry(e, msg) {
  const { contents, session } = state;
  const index = contents.entries.indexOf(e);
  if (index === -1) return false;
  contents.entries.splice(index, 1);
  if (!await persistQueued(msg)) {
    contents.entries.splice(index, 0, e);
    return false;
  }
  for (const pid of e.photos || []) {
    if (session !== state.session) return false;
    if (contents.entries.some((other) => other.photos?.includes(pid))) continue;
    try { await dropPhoto(pid); } catch { /* The saved archive no longer references this photo. */ }
  }
  return session === state.session;
}

// Only show a return link when this screen was reached from a family checklist.
let planOrigin = null;
function backToPlan() {
  if (!planOrigin) return null;
  const { kind, task, error } = planOrigin;
  return h('button', { class: 'quiet small plan-back noprint', onclick: () => {
    showPlan(kind, error);
    const row = document.querySelector('[data-task="' + task + '"]');
    if (row) {
      row.querySelector('.done')?.focus({ preventScroll: true });
      row.scrollIntoView({ block: 'center' });
    }
  } }, kind === 'hospital' ? 'Back to hospital checklist' : 'Back to family checklist');
}

function bar(backLabel, backFn) {
  return h('header', { class: 'bar' }, wordmark(), h('button', { class: 'quiet small', onclick: backFn }, backLabel));
}
const entriesOf = (sid) => (state.contents.entries || []).filter((e) => e.section === sid);

function showSection(sid, flash) {
  if (sid === 'letters') return showLetters(flash);
  const sec = section(sid); current = { screen: 'section', sid };
  const all = entriesOf(sid); const done = all.filter((e) => !e.draft); const drafts = all.filter((e) => e.draft);
  const busyN = drafts.filter((e) => reading.has(e.id)).length;
  const tray = drafts.length ? h('button', { class: 'tray', disabled: busyN === drafts.length, onclick: () => showEntry(drafts.find((e) => !reading.has(e.id)).id) },
    h('b', null, busyN ? 'Reading ' + busyN + (busyN === 1 ? ' photo' : ' photos') + '…' : drafts.length + (drafts.length === 1 ? ' paper is' : ' papers are') + ' ready for a quick check'),
    h('small', null, busyN && busyN < drafts.length ? (drafts.length - busyN) + ' ready so far' : busyN ? 'This takes a few seconds each' : 'Look each one over, then save it')) : null;
  const list = h('div', { class: 'list' }, done.map((e) => { const t = typeOf(e); const np = (e.photos || []).length;
    return h('button', { class: 'item', onclick: () => showPaper(e.id) }, h('b', null, entryTitle(e)), h('small', null, [(e.fields && e.fields.kind) || (t ? t.name : ''), np ? np + (np === 1 ? ' photo' : ' photos') : ''].filter(Boolean).join(' · '))); }));
  const pick = (then) => sec.types.length === 1 ? then(sec.types[0].id) : showTypes(sid, then);
  const entries = state.contents.entries || [];
  const bl = sec.belongs || [];
  const matches = (b, e) => !e.draft && e.section === (b.sec || sid) && e.type === b.type && Object.entries(b.set || {}).every(([k, val]) => (Array.isArray(val) ? val : [val]).includes(e.fields && e.fields[k]));
  const used = new Set();
  const line = (e) => {
    const t = typeOf(e); const f = e.fields || {};
    const detail = ['company', 'bank', 'lender', 'name', 'place', 'who', 'what', 'service', 'car', 'address', 'to', 'text'].map((k) => f[k]).find((x) => x && String(x).trim());
    const main = t && t.title === 'kind' ? (detail || entryTitle(e)) : entryTitle(e);
    const np = (e.photos || []).length;
    return h('button', { class: 'bitem', onclick: () => showPaper(e.id) }, h('span', null, String(main).split('\n')[0].slice(0, 70)), np ? h('small', null, np + (np === 1 ? ' photo' : ' photos')) : null);
  };
  const rows = bl.map((b) => {
    const mine = entries.filter((e) => matches(b, e)); mine.forEach((e) => { if (e.section === sid) used.add(e.id); });
    const add = () => typeItIn(b.sec || sid, b.type, presetOf(b));
    return h('div', { class: 'brow' + (mine.length ? ' on' : '') },
      h('div', { class: 'btop' }, h('span', { class: 'btick', 'aria-hidden': 'true' }, mine.length ? '✓' : ''),
        h('b', null, b.label, b.sec ? h('small', null, 'Saved in ' + section(b.sec).name) : null),
        mine.length ? h('button', { class: 'plus', onclick: add, 'aria-label': 'Add another ' + b.label }, '+ Add') : h('button', { class: 'go small', onclick: add }, 'Add')),
      mine.length ? h('div', { class: 'bitems' }, mine.map(line)) : null);
  });
  const nGot = rows.filter((r) => r.classList.contains('on')).length;
  const rest = done.filter((e) => !used.has(e.id));
  screen(bar('Home', () => showHome()), backToPlan(), h('h1', null, sec.name), h('p', { class: 'lead' }, sec.about || ''), flash ? h('p', { class: 'say good' }, flash) : null, photoWarning(), tray,
    bl.length > 1 ? h('section', { class: 'belongs' },
      h('div', { class: 'bhead' }, h('h2', null, 'What belongs here'), h('span', { class: 'bcount' + (nGot === bl.length ? ' all' : '') }, nGot + ' of ' + bl.length)),
      rows) : null,
    rest.length ? h('section', { class: 'belongs' }, h('h2', null, bl.length > 1 ? 'Also in here' : 'In here now'), h('div', { class: 'bitems flat' }, rest.map(line))) : null,
    !done.length && bl.length <= 1 ? h('p', { class: 'lead' }, 'Nothing here yet.') : null,
    h('div', { class: 'actions' },
      DEMO ? (sid === 'insurance' ? h('button', { class: 'go', onclick: tryPaper }, 'Try a sample document') : null) : h('button', { class: 'go', onclick: () => pick((tid) => choosePhotos(sid, tid)) }, 'Add with photos'),
      h('button', { class: 'quiet', onclick: () => pick((tid) => typeItIn(sid, tid)) }, 'Type it in')),
    h('p', { class: 'fine' }, DEMO ? 'Use made-up details. Photos are off in this demo.' : 'Take a photo of a paper and In Case tries to fill in the lines for you. Photos are read right here on this device. Nothing is sent anywhere to be read.'));
}

function showTypes(sid, then) {
  const sec = section(sid);
  screen(bar('Back', () => showSection(sid)), h('h1', null, 'What kind of paper?'),
    h('div', { class: 'list' }, sec.types.map((t) => h('button', { class: 'item', onclick: () => then(t.id) }, h('b', null, t.name)))));
}

function choosePhotos(sid, tid) {
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none' });
  document.body.append(input);
  input.addEventListener('change', async () => {
    const session = state.session;
    const files = [...input.files]; input.remove(); if (!files.length || !session) return;
    showSection(sid, 'Adding ' + files.length + (files.length === 1 ? ' photo' : ' photos') + '…');
    session.addingPhotos = (session.addingPhotos || 0) + 1;
    try { for (const f of files) {
      try {
        const bytes = await shrink(f);
        if (!session || session !== state.session) return;
        const pid = await savePhoto(bytes);
        const e = { id: newId(), section: sid, type: tid, fields: {}, unsure: [], photos: [pid], draft: true, created: new Date().toISOString() };
        (state.contents.entries = state.contents.entries || []).push(e);
        reading.set(e.id, true); await savePhotoDraft(session);
        if (session !== state.session) return;
        refresh();
        readInto(e, bytes);
      } catch (err) { if (session !== state.session) return; showSection(sid, ''); alertSoft('One photo couldn’t be added. Try it again.'); }
    } } finally { session.addingPhotos--; }
  });
  input.click();
}

function photoWarning() {
  const text = state.session?.photoWarning;
  if (!text) return null;
  return h('div', { 'data-photo-warning': true, role: 'alert' },
    h('p', { class: 'say bad' }, text),
    h('button', { class: 'quiet small', onclick: async ev => {
      const retry = ev.currentTarget;
      busy(retry, 'Saving…');
      await savePhotoDraft(state.session);
      if (retry.isConnected) unbusy(retry);
    } }, 'Try saving again'));
}

async function savePhotoDraft(session) {
  const warning = h('p');
  if (await persistQueued(warning) || session !== state.session) return;
  session.photoWarning = 'Photo changes aren’t saved. ' + (warning.textContent || 'Try again.');
  const existing = document.querySelector('[data-photo-warning]');
  if (existing) existing.replaceWith(photoWarning());
  else document.querySelector('main')?.prepend(photoWarning());
}

let scanQueue = Promise.resolve();
async function readInto(e, bytes) {
  const session = state.session;
  // The two passes share one reader. Keep a batch in order and discard old sessions.
  const job = scanQueue.then(() => session === state.session ? readPhoto(bytes) : null);
  scanQueue = job.then(() => {}, () => {});
  try {
    const result = await job;
    if (session !== state.session) return;
    const got = fillFromText(typeOf(e), result);
    const added = Object.keys(got.fields).filter(k => !e.fields[k] && !(current?.id === e.id && current.edited.has(k)));
    for (const k of added) e.fields[k] = got.fields[k];
    e.unsure = [...new Set([...(e.unsure || []), ...got.unsure.filter(k => added.includes(k))])];
    e.read = true;
    e.readFailed = !Object.keys(got.fields).length;
  } catch {
    if (session !== state.session) return;
    e.readFailed = true;
  }
  reading.delete(e.id);
  if (!state.contents.entries.includes(e)) return;
  if (current?.id === e.id) current.finish?.();
  await savePhotoDraft(session);
  if (session === state.session) refresh();
}
function refresh() {
  if (current?.screen === 'section' && state.session) showSection(current.sid);
}

function typeItIn(sid, tid, preset) {
  const e = { id: newId(), section: sid, type: tid, fields: { ...(preset || {}) }, preset: Object.keys(preset || {}), unsure: [], photos: [], draft: true, typed: true, created: new Date().toISOString() };
  (state.contents.entries = state.contents.entries || []).push(e);
  showEntry(e.id);
}

async function showEntry(id) {
  const e = (state.contents.entries || []).find((x) => x.id === id); if (!e) return showHome();
  if (e.type === 'letter') return writeLetter(e);
  const t = typeOf(e); const isReading = reading.has(e.id);
  const edited = new Set();
  current = { screen: 'entry', id, edited };
  let warned = false;
  const leave = () => { if (state.typing && !warned) { warned = true; return say(msg, e.draft ? 'You typed something. Press Save record to keep it, or Back again to leave without it.' : 'You changed this. Press Save record to keep it, or Back again to leave it as it was.', 'bad'); } if (e.typed && e.draft && !e.photos?.length && !Object.entries(e.fields).some(([k, v]) => v && !(e.preset || []).includes(k))) state.contents.entries = state.contents.entries.filter((x) => x !== e); e.draft ? showSection(e.section) : showPaper(e.id); };
  const msg = h('p', { class: 'say' });
  const photoBox = h('div', { class: 'photos' });
  const fields = h('div', { class: 'fields' });
  const inputs = {};
  for (const f of t.fields) {
    const id2 = 'f-' + f.key; let input;
    if (f.kind === 'long') input = h('textarea', { id: id2, rows: 4 });
    else if (f.kind === 'choice' || f.kind === 'yesno') input = h('select', { id: id2 }, h('option', { value: '' }, 'Choose'), (f.kind === 'yesno' ? ['Yes', 'No'] : f.options).map((o) => h('option', { value: o }, o)));
    else input = h('input', { id: id2, type: !DEMO && f.kind === 'secret' ? 'password' : 'text', autocomplete: 'off', inputmode: f.kind === 'phone' ? 'tel' : null, placeholder: f.placeholder || '' });
    input.value = e.fields[f.key] || '';
    const unsure = (e.unsure || []).includes(f.key);
    const label = h('div', { class: 'label' }, h('label', { for: id2 }, f.label), unsure ? h('span', { class: 'check' }, 'Check this') : null);
    input.addEventListener('input', () => { edited.add(f.key); const c = label.querySelector('.check'); if (c) c.remove(); e.unsure = (e.unsure || []).filter((k) => k !== f.key); });
    const wrap = f.kind === 'secret' ? h('div', { class: 'secret' }, input, h('button', { class: 'quiet small', type: 'button', onclick: (ev) => { const show = input.type === 'password'; input.type = show ? 'text' : 'password'; ev.target.textContent = show ? 'Hide' : 'Show'; } }, 'Show')) : input;
    inputs[f.key] = input; fields.append(h('div', { class: 'field' + (unsure ? ' unsure' : '') }, label, wrap));
  }
  const save = h('button', { class: 'go', onclick: async () => {
    if (DEMO && e.samplePaper && e.draft && inputs.number.value.trim().toUpperCase() !== 'OH-8421') {
      say(msg, 'The sample shows OH-8421. Enter that policy number to finish.', 'bad');
      inputs.number.focus();
      inputs.number.select();
      return;
    }
    // (20 Dec, testers) an empty record would count a part as filled: at least one typed line or a photo is needed
    const typedSomething = Object.entries(inputs).some(([k, input]) => input.value.trim() && !(e.preset || []).includes(k));   // a kind the person chose counts; one filled in for them (Checking) does not
    if (!typedSomething && !(e.photos && e.photos.length) && !e.photo) { say(msg, 'Type at least one thing before you save.', 'bad'); Object.values(inputs).find((i) => i.tagName !== 'SELECT')?.focus(); return; }
    for (const [k, input] of Object.entries(inputs)) e.fields[k] = input.value.trim();
    e.draft = false; delete e.typed; delete e.preset; e.updated = new Date().toISOString();
    busy(save, 'Saving…'); const ok = await persistQueued(msg); unbusy(save);
    if (ok) { const next = entriesOf(e.section).find((x) => x.draft && !reading.has(x.id)); next ? showEntry(next.id) : showPaper(e.id, !DEMO && MODE === 'home' && state.dirty ? (solo() ? 'Record kept here. Press Save to put it in your In Case file.' : saveHint('Record saved here.')) : ''); }
  } }, 'Save record');   // (19 Dec) was "Save": in a file copy it keeps the record here, and the file itself is saved from the home screen
  const del = h('button', { class: 'quiet', onclick: async () => {
    if (!confirm('Delete “' + entryTitle(e) + '”' + (e.photos?.length ? ' and its photos' : '') + '? This cannot be undone.')) return;
    busy(del, 'Deleting…');
    if (await removeEntry(e, msg) && del.isConnected) showSection(e.section, 'Deleted.');
    else unbusy(del);
  } }, 'Delete');
  const addPhoto = DEMO ? null : h('button', { class: 'quiet small', onclick: () => {
    const input = h('input', { type: 'file', accept: 'image/*', style: 'display:none' }); document.body.append(input);
    input.addEventListener('change', async () => { const f = input.files[0]; input.remove(); if (!f) return;
      if (!addPhoto.isConnected || addPhoto.disabled) return;
      const session = state.session;
      save.disabled = del.disabled = addPhoto.disabled = true;
      try {
        const bytes = await shrink(f);
        if (!addPhoto.isConnected || state.session !== session) return;
        const pid = await savePhoto(bytes);
        if (session !== state.session) return;
        if (!addPhoto.isConnected) { await dropPhoto(pid); return; }
        for (const [k, i] of Object.entries(inputs)) e.fields[k] = i.value.trim();
        e.photos = [...(e.photos || []), pid];
        reading.set(e.id, true);
        addPhoto.textContent = 'Add another photo';
        appendPhoto(pid);
        hint.textContent = readingText;
        await savePhotoDraft(session);
        if (session === state.session) readInto(e, bytes);
      } catch {
        if (session === state.session && addPhoto.isConnected) {
          save.disabled = del.disabled = addPhoto.disabled = false;
          say(msg, 'Couldn’t add this photo. Try again.', 'bad');
        }
      }
    });
    input.click();
  } }, e.photos && e.photos.length ? 'Add another photo' : 'Add a photo');

  const readingText = 'Reading the photo… the lines fill in by themselves.';
  const nextHint = () => DEMO && e.samplePaper ? (e.draft ? 'The last digit of the policy number is wrong. Match it to the sample, then save.' : 'Compare the details with the sample below.')
    : e.readFailed ? 'The photo couldn’t be read. Type the lines from the photo.'
    : !e.draft ? t.name : e.photos?.length ? 'Check each line against the photo, then save.' : 'Type what you know. You can add a photo later.';
  const hint = h('p', { class: 'where', 'aria-live': 'polite' }, isReading ? readingText : nextHint());
  const heading = h('h1', null, e.draft && !e.fields[t.title] ? t.name : entryTitle(e));
  if (isReading) save.disabled = del.disabled = addPhoto.disabled = true;
  current.finish = () => {
    if (!save.isConnected) return;
    for (const [key, input] of Object.entries(inputs)) {
      if (edited.has(key) || input.value || !e.fields[key]) continue;
      input.value = e.fields[key];
      const field = input.closest('.field');
      if (e.unsure.includes(key) && !field.querySelector('.check')) {
        field.classList.add('unsure');
        field.querySelector('.label').append(h('span', {class: 'check'}, 'Check this'));
      }
    }
    if (e.fields[t.title]) heading.textContent = entryTitle(e);
    hint.textContent = nextHint();
    save.disabled = del.disabled = addPhoto.disabled = false;
  };
  screen(bar('Back', leave), heading, hint, photoWarning(),
    h('div', { class: 'check-grid' }, photoBox, h('div', null, fields, msg, h('div', { class: 'actions' }, save, del))));

  if (DEMO && e.samplePaper) photoBox.append(samplePaper());
  if (addPhoto) photoBox.append(addPhoto);
  for (const pid of e.photos || []) appendPhoto(pid);
  function appendPhoto(pid) {
    const fig = h('figure', { class: 'photo' }); photoBox.insertBefore(fig, addPhoto);
    displayPhoto(fig, pid, 'Your photo');
  }
}

/* ---------- a saved paper, shown as a clean page (like a recipe card), not a form ---------- */
function showPaper(id, flash) {
  const e = (state.contents.entries || []).find((x) => x.id === id); if (!e) return showHome();
  if (e.type === 'letter') return readLetter(e);
  if (e.draft) return showEntry(id);
  current = null;
  const t = typeOf(e); const sec = section(e.section);
  const v = (k) => (e.fields[k] ? String(e.fields[k]).trim() : '');
  const sub = [t.title !== 'kind' && v('kind') && t.fields.some((f) => f.key === 'kind') ? v('kind') : t.name, v('role'), v('trade')].filter(Boolean).join(' · ');
  const legal = e.type === 'legal';
  const status = legal ? h('p', { class: 'paper-status' },
    h('span', { class: 'bcount' + (v('done') === 'Yes' ? ' all' : '') },
      v('done') === 'Yes' ? 'Done' : v('done') === 'No' ? 'Not done' : 'Status not set')) : null;
  const phoneF = t.fields.find((f) => f.kind === 'phone' && v(f.key));
  const callBtn = phoneF ? h('a', { class: 'bigcall', href: DEMO ? null : 'tel:' + v(phoneF.key).replace(/[^\d+]/g, '') }, h('small', null, DEMO ? (phoneF.label === 'Phone' ? 'Example number' : phoneF.label + ' · Example') : phoneF.label === 'Phone' ? 'Call' : phoneF.label), h('b', null, v(phoneF.key))) : null;
  const whereKeys = ['where', 'place', 'deed', 'title', 'keys', 'key'];
  const wheres = whereKeys.filter((k) => v(k) && t.fields.some((f) => f.key === k)).map((k) => h('div', { class: 'where-strip' }, h('small', null, t.fields.find((f) => f.key === k).label), h('b', null, v(k))));
  const skip = new Set([t.title, 'kind', 'role', 'trade', phoneF && phoneF.key, ...whereKeys, 'notes', 'text']);
  if (legal) skip.add('done');
  const facts = t.fields.filter((f) => !skip.has(f.key) && v(f.key)).map((f) => {
    if (f.kind === 'secret') {
      const val = h('b', { class: 'secretval' }, '••••••••');
      let shown = false;
      const show = h('button', { class: 'quiet small', onclick: () => { shown = !shown; val.textContent = shown ? v(f.key) : '••••••••'; show.textContent = shown ? 'Hide' : 'Show'; } }, 'Show');
      const copy = DEMO ? null : h('button', { class: 'quiet small', onclick: async () => { try { await navigator.clipboard.writeText(v(f.key)); copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1500); } catch (x) {} } }, 'Copy');
      return h('div', { class: 'fact' }, h('small', null, f.label), h('div', { class: 'secretline' }, val, h('span', { class: 'sbtns' }, show, DEMO ? null : copy)));
    }
    return h('div', { class: 'fact' }, h('small', null, f.label), h('b', null, v(f.key)));
  });
  const longText = v('text') ? h('div', { class: e.type === 'wish' ? 'longtext wish' : 'longtext' }, v('text')) : null;
  const notes = v('notes') ? h('div', { class: 'fact' }, h('small', null, 'Anything else'), h('p', null, v('notes'))) : null;
  const photos = h('div', { class: 'paperphotos' });
  if (DEMO && e.samplePaper) photos.append(samplePaper());
  for (const pid of e.photos || []) {
    const fig = h('figure', { class: 'pphoto' }); photos.append(fig);
    displayPhoto(fig, pid, 'Photo of the paper');
  }
  const card = h('article', { class: 'paper' },
    h('p', { class: 'eyebrow' }, sec.name), h('h1', null, entryTitle(e)), status || (sub && e.type !== 'wish' ? h('p', { class: 'paper-sub' }, sub) : null),
    callBtn, ...wheres, facts.length ? h('div', { class: 'facts' }, facts) : null, longText, notes);
  screen(bar(sec.name, () => showSection(e.section)), backToPlan(),
    h('div', { class: 'paper-grid' }, card, (e.photos || []).length || (DEMO && e.samplePaper) ? photos : null),
    flash ? h('p', { class: 'say good' }, flash) : null,
    // (20 Dec, testers) the page that says "press Save" has the Save button right there
    flash && !DEMO && solo() && state.dirty ? h('div', { class: 'actions' }, h('button', { class: 'go', onclick: (ev) => saveHome(ev.currentTarget) }, 'Save')) : null,
    h('div', { class: 'actions pair' }, h('button', { class: 'quiet', onclick: () => showEntry(e.id) }, 'Edit'), shareButton(e)));
}

/* ---------- share one page (18 Dec 2026): the owner hands one thing to one person, by text message, email or any app ----------
   Nothing goes through unfunded.ai or any server: the words go from this device straight to the phone's own share menu.
   Passwords and account numbers are left out unless the owner switches them on for that one message. */
const SHARE_ICON = '<svg class="shico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>';
function shareButton(e, cls = 'quiet') {
  const b = h('button', { class: cls + ' withico', onclick: () => showShare(e.id) });
  b.innerHTML = SHARE_ICON; b.append('Share');
  return b;
}
const secretsOf = (e) => { const t = typeOf(e); return t ? t.fields.filter((f) => f.kind === 'secret' && F(e, f.key)) : []; };
// The message, in plain words. `include` holds the keys of the secret fields the owner switched on.
// One message, in parts: a name, a line under it, then a small heading and its words for each thing. The preview on
// the Share screen and the words that are sent both come from these parts, so they can never differ.
// Headings are capital letters because a text message has no bold.
function shareParts(e, include = new Set()) {
  if (e.type === 'letter') {
    const f = e.fields, body = String(f.text || '').trim();
    return { letter: true, title: f.to ? 'For ' + f.to : '', sub: '', blocks: body ? body.split(/\n\s*\n/).map((x) => ({ label: '', value: x.trim() })).filter((b) => b.value) : [],
      sig: f.from && !body.endsWith(f.from) ? f.from : '' };
  }
  const t = typeOf(e); if (!t) return { title: entryTitle(e), sub: '', blocks: [] };
  const v = (k) => F(e, k);
  const sub = [t.title !== 'kind' && v('kind') && t.fields.some((f) => f.key === 'kind') ? v('kind') : t.name, v('role'), v('trade')].filter(Boolean).join(' · ');
  const skip = new Set([t.title, 'kind', 'role', 'trade']);
  const blocks = [];
  for (const f of t.fields) {          // same order as the page
    if (skip.has(f.key) || !v(f.key)) continue;
    if (f.kind === 'secret' && !include.has(f.key)) continue;
    if (e.type === 'legal' && f.key === 'done') { blocks.push({ label: 'Status', value: v('done') === 'Yes' ? 'Done' : 'Not done' }); continue; }
    blocks.push({ label: f.label, value: v(f.key), locked: f.kind === 'secret' });
  }
  return { title: entryTitle(e), sub: e.type !== 'wish' ? sub : '', blocks };
}
const shareHead = (label) => label.toUpperCase();
function shareText(e, include = new Set()) {
  const p = shareParts(e, include);
  const top = [p.title, p.sub].filter(Boolean).join('\n');
  return [top, ...p.blocks.map((b) => (b.label ? shareHead(b.label) + '\n' : '') + b.value), p.sig].filter(Boolean).join('\n\n');
}
// The same parts, drawn: this is the preview. Every word in it is a word that is sent, in the same order.
function sharePreview(box, e, include) {
  const p = shareParts(e, include);
  box.className = 'sharecard' + (p.letter ? ' isletter' : '');
  box.replaceChildren(...[
    p.title || p.sub ? h('div', { class: 'sc-top' }, p.title ? h('b', null, p.title) : null, p.sub ? h('span', null, p.sub) : null) : null,
    ...p.blocks.map((b) => h('div', { class: 'sc-row' + (b.locked ? ' locked' : '') }, b.label ? h('small', null, shareHead(b.label)) : null, h('p', null, b.value))),
    p.sig ? h('div', { class: 'sc-sig' }, p.sig) : null].filter(Boolean));
}
let mailing = false;                             // an email link must not set off the "you have unsaved changes" question
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (x) {}
  try {
    const ta = h('textarea', { class: 'offscreen', readonly: true }); ta.value = text; document.body.append(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (x) { return false; }
}
function showShare(id) {
  const e = (state.contents.entries || []).find((x) => x.id === id); if (!e) return showHome();
  if (e.type === 'letter' && isSealed(e) && !opened()) return readLetter(e);
  current = null;
  const letter = e.type === 'letter';
  const back = () => (letter ? readLetter(e) : showPaper(e.id));
  const secrets = letter ? [] : secretsOf(e);
  const include = new Set();
  const title = letter ? 'Letter for ' + (e.fields.to || 'someone') : entryTitle(e);
  const preview = h('div', { class: 'sharecard', 'aria-label': 'What gets sent' });
  const warn = h('p', { class: 'sharewarn' });
  const msg = h('p', { class: 'say', role: 'status' });
  const paint = () => {
    sharePreview(preview, e, include);
    warn.textContent = include.size
      ? 'This message now holds ' + (include.size === 1 ? 'something' : 'things') + ' you keep locked. Send it only to someone you trust.'
      : 'Once it’s sent, it’s outside In Case. Whoever gets the message can read it.';
    warn.classList.toggle('strong', include.size > 0);
  };
  const ticks = secrets.map((f) => {
    const box = h('input', { type: 'checkbox' });
    box.addEventListener('change', () => { if (box.checked) include.add(f.key); else include.delete(f.key); paint(); });
    return h('label', { class: 'save-choice sharetick' }, box, h('span', null, h('b', null, 'Include ' + f.label.charAt(0).toLowerCase() + f.label.slice(1))));
  });
  const canShare = typeof navigator.share === 'function';
  const fallback = h('div', { class: 'actions pair', hidden: canShare });
  const copyB = h('button', { class: 'go', onclick: async () => {
    if (await copyText(shareText(e, include))) { copyB.textContent = 'Copied'; say(msg, 'Copied. Paste it into a message or an email.', 'good'); setTimeout(() => { copyB.textContent = 'Copy'; }, 1500); }
    else say(msg, 'Copying didn’t work here. Select the words above and copy them.', 'bad');
  } }, 'Copy');
  const mailB = h('button', { class: 'quiet', onclick: () => {
    mailing = true; setTimeout(() => { mailing = false; }, 3000);
    // target _top: inside the demo phone on unfunded.ai the link must open the mail app, not load inside the little phone
    const a = h('a', { href: 'mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(shareText(e, include)), target: '_top', hidden: true });
    document.body.append(a); a.click(); a.remove();
  } }, 'Email');
  fallback.append(copyB, mailB);
  const send = async (data, okText) => {
    try { await navigator.share(data); say(msg, okText, 'good'); }
    catch (x) {
      if (x && x.name === 'AbortError') return;       // they closed the share menu: nothing to say
      fallback.hidden = false; say(msg, 'The share menu didn’t open on this device. Copy the words or email them instead.', 'bad');
    }
  };
  const shareB = h('button', { class: 'go withico', onclick: () => send({ title, text: shareText(e, include) }, 'Handed to the app you chose.') });
  shareB.innerHTML = SHARE_ICON; shareB.append('Share');
  // The photo of the paper goes on its own, so no app can drop the words when a picture rides along.
  const pids = letter ? [] : (e.photos || []);
  let photoPart = null;
  if (pids.length) {
    const many = pids.length > 1;
    const thumbs = h('div', { class: 'sharephotos' });
    for (const pid of pids) { const fig = h('figure', { class: 'pphoto' }); thumbs.append(fig); displayPhoto(fig, pid, 'Photo of the paper'); }
    const session = state.session;
    const photoB = h('button', { class: 'quiet withico', onclick: async () => {
      try {
        const files = [];
        for (let i = 0; i < pids.length; i++) files.push(new File([await loadPhoto(pids[i])], title.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() + (many ? ' ' + (i + 1) : '') + '.jpg', { type: 'image/jpeg' }));
        if (session !== state.session) return;
        if (!navigator.canShare || !navigator.canShare({ files })) throw new Error('no-files');
        await send({ files }, 'Handed to the app you chose.');
      } catch (x) { if (!x || x.name !== 'AbortError') say(msg, 'This browser can’t share photos. Open In Case on a phone to share ' + (many ? 'them.' : 'it.'), 'bad'); }
    } });
    photoB.innerHTML = SHARE_ICON; photoB.append(many ? 'Share the photos' : 'Share the photo');
    const filesOK = canShare && typeof navigator.canShare === 'function';
    photoPart = h('section', { class: 'sharepart' }, h('h2', null, many ? 'The photos' : 'The photo'),
      h('p', { class: 'fine' }, filesOK ? (many ? 'They go as their own message, so check what’s on them first.' : 'It goes as its own message, so check what’s on it first.')
        : 'This browser can’t share photos. Open In Case on a phone to share ' + (many ? 'them.' : 'it.')),
      thumbs, filesOK ? h('div', { class: 'actions' }, photoB) : null);
  }
  paint();
  screen(bar('Back', back), backToPlan(),
    h('h1', { class: 'shareh' }, 'Share'),
    h('p', { class: 'lead' }, 'This is what gets sent. Nothing else.'),
    preview,
    ticks.length ? h('div', { class: 'shareticks' }, h('p', { class: 'fine' }, 'Passwords and account numbers are left out unless you tick them.'), ticks) : null,
    warn,
    canShare ? h('div', { class: 'actions' }, shareB) : null, fallback, msg,
    photoPart);
}


/* ---------- letters: envelopes, a page to write on, a page to read ---------- */
const letters = () => (state.contents.entries || []).filter((e) => e.section === 'letters' && e.type === 'letter' && (e.fields.to || e.fields.text));
const isSealed = (e) => e.fields.sealed !== 'No';
const tinyMark = () => { const i = h('i', { class: 'lmk', 'aria-label': 'Sealed' }); i.innerHTML = MARK; return i; };
const opened = () => state.contents.happened === 'died' || !!state.contents.lettersOpened;   // (20 Dec, testers) once opened, letters stay open even if the choice changes
function newLetter() {
  const last = letters().map((e) => e.fields.from).filter(Boolean).pop() || '';
  const e = { id: newId(), section: 'letters', type: 'letter', fields: { to: '', from: last, sealed: 'Yes', text: '' }, unsure: [], photos: [], draft: true, created: new Date().toISOString() };
  (state.contents.entries = state.contents.entries || []).push(e);
  writeLetter(e, true);
}
function showLetters(flash) {
  current = null;
  const L = letters();
  const env = (e) => { const shut = isSealed(e) && !opened();
    const date = new Date(e.updated || e.created).toLocaleDateString([], { dateStyle: 'medium' });
    return h('button', { class: 'lrow', onclick: () => readLetter(e) },
      h('span', { class: 'lname' }, e.fields.to || 'Someone'),
      h('span', { class: 'lmeta' }, shut ? tinyMark() : null,
        (shut ? 'Sealed until “Has died”' : opened() && isSealed(e) ? 'Open' : 'Not sealed') + ' · ' + date)); };
  screen(bar('Home', () => showHome()), backToPlan(), h('h1', null, 'Letters'),
    h('p', { class: 'lead' }, 'One letter for each person. Anyone with In Case unlocked can read even a sealed letter by editing it.'),
    flash ? h('p', { class: 'say good' }, flash) : null,
    L.length ? h('div', { class: 'lrows' }, L.map(env)) : h('p', { class: 'lempty' }, 'No letters yet.'),
    h('div', { class: 'actions' }, h('button', { class: 'go', onclick: newLetter }, L.length ? 'Write another letter' : 'Write a letter')),
    opened() ? null : h('p', { class: 'fine' }, '“Has died” opens the sealed letters.'));
}
function writeLetter(e, fresh) {
  current = null;
  const to = h('input', { type: 'text', class: 'toin', autocomplete: 'off', placeholder: 'Sam', 'aria-label': 'Who the letter is for' }); to.value = e.fields.to || '';
  const from = h('input', { type: 'text', class: 'fromin', autocomplete: 'off', placeholder: 'Your name', 'aria-label': 'Your name' }); from.value = e.fields.from || '';
  const text = h('textarea', { class: 'paperw', placeholder: 'Dear …', 'aria-label': 'The letter' }); text.value = e.fields.text || '';
  const saved = h('p', { class: 'saved' });
  let timer = null;
  const keep = () => {
    clearTimeout(timer);
    if (!to.value.trim() && !text.value.trim()) {
      say(saved, 'Add a name or a message to save the letter.');
      return;
    }
    e.fields.to = to.value.trim(); e.fields.from = from.value.trim(); e.fields.text = text.value;
    e.draft = false; e.updated = new Date().toISOString();
    saved.textContent = 'Saving…'; saved.className = 'saved';
    timer = setTimeout(async () => { const ok = await persistQueued(saved); if (ok) { saved.textContent = (DEMO ? 'Updated for this demo, ' : MODE === 'online' ? 'Saved by itself, ' : 'Kept here, ') + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); saved.className = 'saved good'; } }, 700);
  };
  [to, from, text].forEach((x) => x.addEventListener('input', keep));
  const chip = (val, label) => { const c = h('button', { class: 'chip' + (e.fields.sealed === val || (!e.fields.sealed && val === 'Yes') ? ' on' : ''), type: 'button' }, label);
    c.addEventListener('click', () => { e.fields.sealed = val; chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === c)); keep(); }); return c; };
  const chips = h('div', { class: 'chips' }, chip('Yes', 'Sealed until “Has died”'), chip('No', 'Not sealed'));
  const leave = async () => {
    clearTimeout(timer);
    if (!to.value.trim() && !text.value.trim()) {
      if (!fresh) return say(saved, 'Add a name or a message, or choose Delete to remove this letter.', 'bad');
      if (e.draft) { state.contents.entries = state.contents.entries.filter((x) => x !== e); return showLetters(); }
      if (!confirm('Remove this empty letter? This cannot be undone.')) return;
      if (await removeEntry(e, saved) && saved.isConnected) showLetters();
      return;
    }
    e.fields.to = to.value.trim(); e.fields.from = from.value.trim(); e.fields.text = text.value;
    e.draft = false;
    if (await persistQueued(saved) && saved.isConnected)
      showLetters(DEMO ? 'Updated for this demo.' : MODE === 'online' ? 'Saved.' : solo() ? 'Kept. Press Save to keep it in your In Case file.' : 'Kept. Press Save this home copy on Home to keep it in the file.');
  };
  const del = h('button', { class: 'quiet small', onclick: async () => {
    if (!confirm('Delete the letter for ' + (to.value.trim() || 'this person') + '? This cannot be undone.')) return;
    clearTimeout(timer);
    busy(del, 'Deleting…');
    if (await removeEntry(e, saved) && del.isConnected) showLetters('The letter is deleted.');
    else unbusy(del);
  } }, 'Delete');
  screen(bar('Done', leave),
    h('label', { class: 'to' }, h('span', null, 'To'), to),
    text, saved, chips,
    h('p', { class: 'seal-help' }, 'Anyone with In Case unlocked can read this letter by editing it, even when it’s sealed.'),
    h('label', { class: 'from' }, h('span', null, 'From'), from),
    h('div', { class: 'actions' }, h('button', { class: 'go', onclick: leave }, 'Done'), fresh ? null : del));
  (fresh || !e.fields.to ? to : text).focus();
}
function readLetter(e) {
  current = null;
  const f = e.fields;
  if (isSealed(e) && !opened()) {
    return screen(bar('Letters', () => showLetters()), backToPlan(),
      h('div', { class: 'sealed' }, h('div', { class: 'sealedmk' }, tinyMark()), h('small', null, 'A letter for'), h('b', null, f.to || 'Someone'),
        h('p', null, 'Choose “Has died” to open this letter. Anyone with In Case unlocked can also read it by editing it.')),
      h('div', { class: 'actions' }, h('button', { class: 'quiet', onclick: () => writeLetter(e) }, 'I wrote it · edit it')));
  }
  const parts = String(f.text || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  let head = 'For ' + (f.to || 'you');
  if (parts.length && /^(dear|dearest|hi|hello|to)\b/i.test(parts[0]) && parts[0].length < 60) head = parts.shift();
  let sig = null;
  if (parts.length && parts[parts.length - 1].length < 40 && !/[.!?]$/.test(parts[parts.length - 1])) sig = parts.pop();
  const date = new Date(e.updated || e.created).toLocaleDateString([], { dateStyle: 'long' });
  screen(h('div', { class: 'noprint' }, bar('Letters', () => showLetters())), backToPlan(),
    h('article', { class: 'letter' }, h('div', { class: 'yellowbar' }), h('p', { class: 'from' }, [f.from ? 'From ' + f.from : null, 'written ' + date].filter(Boolean).join(' · ')),
      h('h1', null, head), parts.map((x) => h('p', null, x)), sig || f.from ? h('p', { class: 'sig' }, sig || f.from) : null),
    DEMO ? null : h('div', { class: 'actions noprint' }, h('button', { class: 'go', onclick: () => window.print() }, 'Print this letter')),
    h('div', { class: 'actions pair noprint' }, h('button', { class: 'quiet', onclick: () => writeLetter(e) }, 'Edit'), shareButton(e)));
}
/* ---------- the family side: What happened?, the handbook, the envelope ---------- */
const done = (sid) => (state.contents.entries || []).filter((e) => e.section === sid && !e.draft);
const F = (e, k) => (e.fields && e.fields[k] ? String(e.fields[k]).trim() : '');
const today = () => new Date().toLocaleDateString([], { dateStyle: 'long' });

// (20 Dec, testers) Has died also opens the sealed letters, so a mistaken tap gets one calm question first
function confirmDied(pick) {
  screen(bar('Back', showWhatHappened), h('h1', null, 'Has died'),
    h('p', { class: 'lead' }, 'This opens the sealed letters, and the checklist for the days ahead. Take your time.'),
    h('div', { class: 'actions' }, h('button', { class: 'go', onclick: () => pick('died') }, 'Yes, open them'), h('button', { class: 'quiet', onclick: showWhatHappened }, 'Go back')));
}
function showWhatHappened() {
  current = null;
  const pick = async kind => {
    const contents = state.contents;
    const buttons = document.querySelectorAll('.choice');
    buttons.forEach(b => { b.disabled = true; });
    const previous = contents.happened;
    contents.happened = kind;
    if (kind === 'died') contents.lettersOpened = true;
    const msg = h('p', { class: 'say', role: 'alert' });
    const ok = await persistQueued(msg, null, () => { contents.happened = previous; });
    if ((buttons[0] && !buttons[0].isConnected) || contents !== state.contents) return;
    // Keep the emergency steps available even when the connection fails.
    showPlan(kind, ok ? '' : 'Your choice wasn’t saved. You can still use this checklist.');
  };
  screen(bar('Home', () => showHome()), h('h1', null, 'Something happened?'),
    h('p', { class: 'lead' }, 'Pick one. In Case shows what to do today, this week and this month.'),
    h('button', { class: 'choice y', onclick: () => pick('hospital') }, h('b', null, 'In the hospital'), h('small', null, 'Or can’t take care of things for a while.')),
    h('button', { class: 'choice k', onclick: () => (state.contents.happened !== 'died' && (state.contents.entries || []).some((e) => e.section === 'letters' && !e.draft && isSealed(e))) ? confirmDied(pick) : pick('died') }, h('b', null, 'Has died'), h('small', null, 'Take a breath. You don’t have to do everything today.')));
}

function planFor(kind) {
  const n = (sid) => done(sid).length;
  const people = done('people');
  const item = (id, title, text, sid, extra) => ({ id, title, text, sid, extra });
  const callList = people.length ? h('div', { class: 'calls' }, people.map((e) => h('div', { class: 'call' },
    h('div', null, h('b', null, F(e, 'name') || 'Someone'), h('small', null, F(e, 'role'))),
    F(e, 'phone') ? h('a', { class: 'tel', href: DEMO ? null : 'tel:' + F(e, 'phone').replace(/[^\d+]/g, '') }, F(e, 'phone')) : h('small', null, 'No number saved. Look in the phone’s contacts.')))) : null;
  const note = state.contents.note ? h('div', { class: 'thenote' }, state.contents.note) : null;
  const L = [];
  const add = (when, it) => { if (it) L.push({ when, ...it }); };
  add('today', note ? item('note', 'Read this first', 'Written for you, for this day.', null, note) : null);
  add('today', item('call', 'Call these people', people.length ? (DEMO ? 'Example numbers only.' : 'Tap a number to call.') : 'No names were added. Look in the phone’s contacts.', 'people', callList));
  if (kind === 'hospital') {
    add('today', item('health', 'Doctors, medicines and health wishes', n('health') ? n('health') + ' saved' : 'Nothing added yet.', 'health'));
    if (n('pets')) add('today', item('pets', 'Feed and look after the pets', 'Food, the vet and who takes them.', 'pets'));
    add('week', item('bills', 'Bills that keep coming', n('bills') ? 'What they are and where they’re paid from.' : 'Nothing added yet.', 'bills'));
    add('week', item('home', 'The house', 'Alarm, water, and who fixes what.', 'home'));
    add('month', item('insurance', 'Insurance', n('insurance') ? n('insurance') + (n('insurance') === 1 ? ' policy' : ' policies') + ', with the phone for claims.' : 'Nothing added yet.', 'insurance'));
    add('month', item('money', 'Where the money is', 'Banks, investments and loans.', 'money'));
  } else {
    add('today', item('wishes', 'Read the wishes', n('wishes') ? 'Funeral, music and more.' : 'Nothing added yet.', 'wishes'));
    if (n('pets')) add('today', item('pets', 'Feed and look after the pets', 'Food, the vet and who takes them.', 'pets'));
    add('week', item('papers', 'The important papers', 'Where they are kept, and who the attorney is.', 'papers'));
    add('week', item('insurance', 'Call the insurance companies', n('insurance') ? n('insurance') + (n('insurance') === 1 ? ' policy' : ' policies') + ', with the phone for claims.' : 'Nothing added yet.', 'insurance'));
    if (n('letters')) add('today', item('letters', 'Letters', n('letters') + (n('letters') === 1 ? ' letter' : ' letters') + ' for the family.', 'letters'));
    add('month', item('bills', 'Bills that keep coming', 'Pause or move them when you are ready.', 'bills'));
    add('month', item('money', 'Banks and accounts', 'Where the money is.', 'money'));
    if (n('cars')) add('month', item('cars', 'The cars', 'Titles, loans and spare keys.', 'cars'));
    add('month', item('digital', 'Phones, email and accounts', 'The codes are in In Case, under Digital life. Not in the printed handbook.', 'digital'));
  }
  return L;
}

function showPlan(kind, error = '') {
  current = null; planOrigin = null;
  const ticks = ((state.contents.family = state.contents.family || {})[kind] = state.contents.family[kind] || {});
  const L = planFor(kind);
  const group = (when, label) => {
    const items = L.filter((x) => x.when === when); if (!items.length) return null;
    return h('section', { class: 'blk' }, h('h2', null, label), items.map((x) => {
      const tick = h('button', { class: 'done' + (ticks[x.id] ? ' on' : ''), 'aria-pressed': ticks[x.id] ? 'true' : 'false' }, ticks[x.id] ? 'Done ✓' : 'Done');
      const warning = h('p', { class: 'say', role: 'alert' });
      tick.addEventListener('click', async () => {
        const previous = !!ticks[x.id];
        ticks[x.id] = !previous;
        tick.disabled = true;
        warning.textContent = '';
        const ok = await persistQueued(warning, null, () => { ticks[x.id] = previous; });
        if (!tick.isConnected) return;
        tick.disabled = false;
        if (!ok) {
          if (!warning.textContent) say(warning, 'This step wasn’t saved. Try again.', 'bad');
          return;
        }
        tick.classList.toggle('on', !previous);
        tick.textContent = !previous ? 'Done ✓' : 'Done';
        tick.setAttribute('aria-pressed', String(!previous));
      });
      return h('div', { class: 'step', 'data-task': x.id },
        h('div', { class: 'row' }, h('div', null, h('b', null, x.title), h('small', null, x.text)),
          h('div', { class: 'rowbtns' }, x.sid && x.id !== 'call' ? h('button', { class: 'quiet small', onclick: () => { planOrigin = { kind, task: x.id, error }; showSection(x.sid); } }, 'Open') : null, tick)),
        warning, x.extra || null);
    }));
  };
  screen(bar('Home', () => showHome()),
    h('h1', null, kind === 'died' ? 'One step at a time' : 'While they’re in the hospital'),
    h('p', { class: 'lead' }, 'Tick Done as you go. Everything else is on Home, one tap away.'),
    error ? h('p', {class: 'say bad', role: 'alert'}, error) : null,
    group('today', 'Today'), group('week', 'This week'), group('month', 'This month'),
    h('p', { class: 'fine' }, 'There is no hurry with the rest.'),
    h('div', { class: 'actions' }, h('button', { class: 'quiet', onclick: showWhatHappened }, 'Change what happened')));
}

function showHandbook() {
  current = null;
  const sec = (title, rows) => rows.length ? h('section', { class: 'hb' }, h('h2', null, title), rows) : null;
  const line = (a, b, c) => h('div', { class: 'hbrow' }, h('b', null, a), b ? h('span', null, b) : null, c ? h('span', { class: 'ph' }, c) : null);
  const whereRows = [];
  for (const e of (state.contents.entries || []).filter((x) => !x.draft)) {
    const t = typeOf(e); if (!t) continue;
    const locations = { bank: ['where'], invest: ['where'], debt: ['where'], cash: ['where'], policy: ['where'], car: ['title'], paper: ['where'] };   // (20 Dec) legal papers print once, under The legal papers; the safe deposit box says where the key is
    if (t.id === 'box') { whereRows.push(line('Safe deposit box', [F(e, 'bank'), F(e, 'number') && 'box ' + F(e, 'number'), F(e, 'key') && 'key: ' + F(e, 'key')].filter(Boolean).join(' · '))); continue; }
    for (const k of locations[t.id] || []) if (F(e, k)) whereRows.push(line(entryTitle(e) + (k === 'where' ? '' : ' · ' + t.fields.find((f) => f.key === k).label.toLowerCase()), F(e, k)));
  }
  const savedLegal = done('papers').filter(x => x.type === 'legal');
  const category = e => F(e, 'kind') || 'Unspecified legal paper';
  const kinds = new Set(['Living trust', 'Will', 'Power of attorney', 'Health care wishes', 'Beneficiary forms', ...savedLegal.map(category)]);
  const legal = [...kinds].flatMap(k => {
    const papers = savedLegal.filter(e => category(e) === k);
    if (!papers.length) return [line(k, 'Not added')];
    return papers.map(e => {
      const status = F(e, 'done') === 'Yes' ? 'Done' : F(e, 'done') === 'No' ? 'Not done yet' : 'Status not set';
      return line(k, [status, F(e, 'who') && 'attorney ' + F(e, 'who'), F(e, 'where')].filter(Boolean).join(' · '), F(e, 'phone'));
    });
  });
  const book = h('article', { class: 'book' },
    h('header', { class: 'cover' }, h('div', { class: 'printonly' }, wordmark()), h('h1', null, 'Handbook'), h('p', null, DEMO ? 'Sample handbook for the Morgan family' : 'Printed ' + today() + '. If this date is old, print a fresh one from In Case.'),
      h('p', { class: 'warn noprint' }, DEMO ? 'In your own In Case, Print is at the top of this page.' : 'Check your notes for private details before printing. Password and account number fields stay in In Case.')),
    sec('First', [h('ol', { class: 'first' }, h('li', null, state.contents.cards ? 'Open In Case with the envelope from the safe, or with two of the three cards.' : 'Open In Case with the envelope from the safe.'), h('li', null, 'Press “Something happened?”.'), h('li', null, 'Do today’s steps. The rest can wait.'))]),
    state.contents.note ? sec('Read this first', [h('div', { class: 'thenote' }, state.contents.note)]) : null,
    sec('People to call', done('people').map((e) => line(F(e, 'name'), [F(e, 'role'), F(e, 'why')].filter(Boolean).join(' · '), [F(e, 'phone'), F(e, 'email')].filter(Boolean).join(' · ')))),
    sec('Insurance', done('insurance').map((e) => line(F(e, 'company') || 'Insurance', [F(e, 'kind'), F(e, 'number') && 'policy ' + F(e, 'number'), F(e, 'agent') && 'agent ' + F(e, 'agent')].filter(Boolean).join(' · '), F(e, 'phone') && 'Claims ' + F(e, 'phone')))),
    // (20 Dec, testers) the checklists point to bills and wishes, so the paper has them too; amounts and account numbers stay in In Case
    sec('Bills that keep coming', done('bills').map((e) => line(F(e, 'kind') || 'Bill', [F(e, 'company'), F(e, 'often'), F(e, 'paid') && 'paid from ' + F(e, 'paid')].filter(Boolean).join(' · '), F(e, 'phone')))),
    sec('Wishes', done('wishes').map((e) => line(F(e, 'kind') || 'Wish', F(e, 'text')))),
    // (20 Dec, testers) the hospital needs allergies and medicines first; names and doses only, never a code
    sec('Allergies and things to know', done('health').filter((e) => e.type === 'hnote').map((e) => line(F(e, 'what') || F(e, 'kind'), [F(e, 'what') ? F(e, 'kind') : '', F(e, 'text')].filter(Boolean).join(' · ')))),
    sec('Medicines', done('health').filter((e) => e.type === 'medicine').map((e) => line(F(e, 'name'), [F(e, 'dose'), F(e, 'for') && 'for ' + F(e, 'for')].filter(Boolean).join(' · ')))),
    sec('Doctors', done('health').filter((e) => e.type === 'doctor').map((e) => line(F(e, 'name'), [F(e, 'role'), F(e, 'what')].filter(Boolean).join(' · '), F(e, 'phone')))),
    sec('Pets', done('pets').map((e) => line(F(e, 'name'), [F(e, 'kind'), F(e, 'food'), /^none$/i.test(F(e, 'meds') || '') ? '' : F(e, 'meds'), F(e, 'who') && 'goes to ' + F(e, 'who'), F(e, 'vet') && 'vet ' + F(e, 'vet')].filter(Boolean).join(' · '), F(e, 'phone')))),
    sec('The house', done('home').filter((e) => e.type === 'property').map((e) => line(entryTitle(e), [F(e, 'deed') && 'deed: ' + F(e, 'deed'), F(e, 'where') && 'papers: ' + F(e, 'where')].filter(Boolean).join(' · '))).concat(done('home').filter((e) => e.type === 'house').map((e) => line(F(e, 'kind'), F(e, 'place'), [F(e, 'who'), F(e, 'phone')].filter(Boolean).join(' · '))))),
    sec('Who fixes what', done('home').filter((e) => e.type === 'fixer').map((e) => line(F(e, 'name'), F(e, 'trade'), F(e, 'phone')))),
    sec('Where the papers are', whereRows),
    sec('The legal papers', legal));
  screen(h('div', { class: 'noprint' }, bar('Back', () => showHome()), DEMO ? null : h('div', { class: 'actions' }, h('button', { class: 'go', onclick: () => window.print() }, 'Print'))), book);
}

function askForEnvelope() {
  const input = wordBoxes(() => go.click());
  const msg = h('p', { class: 'say' });
  const go = h('button', { class: 'go', onclick: async () => {
    const words = cleanWords(input.value);
    if (!wordsLookRight(words)) return say(msg, 'Fill in all six boxes, one word in each.', 'bad');
    busy(go, 'Checking…');
    try { await unlockVault(state.vault, words); if (go.isConnected) showEnvelope(words, () => showHome()); }
    catch (e) { unbusy(go); say(msg, 'Those words don’t open this In Case. Check each box.', 'bad'); }
  } }, 'Make the sheet');
  screen(bar('Back', () => showHome()), h('h1', null, 'The envelope sheet'), h('p', { class: 'lead' }, 'In Case never keeps the six words. Type them once more and the sheet is ready to print.'), input, msg, h('div', { class: 'actions' }, go));
  input.focus();
}

function showEnvelope(words, back) {
  const where = MODE === 'online' ? location.origin.replace(/^https?:\/\//, '') : 'unfunded.ai/in-case/open';
  const sheet = h('article', { class: 'book env' },
    h('div', { class: 'printonly' }, wordmark()),
    h('h1', null, 'If something happens, open this.'),
    h('div', { class: 'envbox' }, h('small', null, MODE === 'online' ? 'Open this address' : 'On a phone, open this address'), h('b', { class: 'addr' }, where)),
    MODE === 'home' ? h('div', { class: 'envbox' }, h('small', null, 'The In Case file is kept here (write it down)'), h('b', { class: 'addr fill' }, '\u00a0')) : null,
    h('div', { class: 'envbox' }, h('small', null, 'Type these six words, one in each box'), h('ol', { class: 'words' }, words.map((w) => h('li', null, w)))),
    h('ol', { class: 'first' }, h('li', null, MODE === 'online' ? 'Open the address on a phone or computer.' : 'Find the In Case file. On a computer, double-click it. On a phone, open the address above, press “Open my In Case” and choose the file.'), h('li', null, MODE === 'online' ? 'If asked, choose “Use the six words instead”. Enter the words and tap “Open”.' : 'Type the six words and press “Open”.'), h('li', null, 'Press “Something happened?”.')),
    h('p', { class: 'warn' }, 'Anyone with this sheet can open everything. Seal it in an envelope and keep it in the safe. Printed ' + today() + '.'));
  screen(h('div', { class: 'noprint' }, bar('Back', back), h('div', { class: 'actions' }, h('button', { class: 'go', onclick: () => window.print() }, 'Print'))), sheet);
}

/* ---------- the three cards: any two of them open In Case ---------- */
const listNames = (n) => { const x = n.filter(Boolean); return x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1]; };
function cardsRow() {
  const c = state.contents.cards;
  return c
    ? row('Three cards', 'Made ' + new Date(c.made).toLocaleDateString([], { dateStyle: 'medium' }) + (listNames(c.names || []) ? ' for ' + listNames(c.names) : '') + '. Any two of them open In Case.', 'Change', showCards)
    : row('Three cards', 'Give three people a card each. Any two cards together open In Case. One card alone opens nothing.', 'Make them', showCards);
}
const cardPicture = () => h('div', { class: 'cardpic', 'aria-hidden': 'true' },
  h('div', { class: 'cp' }, h('span', { class: 'cpk' }, 'Card'), h('b', null, '1')), h('i', null, '+'),
  h('div', { class: 'cp' }, h('span', { class: 'cpk' }, 'Card'), h('b', null, '2')), h('i', null, '='),
  h('div', { class: 'cp open' }, h('span', { class: 'cpk' }, 'In Case'), h('b', null, 'Opens')));

function showCards() {
  current = null;
  const had = state.contents.cards;
  const names = [0, 1, 2].map((i) => { const inp = h('input', { type: 'text', autocomplete: 'off', placeholder: ['For example Sam', 'For example your son', 'For example the attorney'][i], 'aria-label': 'Who gets card ' + (i + 1) }); inp.value = (had && had.names && had.names[i]) || ''; return inp; });
  const input = wordBoxes(() => go.click());
  const msg = h('p', { class: 'say' });
  const go = h('button', { class: 'go', onclick: async () => {
    const words = cleanWords(input.value);
    if (words.length !== 6) return say(msg, 'Fill in all six boxes, one word in each.', 'bad');
    if (!wordsLookRight(words)) return say(msg, 'One of those words isn’t on the In Case word list. Check the spelling against the paper.', 'bad');
    busy(go, 'Making the cards…');
    const oldVault = state.vault, oldCards = state.contents.cards;
    try {
      const m = await makeCards(state.vault, words);
      const who = names.map((n) => n.value.trim());
      state.vault = m.vault;
      state.contents.cards = { made: new Date().toISOString(), names: who, signIn: m.key };
      if (MODE === 'online') { state.key = m.wordsKey; state.openedWith = 'words'; }   // the words are known now, so keep saving with them
      const ok = await persistQueuedWith(msg, { cardsKey: m.key });
      if (!ok) { state.vault = oldVault; state.contents.cards = oldCards; unbusy(go); return; }
      state.hasCards = true; showCardSheet(m.cards, who);
    } catch (e) {
      state.vault = oldVault; state.contents.cards = oldCards; unbusy(go);
      say(msg, e.message === 'wrong-words' ? 'Those words don’t open this In Case. Check each box.' : 'Couldn’t make the cards. Try again.', 'bad');
    }
  } }, had ? 'Make new cards' : 'Make the cards');
  let armed = false;
  const stop = had ? h('button', { class: 'quiet', onclick: async () => {
    if (!armed) { armed = true; stop.textContent = 'Tap again to stop all three cards'; return; }
    const oldVault = state.vault, oldCards = state.contents.cards;
    state.vault = dropCards(state.vault); delete state.contents.cards;
    if (await persistQueuedWith(msg, { cardsKey: 'none' })) {
      state.hasCards = false;
      if (state.openedWith === 'cards' && MODE === 'online') { lockNow('hand'); showUnlock('The cards don’t open In Case any more. Open it with the six words.'); }
      else showHome('The cards don’t open In Case any more.');
    }
    else { state.vault = oldVault; state.contents.cards = oldCards; }
  } }, 'Stop the cards working') : null;
  screen(bar('Back', () => showHome()),
    h('h1', null, 'Three cards'),
    h('p', { class: 'lead' }, 'Give a card to three people you trust. On a bad day, any two of them can open In Case together, without the envelope.'),
    cardPicture(),
    h('p', { class: 'cardrule' }, 'One card alone opens nothing.'),
    had ? h('p', { class: 'warnbox' }, 'Making new cards stops the old ones working. Collect the old cards and tear them up.') : null,
    h('h2', { class: 'over' }, 'Who gets each card?'),
    h('div', { class: 'names' }, names.map((n, i) => h('label', { class: 'nm' }, h('span', null, 'Card ' + (i + 1)), n))),
    h('h2', { class: 'over' }, 'Your six words'),
    h('p', { class: 'fine' }, 'In Case never keeps the six words. Type them once more to make the cards.'),
    input, msg,
    h('div', { class: 'actions' }, go, stop));
  names[0].focus();
}

function showCardSheet(cards, names) {
  current = null;
  const where = MODE === 'online' ? location.origin.replace(/^https?:\/\//, '') : 'unfunded.ai/in-case/open';
  const one = (words, i) => h('article', { class: 'ccard' },
    h('div', { class: 'cchead' }, h('div', { class: 'ccbadge' }, 'Card ' + (i + 1) + ' of 3'), names[i] ? h('div', { class: 'ccfor' }, 'For ' + names[i]) : null, h('div', { class: 'ccmark' }, wordmark())),
    h('p', { class: 'ccrule' }, 'Alone, this card opens nothing. Together with one other card, it opens In Case.'),
    h('div', { class: 'ccaddr' }, h('small', null, MODE === 'online' ? 'Go to' : 'On a phone, open'), h('b', null, where)),
    h('ol', { class: 'ccwords' }, words.map((w) => h('li', null, w))),
    h('p', { class: 'ccsteps' }, MODE === 'online' ? 'Go to the address, press “Open with two cards”, and type this card and one other card.' : 'Double-click the In Case file (on a phone, open the address above and choose the file), press “Open with two cards”, and type this card and one other card.'),
    h('p', { class: 'ccfine' }, 'Keep it somewhere safe. Never keep two cards in the same place. Made ' + today() + '.'));
  screen(
    h('div', { class: 'noprint' }, bar('Home', () => showHome('The three cards are made.')),
      h('h1', null, 'Your three cards'),
      h('ol', { class: 'steps' },
        h('li', null, 'Print this page and cut along the dotted lines.'),
        h('li', null, 'Give one card to each person.'),
        MODE === 'online' ? h('li', null, 'Then press “Update the home copy”, so the cards open the home copy too.') : h('li', null, 'Then press “Save this home copy”, so the file has the cards.')),
      h('p', { class: 'warnbox' }, 'In Case shows the cards only now. If this page gets lost, just make new cards.'),
      h('div', { class: 'actions' }, h('button', { class: 'go', onclick: () => window.print() }, 'Print the cards'), h('button', { class: 'quiet', onclick: () => showHome('The three cards are made.') }, 'Done'))),
    h('div', { class: 'ccsheet' }, cards.map(one)));
}

function showOpenCards() {
  const msg = h('p', { class: 'say' });
  const go = h('button', { class: 'go' }, 'Open');
  const mk = (label) => {
    const boxes = wordBoxes(null, 8); boxes.classList.add('w8');
    const tag = h('span', { class: 'cardtag' });
    const check = async () => {
      const w = cleanWords(boxes.value);
      if (w.length < 8) { tag.textContent = ''; tag.className = 'cardtag'; return null; }
      try { const c = await readCard(w); tag.textContent = 'Card ' + c.x + ' of 3 ✓'; tag.className = 'cardtag ok'; return c; }
      catch (e) { tag.textContent = 'Check these words'; tag.className = 'cardtag no'; return null; }
    };
    boxes.addEventListener('input', () => { say(msg, ''); check(); });
    return { boxes, check, el: h('section', { class: 'cardin' }, h('div', { class: 'cardinhead' }, h('h2', null, label), tag), boxes) };
  };
  const A = mk('First card'), B = mk('Second card');
  A.boxes.boxes[7].addEventListener('keydown', (ev) => { if (ev.key === 'Enter') B.boxes.focus(); });
  B.boxes.boxes[7].addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go.click(); });
  go.addEventListener('click', async () => {
    const wa = cleanWords(A.boxes.value), wb = cleanWords(B.boxes.value);
    const problem = async (w, name) => {
      if (w.length !== 8) return 'Fill in all eight boxes of the ' + name + ', one word in each.';
      try { await readCard(w); return ''; }
      catch (e) { return e.message === 'card-word' ? 'A word on the ' + name + ' isn’t on the In Case word list. Check the spelling.' : 'The ' + name + ' doesn’t look right. Check each word and the order.'; }
    };
    const pa = await problem(wa, 'first card'); if (pa) return say(msg, pa, 'bad');
    const pb = await problem(wb, 'second card'); if (pb) return say(msg, pb, 'bad');
    const ca = await readCard(wa), cb = await readCard(wb);
    if (ca.x === cb.x) return say(msg, 'That’s card ' + ca.x + ' twice. Type a different second card.', 'bad');
    busy(go, 'Opening…');
    try {
      const opener = await cardsOpen(ca, cb);
      let vault = state.vault;
      if (MODE === 'online') vault = await online.load(opener.key);
      const opened = await opener.unlock(vault);
      Object.assign(state, { vault, key: opened.key, session: opened.session, contents: opened.contents, version: vault.version, openedWith: 'cards' });
      wake(); showHome();
    } catch (e) {
      unbusy(go);
      say(msg, e.message === 'slow' ? 'Too many tries. Wait fifteen minutes, then try again.' : 'These two cards don’t open this In Case. They may be old cards that were replaced.', 'bad');
    }
  });
  screen(wordmark(), h('h1', null, 'Open with two cards'),
    h('p', { class: 'lead' }, 'Type the eight words from two different cards. Any two of the three cards work.'),
    A.el, B.el, msg,
    h('div', { class: 'actions' }, go, h('button', { class: 'quiet', onclick: () => showUnlock() }, 'Use the six words instead')),
    MODE === 'home' ? h('p', { class: 'where' }, 'In Case file · off the internet') : null);
  A.boxes.focus();
}
function persistQueuedWith(msgEl, extra) { return persistQueued(msgEl, extra); }

/* six word boxes: one word per box, numbered like the paper. Space, comma or Return jumps to the next box; pasting all six fills them all. */
function wordBoxes(onDone, count = 6) {
  const N = count, L = N - 1;
  const boxes = [];
  const wrap = h('ol', { class: 'wordbox' });
  const spread = (from, text) => {
    const parts = String(text).toLowerCase().split(/[^a-z-]+/).filter(Boolean);
    if (!parts.length) { boxes[from].value = ''; return; }
    parts.slice(0, N - from).forEach((w, k) => { boxes[from + k].value = w; });
    const next = Math.min(from + parts.length, L);
    if (/[^a-z-]$/i.test(text) || parts.length > 1) boxes[next].focus();
  };
  for (let i = 0; i < N; i++) {
    const b = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: i < L ? 'next' : 'done', 'aria-label': 'Word ' + (i + 1) });
    b.addEventListener('input', () => { if (/[A-Z]/.test(b.value)) b.value = b.value.toLowerCase(); if (/[^a-z-]/.test(b.value)) spread(i, b.value); });
    b.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); if (i < L) boxes[i + 1].focus(); else if (onDone) onDone(); }
      if (ev.key === 'Backspace' && !b.value && i > 0) { ev.preventDefault(); boxes[i - 1].focus(); }
    });
    boxes.push(b); wrap.append(h('li', null, b));
  }
  Object.defineProperty(wrap, 'value', { get: () => boxes.map((b) => b.value.trim()).join(' '), set: (v) => { boxes.forEach((b) => { b.value = ''; }); if (v) spread(0, v); } });
  wrap.focus = () => boxes[0].focus();
  wrap.boxes = boxes;
  return wrap;
}

function alertSoft(text) {
  let p = document.querySelector('.say');
  if (!p) { p = h('p', {role: 'alert'}); document.querySelector('main')?.prepend(p); }
  say(p, text, 'bad');
  p.scrollIntoView({block: 'center'});
}

// (20 Dec, testers) remember when something was typed on this screen and not kept yet
document.addEventListener('input', (ev) => { if (ev.target.matches?.('textarea, select, input:not([type=file])') && !ev.target.closest?.('.words, .wordboxes')) state.typing = true; }, true);
addEventListener('beforeunload', (e) => { if (MODE === 'home' && state.dirty && !mailing) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('DOMContentLoaded', DEMO ? openSample : () => { PRISTINE = '<!DOCTYPE html>\n' + document.documentElement.outerHTML; start(); });
