/** Chiffrement sur l'appareil : PBKDF2 (SHA-256) puis AES-GCM. Le code n'est enregistré nulle part. */
export interface Sealed { v: 1; salt: string; iv: string; data: string }
export interface Period { id: string; start: string; end: string; notes: string; updated: number; deleted?: boolean }
export interface Secret { periods: Period[]; pausePrayers: boolean }
export const EMPTY_SECRET: Secret = { periods: [], pausePrayers: false };
const ITERATIONS = 600_000;

const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); };
const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function deriveKey(code: string, salt: string) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(salt), iterations: ITERATIONS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)));

export async function seal(secret: Secret, key: CryptoKey, salt: string): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(secret)));
  return { v: 1, salt, iv: b64(iv), data: b64(new Uint8Array(data)) };
}
/** Échoue si le code est faux ou si les données ont été modifiées. */
export async function unseal(box: Sealed, key: CryptoKey): Promise<Secret> {
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(box.iv) }, key, raw(box.data));
  return { ...EMPTY_SECRET, ...JSON.parse(new TextDecoder().decode(data)) };
}

/** Réunit deux copies : pour chaque période, la modification la plus récente gagne (suppressions comprises). */
export function combine(a: Secret, b: Secret): Secret {
  const map = new Map(a.periods.map((p) => [p.id, p]));
  for (const p of b.periods) if (!map.has(p.id) || p.updated > map.get(p.id)!.updated) map.set(p.id, p);
  return { pausePrayers: a.pausePrayers, periods: [...map.values()] };
}
