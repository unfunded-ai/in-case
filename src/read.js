// In Case · reading photos of papers, right on the device. Nothing leaves it.

/* Make a photo a sensible size (longest side 1600 px) and a JPEG. */
export async function shrink(file, max = 1600) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { bmp = await createImageBitmap(file); }
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
  const out = cutOutPaper(c);
  const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.82));
  return new Uint8Array(await blob.arrayBuffer());
}

/* Cut the paper out of the background (the table, the hand), so the photo shows just the paper.
   Paper is lighter than what it lies on. If that isn't clear, the photo is kept as it is. */
function cutOutPaper(c) {
  try {
    const W = 200, H = Math.max(1, Math.round(c.height * W / c.width));
    const t = document.createElement('canvas'); t.width = W; t.height = H;
    const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data; const L = new Uint8Array(W * H); const hist = new Array(256).fill(0);
    for (let i = 0; i < W * H; i++) { const v = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000 | 0; L[i] = v; hist[v]++; }
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0, wB = 0, best = 0, th = 128; const N = W * H;
    for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; const wF = N - wB; if (!wF) break; sB += i * hist[i];
      const mB = sB / wB, mF = (sum - sB) / wF, between = wB * wF * (mB - mF) * (mB - mF); if (between > best) { best = between; th = i; } }
    let lo = 0, hi = 0, nl = 0, nh = 0; for (let i = 0; i < N; i++) { if (L[i] > th) { hi += L[i]; nh++; } else { lo += L[i]; nl++; } }
    if (!nl || !nh || hi / nh - lo / nl < 45) return c;
    const rowF = new Float32Array(H), colF = new Float32Array(W);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (L[y * W + x] > th) { rowF[y]++; colF[x]++; }
    const span = (arr, n, len) => { let a = -1, b = -1; for (let i = 0; i < len; i++) if (arr[i] / n > 0.25) { if (a < 0) a = i; b = i; } return [a, b]; };
    const [y0, y1] = span(rowF, W, H), [x0, x1] = span(colF, H, W);
    if (y0 < 0 || x0 < 0) return c;
    const area = ((x1 - x0 + 1) * (y1 - y0 + 1)) / N; if (area < 0.12 || area > 0.9) return c;
    // A shadow across a sheet can look like the table. Require a real edge
    // before throwing away anything beyond the estimated paper boundary.
    const edge = (x, y, dx, dy, length) => {
      let hits = 0;
      for (let i = 0; i < length; i++, x += Math.abs(dy), y += Math.abs(dx)) {
        const p = y * W + x, step = dy * W + dx;
        if (L[p + 2 * step] - L[p - 2 * step] >= 30) hits++;
      }
      return hits >= length * 0.25;
    };
    if ((x0 > 3 && !edge(x0, y0, 1, 0, y1 - y0 + 1)) ||
        (x1 < W - 4 && !edge(x1, y0, -1, 0, y1 - y0 + 1)) ||
        (y0 > 3 && !edge(x0, y0, 0, 1, x1 - x0 + 1)) ||
        (y1 < H - 4 && !edge(x0, y1, 0, -1, x1 - x0 + 1))) return c;
    const k = c.width / W, m = 0.015 * Math.max(W, H);
    const sx = Math.max(0, (x0 - m) * k) | 0, sy = Math.max(0, (y0 - m) * k) | 0;
    const ex = Math.min(c.width, (x1 + 1 + m) * k) | 0, ey = Math.min(c.height, (y1 + 1 + m) * k) | 0;
    const o = document.createElement('canvas'); o.width = ex - sx; o.height = ey - sy;
    o.getContext('2d').drawImage(c, sx, sy, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  } catch (e) { return c; }
}

/* The reading engine is made only when first needed. Online it comes from this same address;
   in the home copy it is already inside the file. */
let enginePromise = null;
async function engine() {
  if (!enginePromise) enginePromise = (async () => {
    let code;
    const inline = document.getElementById('ocr-worker');
    if (inline && inline.textContent.length > 1000) code = inline.textContent;
    else code = await (await fetch('ocr.js', { cache: 'force-cache' })).text();
    const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
    return window.Tesseract.createWorker('eng', 1, { workerPath: url, workerBlobURL: false, corePath: 'inline.js', langPath: 'https://inline.invalid', cacheMethod: 'none', gzip: true, logger: () => {} });
  })().catch((e) => { enginePromise = null; throw e; });
  return enginePromise;
}

// Estimate the paper colour in small patches, ignoring the darker ink. Only
// adjust a separate reading copy when one part is much darker than another.
function evenLight(data, width, height) {
  const cols = Math.ceil(width / 48), rows = Math.ceil(height / 48);
  const dx = width / cols, dy = height / rows;
  const paper = new Uint8Array(cols * rows);
  const hist = new Uint32Array(256);
  const grey = i => (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    hist.fill(0);
    let count = 0;
    const right = Math.round((x + 1) * dx), bottom = Math.round((y + 1) * dy);
    for (let j = Math.round(y * dy); j < bottom; j += 2) {
      for (let k = Math.round(x * dx); k < right; k += 2) {
        hist[grey(4 * (j * width + k))]++;
        count++;
      }
    }
    let v = 255, n = count * 0.18;
    while (v && (n -= hist[v]) > 0) v--;
    paper[y * cols + x] = v;
  }
  const levels = paper.slice().sort();
  if (levels[Math.floor(levels.length * 0.9)] - levels[Math.floor(levels.length * 0.1)] < 45) return false;
  for (let y = 0; y < height; y++) {
    const py = Math.max(0, y / dy - 0.5), row = Math.floor(py);
    const a = row * cols, b = Math.min(rows - 1, row + 1) * cols, fy = py - row;
    for (let x = 0; x < width; x++) {
      const px = Math.max(0, x / dx - 0.5), left = Math.floor(px);
      const right = Math.min(cols - 1, left + 1), fx = px - left;
      const top = paper[a + left] * (1 - fx) + paper[a + right] * fx;
      const bottom = paper[b + left] * (1 - fx) + paper[b + right] * fx;
      const i = (y * width + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = grey(i) * 252 / Math.max(32, top * (1 - fy) + bottom * fy);
    }
  }
  return true;
}

async function forReading(photo) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(photo);
    const c = document.createElement('canvas');
    c.width = bitmap.width; c.height = bitmap.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bitmap, 0, 0);
    const pixels = g.getImageData(0, 0, c.width, c.height);
    if (!evenLight(pixels.data, c.width, c.height)) return photo;
    g.putImageData(pixels, 0, 0);
    return await new Promise(resolve => c.toBlob(blob => resolve(blob || photo), 'image/png'));
  } catch { return photo; }
  finally { bitmap?.close(); }
}

/* Read a photo: returns the text and each word with how sure the engine was. */
export async function readPhoto(jpegBytes) {
  const w = await engine();
  const img = await forReading(new Blob([jpegBytes], { type: 'image/jpeg' }));
  // Two looks at the paper: line by line (best for small print), then the whole page
  // (finds big headings like the company name). Both are put together.
  let text = ''; const words = []; const passes = [];
  for (const psm of ['6', '3']) {
    await w.setParameters({ tessedit_pageseg_mode: psm });
    const { data } = await w.recognize(img, {}, { text: true, blocks: true });
    passes.push(data.text || '');
    text += (data.text || '') + '\n';
    (data.blocks || []).forEach((b) => (b.paragraphs || []).forEach((p) => (p.lines || []).forEach((l) => (l.words || []).forEach((wd) => words.push({ text: wd.text, conf: wd.confidence })))));
  }
  return { text, words, passes };
}

/* ---------- turning text into filled-in lines ---------- */
const PHONE = /(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/;
const DATE = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4})\b/i;
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/;
const MONEY = /\$\s?\d[\d,]*(?:\.\d{2})?/;
const COMPANY = /\b(insurance|assurance|mutual|bank|credit union|financial|life|health plan|health|company|co\.|inc\.?|llc|hospital|clinic|animal|motors|federal|trust)\b/i;

// Prefer a precise label even when the first reading found a generic one first.
function afterLabel(lines, labels, parse = (s) => s) {
  for (const label of labels) {
    const re = new RegExp('\\b(?:' + label + ')\\b\\s*(?:(?:no\\b\\.?|number\\b|#)\\s*)?[:#.]?\\s*(.*)$', 'i');
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(re);
      if (!m) continue;
      let value = m[1].trim();
      if (!value) {
        value = lines[i + 1] || '';
        if (/^[^:]{1,25}:|^(?:policy|claims?|group|phone|member|account|routing|agent|fax|address)\b/i.test(value)) continue;
      }
      const result = parse(value);
      if (result && result.length >= 2) return result;
    }
  }
  return '';
}

function phoneNumber(lines, label) {
  const claims = label === 'Phone for claims';
  const choices = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prev = lines[i - 1] || '';
    for (const match of line.matchAll(new RegExp(PHONE.source, 'g'))) {
      const number = match[0].trim();
      const prefix = line.slice(0, match.index).trim();
      const context = prefix || (/(?:claim[s]?|phone|tel|fax|account|number|routing|policy|loan|acct|mobile|call)\s*[:#.]?$/i.test(prev) ? prev : '');
      const tags = context.match(/\b(?:fax|phone|tel|claims?|mobile|call|account|policy|routing|acct|loan|group|member|id|vin|serial|reference|zip|order)\b/gi);
      const tag = tags?.at(-1)?.toLowerCase();
      if (tag && !/^(phone|tel|claims?|call|mobile)$/.test(tag)) continue;
      if (/\bfax\b/i.test(context) && !/\b(phone|tel|claims?)\b/i.test(context)) continue;
      const isClaim = /\bclaims?\b/i.test(context);
      if (claims && !isClaim && /\b(agent|broker|sales|billing)\b/i.test(context)) continue;
      if (!tag && !/[() .-]/.test(number)) continue;
      const score = claims && isClaim ? 3 : tag ? 2 : 1;
      choices.push({ number, score });
    }
  }
  choices.sort((a, b) => b.score - a.score);
  const first = choices[0];
  if (!first) return {};
  const numbers = new Set(choices.filter(x => x.score === first.score).map(x => x.number.replace(/\D/g, '').slice(-10)));
  return { value: first.number, check: numbers.size > 1 || first.score === 1 || (claims && first.score < 3) };
}

function named(lines, labels) {
  return afterLabel(lines, labels, (s) => {
    if (/^(?:ID|number|phone|address|no\.?|period|type|since)\b/i.test(s) || /\brecord\b/i.test(s)) return '';   // a heading like "Patient record" is not a name
    return s.replace(/^name\b\s*[:.]?\s*/i, '').replace(PHONE, '').split(/\s+(?:phone|policy|claims|group|fax|tel)\b/i)[0].trim();
  });
}
// Of all the lines that look like a company name, take the cleanest: most letters, least junk.
function bestName(lines, re) {
  // (20 Dec, testers) a line made only of generic words ("Insurance Company") is a subtitle, never the name
  const generic = /^(?:the|insurance|assurance|mutual|bank|financial|life|company|co\.?|inc\.?|llc|group|services|corporation|corp\.?|of|and|auto|home|health|id|card|policy|member|declarations|&|\s)+$/i;
  const c = lines.filter((l) => re.test(l) && l.length < 60 && !generic.test(l.trim()));
  const score = (l) => (l.match(/[A-Za-z]/g) || []).length - 6 * (l.match(/[^A-Za-z0-9 &.,'-]/g) || []).length - (/:/.test(l) ? 40 : 0) - (/^[a-z]/.test(l) ? 8 : 0);
  return c.sort((a, b) => score(b) - score(a))[0] || '';
}
const FINDERS = {
  company: (lines) => bestName(lines, COMPANY),
  bank: (lines) => bestName(lines, /\b(bank|credit union|savings)\b/i),
  policy: (lines) => afterLabel(lines, ['policy (?:number|no|id)', 'policy', 'pol', 'member (?:id|number|no)', 'subscriber (?:id|number|no)', 'id number'], (s) => {   // health cards say Member ID
    if (/^(?:period|term|dates?|effective|expires|premium|renewal|holder|type)\b/i.test(s) || /^\d{4}-\d{2}-\d{2}|^\d{1,2}\//.test(s)) return '';
    const match = s.match(/^(?:[A-Z]{1,4} +)?[A-Z0-9-]{2,}(?: +[0-9][A-Z0-9-]*)*\b/i);
    const value = match?.[0] || '';
    return value.length >= 4 && /\d/.test(value) && !/^(?:19|20)\d{2}$/.test(value) ? value : '';
  }),
  account: (lines) => afterLabel(lines, ['(?:account|acct|loan) (?:number|no)', 'account', 'acct', 'loan'], s =>
    (s.match(/^[\dX*][\dX* -]{2,}\d\b/i) || [''])[0].trim()),
  routing: (lines) => afterLabel(lines, ['routing', 'aba'], s =>
    (s.match(/^\d(?:[ -]?\d){8}\b/) || [''])[0].replace(/\D/g, '')),
  agent: (lines) => named(lines, ['agent name', 'attorney name', 'agent', 'attorney']),
  insured: (lines) => named(lines, ['named insured', 'insured name', 'member name', 'insured', 'member']),
  beneficiary: (lines) => named(lines, ['beneficiary']),
  patient: (lines) => named(lines, ['patient name', 'pet name', 'patient', 'pet']).replace(/\(.*\)/, '').trim(),
  plate: (lines) => afterLabel(lines, ['license plate', 'plate'], s => { const v = (s.match(/^[A-Z0-9-]{4,9}\b/i) || [''])[0]; return /\d/.test(v) ? v : ''; }),   // a plate has a digit: never a label word like Vehicle
  vin: (lines, text) => afterLabel(lines, ['vin', 'vehicle identification'], s =>
    (s.match(/^[A-HJ-NPR-Z0-9](?:[ -]?[A-HJ-NPR-Z0-9]){16}\b/i) || [''])[0].replace(/[ -]/g, '').toUpperCase()) || (text.match(/\b[A-HJ-NPR-Z0-9]{17}\b/) || [''])[0],
  car: (lines) => { const l = lines.find((x) => /\b(19|20)\d{2}\b.*\b(make|model|honda|toyota|ford|bmw|audi|tesla|chevrolet|nissan|subaru|volvo|mercedes|kia|hyundai|mazda|lexus|jeep)\b/i.test(x)); return l ? l.replace(/^\s*vehicle\s*[:.-]\s*/i, '').replace(/\b(year|make|model)\b/gi, ' ').replace(/\s+/g, ' ').trim() : ''; },
  email: (lines, text) => (text.match(EMAIL) || [''])[0],
  amount: (lines, text) => (text.match(MONEY) || [''])[0],
  date: (lines, text) => {
    return afterLabel(lines, ['renews', 'renewal', 'expires', 'expiration', 'policy period', 'due', 'period'], s => {
      const dates = s.match(new RegExp(DATE.source, 'gi')) || [];
      return dates.at(-1) || '';
    });
  },
};

/* Fill a paper's lines from the text. Returns { fields, unsure } where unsure lists what to check. */
export function fillFromText(type, read) {
  const text = read.text.replace(/\r/g, '');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const fields = {}; const unsure = [];
  const normalize = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const weak = new Set((read.words || []).filter(w => w.conf < 75).map(w => normalize(w.text)).filter(Boolean));
  const passes = (read.passes || []).map(text => fillFromText(type, { text }).fields);
  for (const f of type.fields) {
    let v = '';
    let ambiguous = false;
    if (f.kind === 'phone') {
      const phone = phoneNumber(lines, f.label);
      v = phone.value;
      ambiguous = phone.check;
    }
    else if (f.find && FINDERS[f.find]) v = FINDERS[f.find](lines, text);
    if (f.kind === 'choice' && f.options) { const hit = f.options.find((o) => new RegExp('\\b' + o.replace(/[()]/g, '') + '\\b', 'i').test(text)); if (hit) v = hit; }
    if (!v) continue;
    v = v.replace(/\s+/g, ' ').trim().slice(0, 120);
    fields[f.key] = v;
    const shaky = v.split(' ').some(part => weak.has(normalize(part))) || weak.has(normalize(v));
    const conflict = passes.some(p => p[f.key] && normalize(p[f.key]) !== normalize(v));
    const noYear = f.kind === 'date' && !/\d{4}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2}\b/.test(v);
    if (ambiguous || conflict || shaky || noYear || f.kind === 'secret') unsure.push(f.key);
  }
  return { fields, unsure };
}
