import { env } from "cloudflare:workers";

// GitHub tokens carry the `repo` scope, so they are stored encrypted with
// AES-GCM. TOKEN_KEY is a 32-byte base64 Worker secret.

let keyPromise: Promise<CryptoKey> | null = null;

function getKey() {
  keyPromise ??= (() => {
    if (!env.TOKEN_KEY) throw new Error("TOKEN_KEY is not set. See README.");
    const raw = Uint8Array.from(atob(env.TOKEN_KEY), (c) => c.charCodeAt(0));
    if (raw.length !== 32) throw new Error("TOKEN_KEY must be 32 bytes, base64 encoded.");
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  })();
  return keyPromise;
}

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Returns base64(iv || ciphertext). */
export async function encryptToken(token: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await getKey(), new TextEncoder().encode(token));
  const out = new Uint8Array(iv.length + data.byteLength);
  out.set(iv);
  out.set(new Uint8Array(data), iv.length);
  return toB64(out);
}

export async function decryptToken(stored: string) {
  const bytes = fromB64(stored);
  const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, await getKey(), bytes.slice(12));
  return new TextDecoder().decode(data);
}
