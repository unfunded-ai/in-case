// Online shortcut. Only this browser stores the sealed copy of the two keys.
import { b64, unb64 } from './lock.js';

// The try-out on unfunded.ai keeps its passkey record under its own name, so it can never touch a real In Case in the same browser.
const SLOT = DEMO ? 'in-case-try/device/1' : 'in-case/device/1';
const random = () => crypto.getRandomValues(new Uint8Array(32));

export function shortcut(salt, instance) {
  try {
    const saved = JSON.parse(localStorage.getItem(SLOT));
    return salt && (saved?.instance || '') === (instance || '') && saved?.vault === salt && saved.id && saved.salt && saved.box ? saved : null;
  } catch { return null; }
}

export function forgetShortcut(salt) {
  if (JSON.parse(localStorage.getItem(SLOT))?.vault === salt) localStorage.removeItem(SLOT);
}

export async function canSetUp() {
  try {
    if (!window.isSecureContext || !navigator.credentials?.create || !window.localStorage) return false;
    const caps = await PublicKeyCredential.getClientCapabilities?.();
    if (caps?.['extension:prf'] === false) return false;
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch { return false; }
}

async function deviceKey(result) {
  if (result?.byteLength !== 32) throw new Error('unsupported');
  const bytes = new Uint8Array(result);
  try { return await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  finally { bytes.fill(0); }
}

export async function verifyDevice({ id, salt }) {
  const cred = await navigator.credentials.get({ publicKey: {
    challenge: random(), userVerification: 'required',
    allowCredentials: [{ type: 'public-key', id: unb64(id) }],
    extensions: { prf: { eval: { first: unb64(salt) } } }
  } });
  if (!cred || b64(new Uint8Array(cred.rawId)) !== id) throw new Error('cancelled');
  return deviceKey(cred.getClientExtensionResults().prf?.results?.first);
}

export async function enableDevice(vault, wrap, active, instance) {
  const salt = random();
  const cred = await navigator.credentials.create({ publicKey: {
    rp: { name: 'In Case' },
    user: { id: random(), name: 'In Case', displayName: 'In Case' },
    challenge: random(), pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { residentKey: 'required', userVerification: 'required', authenticatorAttachment: 'platform' },
    extensions: { prf: { eval: { first: salt } } }
  } });
  if (!cred || !active()) return false;
  const prf = cred.getClientExtensionResults().prf;
  if (prf?.enabled === false) throw new Error('unsupported');
  const record = { vault, instance, salt: b64(salt), id: b64(new Uint8Array(cred.rawId)) };
  const key = prf?.results?.first ? await deviceKey(prf.results.first) : await verifyDevice(record);
  if (!active()) return false;
  record.box = await wrap(key);
  if (!active()) return false;
  localStorage.setItem(SLOT, JSON.stringify(record));
  if (shortcut(vault, instance)?.id !== record.id) throw new Error('storage');
  return true;
}
