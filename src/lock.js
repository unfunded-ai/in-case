// In Case · the lock. Everything is locked and unlocked here, on the device.
// Six words -> Argon2id (stretched) -> two separate keys:
//   kek  = unlocks the data key        (never leaves the device)
//   key  = proves to the online copy that you know the words (it can't unlock anything)
import { argon2id } from 'hash-wasm';
import WORDLIST from './words.js';

const enc = new TextEncoder();
const dec = new TextDecoder();
export const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
export const unb64 = (s) => { const t = atob(s); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');

export const KDF = { alg: 'argon2id', m: 65536, t: 3, p: 1 };

/* Six words from the EFF list of 7,776: about 77 bits, picked by the device's own random source. */
export function makeWords() {
  const out = [];
  while (out.length < 6) {
    const r = crypto.getRandomValues(new Uint16Array(1))[0];
    if (r >= 7776 * 8) continue;               // no bias
    out.push(WORDLIST[r % 7776]);
  }
  return out;
}
export function cleanWords(text) {
  return String(text).toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/[\s]+/).filter(Boolean);
}
export function wordsLookRight(words) { return words.length === 6 && words.every((w) => WORDLIST.includes(w)); }

async function stretch(words, kdf) {
  const master = await argon2id({
    password: words.join(' '), salt: unb64(kdf.salt), parallelism: kdf.p, iterations: kdf.t,
    memorySize: kdf.m, hashLength: 32, outputType: 'binary',
  });
  const base = await crypto.subtle.importKey('raw', master, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const kek = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('in-case/kek') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const keyBits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('in-case/sign-in') }, base, 256);
  master.fill(0);
  return { kek, key: hex(new Uint8Array(keyBits)) };
}

async function seal(aesKey, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, bytes));
  return { iv: b64(iv), ct: b64(ct) };
}
async function open(aesKey, box) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, aesKey, unb64(box.ct)));
}

/* A brand-new In Case: returns the locked vault, the sign-in key and the open session. */
export async function createVault(words, contents) {
  const kdf = { ...KDF, salt: b64(crypto.getRandomValues(new Uint8Array(16))) };
  const { kek, key } = await stretch(words, kdf);
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const dataKey = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const vault = {
    format: 'in-case/1', version: 1, saved: new Date().toISOString(), kdf,
    keys: [{ id: 'words', box: await seal(kek, raw) }],
    data: await seal(dataKey, enc.encode(JSON.stringify(contents))),
  };
  raw.fill(0);
  return { vault, key, session: { dataKey } };
}

/* Just the sign-in key (for the online copy, before the vault is fetched). */
export async function signInKey(words, kdf) { return (await stretch(words, kdf)).key; }

/* Unlock a vault with the six words. Throws if the words are wrong. */
export async function unlockVault(vault, words) {
  const { kek, key } = await stretch(words, vault.kdf);
  const box = vault.keys.find((k) => k.id === 'words');
  let raw;
  try { raw = await open(kek, box.box); } catch (e) { throw new Error('wrong-words'); }
  const dataKey = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  raw.fill(0);
  const contents = JSON.parse(dec.decode(await open(dataKey, vault.data)));
  return { key, session: { dataKey }, contents };
}

// Check the six words before offering to register a device. The existing
// session key stays nonextractable. Never save the words or change the vault.
export async function prepareShortcut(vault, words, currentKey) {
  const { kek, key } = await stretch(words, vault.kdf);
  if (key !== currentKey) throw new Error('wrong-words');
  const wordsBox = vault.keys.find((k) => k.id === 'words').box;
  return async (deviceKey) => {
    const raw = await open(kek, wordsBox);
    const pair = new Uint8Array(64);
    try {
      pair.set(raw);
      for (let i = 0; i < 32; i++) pair[32 + i] = parseInt(key.slice(2*i, 2*i+2), 16);
      return await seal(deviceKey, pair);
    } finally { raw.fill(0); pair.fill(0); }
  };
}

export async function openShortcut(record, deviceKey, load) {
  const pair = await open(deviceKey, record.box);
  try {
    if (pair.length !== 64) throw new Error('invalid');
    const key = hex(pair.subarray(32));
    const vault = await load(key);
    if (vault.restoring || vault.kdf.salt !== record.vault || (vault.instance || '') !== (record.instance || '')) throw new Error('changed');
    const dataKey = await crypto.subtle.importKey('raw', pair.subarray(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const contents = JSON.parse(dec.decode(await open(dataKey, vault.data)));
    return { vault, key, contents, session: { dataKey }, version: vault.version };
  } finally { pair.fill(0); }
}

/* Lock the contents again into the same vault (same keys, new data). */
export async function relock(vault, session, contents) {
  return { ...vault, saved: new Date().toISOString(), data: await seal(session.dataKey, enc.encode(JSON.stringify(contents))) };
}

/* Photos: each one locked separately with the same data key. */
export async function lockBytes(session, bytes) { return seal(session.dataKey, bytes); }
export async function unlockBytes(session, box) { return open(session.dataKey, box); }
export function newId() { return [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20); }

/* ---------- three cards: any two of them open In Case, one alone tells nothing ----------
   A random 96-bit card secret unlocks a second copy of the data key ("cards" box).
   The secret is split 2-of-3 (Shamir, byte by byte in GF(256)). Each card is 8 words:
   card number (2 bits) + its share (96 bits) + a 5-bit check, written in the same 7,776-word list. */
const gmul = (a, b) => { let p = 0; while (b) { if (b & 1) p ^= a; a = (a << 1) ^ (a & 0x80 ? 0x11b : 0); b >>= 1; } return p & 0xff; };
const ginv = (a) => { let r = 1; for (let i = 0; i < 254; i++) r = gmul(r, a); return r; };   // a^254 = 1/a
async function cardCheck(x, share) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([x, ...share]))); return d[0] >> 3; }

async function cardKeys(secret) {
  const base = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const kek = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('in-case/cards-kek') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('in-case/cards-sign-in') }, base, 256);
  return { kek, key: hex(new Uint8Array(bits)) };
}

async function cardWords(x, share) {
  let n = BigInt(x - 1);
  for (const b of share) n = (n << 8n) | BigInt(b);
  n = (n << 5n) | BigInt(await cardCheck(x, share));
  const out = [];
  for (let i = 0; i < 8; i++) { out.unshift(WORDLIST[Number(n % 7776n)]); n /= 7776n; }
  return out;
}

/* Read one card from its 8 words. Throws 'card-word' (a word not on the list), 'card-count' or 'card-typo'. */
export async function readCard(words) {
  if (words.length !== 8) throw new Error('card-count');
  let n = 0n;
  for (const w of words) { const i = WORDLIST.indexOf(w); if (i < 0) throw new Error('card-word'); n = n * 7776n + BigInt(i); }
  if (n >> 103n) throw new Error('card-typo');
  const check = Number(n & 31n); n >>= 5n;
  const share = new Uint8Array(12);
  for (let i = 11; i >= 0; i--) { share[i] = Number(n & 255n); n >>= 8n; }
  const x = Number(n) + 1;
  if (x < 1 || x > 3 || check !== await cardCheck(x, share)) throw new Error('card-typo');
  return { x, share };
}

function joinCards(a, b) {
  if (a.x === b.x) throw new Error('same-card');
  const d = ginv(a.x ^ b.x), la = gmul(b.x, d), lb = gmul(a.x, d);
  return a.share.map((y, i) => gmul(y, la) ^ gmul(b.share[i], lb));
}

/* Make three new cards. Needs the six words, because In Case never keeps the data key in the open.
   Returns the vault with the new cards box (old cards stop working), the 3 cards, and the cards' sign-in key. */
export async function makeCards(vault, words) {
  const { kek, key: wordsKey } = await stretch(words, vault.kdf);
  let raw;
  try { raw = await open(kek, vault.keys.find((k) => k.id === 'words').box); } catch (e) { throw new Error('wrong-words'); }
  const secret = crypto.getRandomValues(new Uint8Array(12));
  const coef = crypto.getRandomValues(new Uint8Array(12));
  const cards = [];
  for (let x = 1; x <= 3; x++) cards.push(await cardWords(x, secret.map((s, i) => s ^ gmul(coef[i], x))));
  const ck = await cardKeys(secret);
  const box = await seal(ck.kek, raw);
  raw.fill(0); secret.fill(0); coef.fill(0);
  return { vault: { ...vault, keys: [...vault.keys.filter((k) => k.id !== 'cards'), { id: 'cards', box, made: new Date().toISOString() }] }, cards, key: ck.key, wordsKey };
}
export function dropCards(vault) { return { ...vault, keys: vault.keys.filter((k) => k.id !== 'cards') }; }

/* Two cards -> the cards' sign-in key (online) and a way to unlock the vault with them. */
export async function cardsOpen(cardA, cardB) {
  const secret = joinCards(cardA, cardB);
  const ck = await cardKeys(secret); secret.fill(0);
  return {
    key: ck.key,
    async unlock(vault) {
      const k = vault.keys.find((x) => x.id === 'cards'); if (!k) throw new Error('no-cards');
      let raw;
      try { raw = await open(ck.kek, k.box); } catch (e) { throw new Error('wrong-cards'); }
      const dataKey = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
      raw.fill(0);
      const contents = JSON.parse(dec.decode(await open(dataKey, vault.data)));
      return { key: ck.key, session: { dataKey }, contents };
    },
  };
}
