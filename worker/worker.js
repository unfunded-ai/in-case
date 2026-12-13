// In Case · the online copy. This Worker only ever sees locked data.
// It never sees the six words or any key that can unlock anything.

const MAX_FAILS = 20;            // failed sign-ins per address per 15 minutes
const PIECE = 900 * 1024;        // locked data is stored in pieces under D1's row limit

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS activate_in_case (activation_code TEXT PRIMARY KEY)',
  'CREATE TABLE IF NOT EXISTS owner_install (id INTEGER PRIMARY KEY, digest TEXT)',
  'CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)',
  'CREATE TABLE IF NOT EXISTS pieces (n INTEGER PRIMARY KEY, v TEXT)',
  'CREATE TABLE IF NOT EXISTS fails (ip TEXT, at INTEGER)',
  'CREATE INDEX IF NOT EXISTS fails_ip ON fails (ip, at)',
  'CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, v TEXT)',
];
const PHOTO_ID = /^[a-z0-9]{16,40}$/;

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});
const NO = () => json({ error: 'no' }, 404);

async function sha256hex(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) { // compare without leaking timing
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0;
}

async function getMeta(db, k) { const r = await db.prepare('SELECT v FROM meta WHERE k = ?').bind(k).first(); return r ? r.v : null; }
async function readVault(db) {
  const r = await db.prepare('SELECT v FROM pieces ORDER BY n').all();
  return r.results.map((x) => x.v).join('');
}
// D1 runs each batch in one transaction. Every statement tests the same
// revision and installation until the last statement advances the revision.
function revision(db, version, instance, erase = false) {
  const condition = "EXISTS (SELECT 1 FROM meta WHERE k='version' AND v=?) AND COALESCE((SELECT v FROM meta WHERE k='instance'),'')=?" +
    (erase ? " AND EXISTS (SELECT 1 FROM meta WHERE k='backup' AND v=?)" : "");
  const args = [String(version), instance || ''];
  if (erase) args.push(String(version));
  return (sql, ...values) => db.prepare(sql.replace('$match', condition)).bind(...values, ...args);
}

function pieces(db, text, check) {
  const stmts = [check('DELETE FROM pieces WHERE $match')];
  for (let i = 0, n = 0; i < text.length; i += PIECE, n++) {
    stmts.push(check('INSERT INTO pieces (n, v) SELECT ?, ? WHERE $match', n, text.slice(i, i + PIECE)));
  }
  return stmts;
}

// A new install may have a one-time secret from the install form.
// Only its digest goes into D1. Existing and erased copies use the private table.
function newActivationCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const chars = Array.from(crypto.getRandomValues(new Uint8Array(20)), n => alphabet[n & 31]);
  return chars.join('').match(/.{5}/g).join('-');
}

async function ensureActivation(db, secret) {
  // Require the generator's random format and checksum, never accept an example or a PIN.
  const fresh = "NOT EXISTS (SELECT 1 FROM activate_in_case) AND NOT EXISTS (SELECT 1 FROM meta WHERE k='auth')";
  const setup = [];
  if (typeof secret === 'string' && /^IC1-[a-f0-9]{32}-[a-f0-9]{12}$/.test(secret)) {
    const [, random, mark] = secret.split('-');
    if (same(mark, (await sha256hex('In Case setup ' + random)).slice(0, 12))) {
      setup.push(db.prepare("INSERT INTO owner_install (id, digest) SELECT 1, ? WHERE " + fresh).bind(await sha256hex(secret)));
    }
  }
  // The private dashboard code remains available if the clipboard or setup tab is lost.
  setup.push(db.prepare("INSERT INTO activate_in_case (activation_code) SELECT ? WHERE " + fresh).bind(newActivationCode()),
    db.prepare('SELECT id FROM owner_install WHERE id=1'));
  return (await db.batch(setup)).at(-1).results.length === 1;
}

async function checkActivation(req, db, code) {
  const ip = 'setup:' + (req.headers.get('cf-connecting-ip') || 'local');
  const since = Date.now() - 15 * 60 * 1000;
  const attempts = await db.prepare('SELECT COUNT(*) AS n FROM fails WHERE ip=? AND at>?').bind(ip, since).first();
  if (attempts.n >= MAX_FAILS) return json({ error: 'slow' }, 429);
  const row = await db.prepare('SELECT activation_code FROM activate_in_case LIMIT 1').first();
  if (row && typeof code === 'string' && code.length <= 64) {
    if (same(code, row.activation_code)) return { approved: code };
    const install = await db.prepare('SELECT digest FROM owner_install WHERE id=1').first();
    if (install && same(install.digest, await sha256hex(code))) return { approved: row.activation_code };
  }
  await db.batch([
    db.prepare('INSERT INTO fails (ip, at) VALUES (?, ?)').bind(ip, Date.now()),
    db.prepare('DELETE FROM fails WHERE at < ?').bind(since)
  ]);
  return json({ error: 'owner' }, 403);
}

async function signedIn(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  const since = Date.now() - 15 * 60 * 1000;
  const f = await env.DB.prepare('SELECT COUNT(*) AS n FROM fails WHERE ip = ? AND at > ?').bind(ip, since).first();
  if (f.n >= MAX_FAILS) return 'slow';
  const stored = await getMeta(env.DB, 'auth');
  const cards = await getMeta(env.DB, 'cards');      // the three cards have their own sign-in (any two of them make it)
  const given = req.headers.get('x-incase-key') || '';
  if (given.length === 64) {
    const g = await sha256hex(given);
    if (stored && same(g, stored)) return 'yes';
    if (cards && same(g, cards)) return 'yes';
  }
  await env.DB.batch([
    env.DB.prepare('INSERT INTO fails (ip, at) VALUES (?, ?)').bind(ip, Date.now()),
    env.DB.prepare('DELETE FROM fails WHERE at < ?').bind(since),
  ]);
  return 'no';
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));

    // Public: is there an In Case here yet, and how are the words stretched (not secret).
    if (url.pathname === '/api/hello' && req.method === 'GET') {
      const kdf = await getMeta(env.DB, 'kdf');
      const fromInstall = !kdf && await ensureActivation(env.DB, env.OWNER_CODE);
      return json({ fromInstall, database: !kdf ? env.HOUSEHOLD_DATABASE || 'in-case-data' : undefined, restoring: !!(await getMeta(env.DB, 'restoring')), instance: await getMeta(env.DB, 'instance'), exists: !!kdf, kdf: kdf ? JSON.parse(kdf) : null, cards: !!(await getMeta(env.DB, 'cards')) });
    }

    // Verification does not reserve an installation. Recheck and consume atomically on setup.
    if ((url.pathname === '/api/activate' || url.pathname === '/api/setup') && req.method === 'POST') {
      if (await getMeta(env.DB, 'auth')) return json({ error: 'exists' }, 409);
      const body = await req.json();
      const result = await checkActivation(req, env.DB, body?.activation);
      if (!result.approved) return result;
      if (url.pathname === '/api/activate') return json({ ok: true });
      if (typeof body.key !== 'string' || body.key.length !== 64 || !body.vault || !body.vault.kdf) return json({ error: 'bad' }, 400);
      const instance = crypto.randomUUID();
      const vault = { ...body.vault, instance, version: 1 };
      const meta = (k, v) => env.DB.prepare('INSERT INTO meta (k, v) SELECT ?, ? WHERE EXISTS (SELECT 1 FROM activate_in_case WHERE activation_code = ?)').bind(k, v, result.approved);
      const setup = [meta('auth', await sha256hex(body.key)), meta('kdf', JSON.stringify(vault.kdf)),
        meta('version', '1'), meta('instance', instance)];
      if (JSON.stringify(vault).length > 20 * 1024 * 1024) return json({ error: 'too big' }, 413);
      if (vault.restoring) setup.push(meta('restoring', vault.restoring));
      if (typeof body.cardsKey === 'string' && body.cardsKey.length === 64) setup.push(meta('cards', await sha256hex(body.cardsKey)));
      const check = revision(env.DB, 1, instance);
      const created = await env.DB.batch([...setup, ...pieces(env.DB, JSON.stringify(vault), check),
        check('DELETE FROM owner_install WHERE $match'), check('DELETE FROM activate_in_case WHERE $match')]);
      if (!created.at(-1).meta.changes) return json({ error: 'exists' }, 409);
      return json({ ok: true, version: 1, instance });
    }

    if (url.pathname === '/api/vault') {
      const who = await signedIn(req, env);
      if (who === 'slow') return json({ error: 'slow' }, 429);
      if (who !== 'yes') return NO();

      if (req.method === 'GET') return new Response(await readVault(env.DB), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

      if (req.method === 'PUT') {
        const text = await req.text();
        if (text.length > 20 * 1024 * 1024) return json({ error: 'too big' }, 413);
        const vault = JSON.parse(text);
        const current = Number(vault.base);
        if (!Number.isSafeInteger(current) || current < 1) return json({ error: 'changed' }, 409);
        // Only the matching transfer may finish a partially imported household.
        // Older imports recorded just a flag. Their vault holds the source identifier.
        let pending = await getMeta(env.DB, 'restoring');
        if (pending === '1') pending = JSON.parse(await readVault(env.DB)).restoring || '1';
        if (vault.restoring || (pending || null) !== (vault.finishRestore || null)) return json({ error: 'changed' }, 409);
        delete vault.finishRestore;
        const check = revision(env.DB, current, vault.instance);
        const set = (k, v) => check('INSERT OR REPLACE INTO meta (k, v) SELECT ?, ? WHERE $match', k, v);
        const { newKey, cardsKey, backup } = vault;
        delete vault.newKey; delete vault.cardsKey; delete vault.backup; delete vault.base;
        vault.version = current + 1;
        const batch = pieces(env.DB, JSON.stringify(vault), check);
        if (vault.kdf) batch.push(set('kdf', JSON.stringify(vault.kdf)));
        if (typeof newKey === 'string' && newKey.length === 64) batch.push(set('auth', await sha256hex(newKey)));
        if (typeof cardsKey === 'string' && cardsKey.length === 64) batch.push(set('cards', await sha256hex(cardsKey)));
        if (cardsKey === 'none') batch.push(check("DELETE FROM meta WHERE k='cards' AND $match"));
        if (!vault.restoring) batch.push(check("DELETE FROM meta WHERE k='restoring' AND $match"));
        if (backup === true) batch.push(set('backup', String(vault.version)));
        batch.push(check("UPDATE meta SET v=? WHERE k='version' AND $match", String(vault.version)));
        const result = await env.DB.batch(batch);
        if (!result.at(-1).meta.changes) return json({ error: 'changed' }, 409);
        return json({ ok: true, version: vault.version });
      }

      if (req.method === 'DELETE') { // "Erase the online copy"
        const check = revision(env.DB, req.headers.get('x-incase-version'), req.headers.get('x-incase-instance'), true);
        const result = await env.DB.batch([check('DELETE FROM pieces WHERE $match'),
          check('DELETE FROM photos WHERE $match'), check('DELETE FROM activate_in_case WHERE $match'),
          check('INSERT INTO activate_in_case (activation_code) SELECT ? WHERE $match', newActivationCode()),
          check('DELETE FROM meta WHERE $match')]);
        if (!result.at(-1).meta.changes) return json({ error: 'changed' }, 409);
        return json({ ok: true });
      }
    }

    // Photos: each one locked on the device and stored on its own.
    if (url.pathname.startsWith('/api/photo/')) {
      const id = url.pathname.slice('/api/photo/'.length);
      if (!PHOTO_ID.test(id)) return NO();
      const who = await signedIn(req, env);
      if (who === 'slow') return json({ error: 'slow' }, 429);
      if (who !== 'yes') return NO();
      if (req.method === 'GET') {
        const r = await env.DB.prepare('SELECT v FROM photos WHERE id = ?').bind(id).first();
        return r ? new Response(r.v, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }) : NO();
      }
      if (req.method === 'PUT') {
        const text = await req.text();
        if (text.length > 1900 * 1024) return json({ error: 'too big' }, 413);
        const box = JSON.parse(text); if (!box.iv || !box.ct) return json({ error: 'bad' }, 400);
        await env.DB.prepare('INSERT INTO photos (id, v) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET v = excluded.v').bind(id, text).run();
        return json({ ok: true });
      }
      if (req.method === 'DELETE') { await env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(id).run(); return json({ ok: true }); }
    }
    return NO();
  },
};
