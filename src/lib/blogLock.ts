// shortcut: a 6-digit passcode can be brute-forced offline, use a long passphrase if posts become truly sensitive
async function deriveKey(passcode: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(passcode), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600_000 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

const toBase64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** Returns base64 of salt (16 bytes) + iv (12 bytes) + ciphertext. */
export async function lock(html: string, passcode: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passcode, salt);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(html));
  return toBase64(new Uint8Array([...salt, ...iv, ...new Uint8Array(data)]));
}

/** Throws if the passcode is wrong. */
export async function unlock(payload: string, passcode: string) {
  const bytes = fromBase64(payload);
  const key = await deriveKey(passcode, bytes.slice(0, 16));
  const html = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(16, 28) }, key, bytes.slice(28));
  return new TextDecoder().decode(html);
}
