const PIN_META_KEY = 'uyanik_pin_meta_v1';
const ENCRYPTED_STATE_KEY = 'uyanik_encrypted_state_v1';

export interface PinLockMeta {
  enabled: boolean;
  saltBase64: string;
  verifierHashBase64: string;
  biometricCredentialId?: string;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function deriveAesKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 120000,
      hash: 'SHA-256',
    },
    keyMaterial,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt'],
  );
}

async function hashVerifier(pin: string, salt: Uint8Array): Promise<string> {
  const enc = new TextEncoder();
  const data = new Uint8Array(salt.length + enc.encode(pin).length);
  data.set(salt, 0);
  data.set(enc.encode(pin), salt.length);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return toBase64(new Uint8Array(digest));
}

export function loadPinMeta(): PinLockMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PIN_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PinLockMeta;
    if (!parsed.enabled || !parsed.saltBase64 || !parsed.verifierHashBase64) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function enablePinLock(
  pin: string,
  plainStateJson: string,
): Promise<PinLockMeta> {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const verifierHashBase64 = await hashVerifier(pin, salt);
  const meta: PinLockMeta = {
    enabled: true,
    saltBase64: toBase64(salt),
    verifierHashBase64,
  };
  await saveEncryptedState(pin, meta, plainStateJson);
  window.localStorage.setItem(PIN_META_KEY, JSON.stringify(meta));
  return meta;
}

export async function verifyPin(
  pin: string,
  meta: PinLockMeta,
): Promise<boolean> {
  const salt = fromBase64(meta.saltBase64);
  const candidate = await hashVerifier(pin, salt);
  return candidate === meta.verifierHashBase64;
}

export async function saveEncryptedState(
  pin: string,
  meta: PinLockMeta,
  plainJson: string,
): Promise<void> {
  const salt = fromBase64(meta.saltBase64);
  const key = await deriveAesKey(pin, salt);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plainJson);
  const cipher = await window.crypto.subtle.encrypt(
    {name: 'AES-GCM', iv},
    key,
    encoded,
  );
  const payload = JSON.stringify({
    iv: toBase64(iv),
    cipher: toBase64(new Uint8Array(cipher)),
  });
  window.localStorage.setItem(ENCRYPTED_STATE_KEY, payload);
}

export async function loadEncryptedState(
  pin: string,
  meta: PinLockMeta,
): Promise<string | null> {
  const raw = window.localStorage.getItem(ENCRYPTED_STATE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {iv: string; cipher: string};
    const salt = fromBase64(meta.saltBase64);
    const key = await deriveAesKey(pin, salt);
    const decrypted = await window.crypto.subtle.decrypt(
      {name: 'AES-GCM', iv: fromBase64(parsed.iv) as BufferSource},
      key,
      fromBase64(parsed.cipher) as BufferSource,
    );
    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}

export function disablePinLock(): void {
  window.localStorage.removeItem(PIN_META_KEY);
  window.localStorage.removeItem(ENCRYPTED_STATE_KEY);
}

export function isWebAuthnAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator.credentials !== 'undefined'
  );
}

export async function registerBiometricPasskey(
  meta: PinLockMeta,
): Promise<PinLockMeta | null> {
  if (!isWebAuthnAvailable()) return null;
  try {
    const challenge = window.crypto.getRandomValues(new Uint8Array(32));
    const userId = window.crypto.getRandomValues(new Uint8Array(16));
    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {name: 'Uyanık'},
        user: {
          id: userId,
          name: 'uyanik-local-user',
          displayName: 'Uyanık Kullanıcısı',
        },
        pubKeyCredParams: [{alg: -7, type: 'public-key'}],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
        },
        timeout: 30000,
      },
    })) as PublicKeyCredential | null;
    if (!cred) return null;
    const credId = toBase64(new Uint8Array(cred.rawId));
    const updated: PinLockMeta = {...meta, biometricCredentialId: credId};
    window.localStorage.setItem(PIN_META_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
}

export async function verifyBiometricPasskey(
  meta: PinLockMeta,
): Promise<boolean> {
  if (!isWebAuthnAvailable() || !meta.biometricCredentialId) return false;
  try {
    const challenge = window.crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: fromBase64(meta.biometricCredentialId) as BufferSource,
            type: 'public-key',
          },
        ],
        userVerification: 'required',
        timeout: 30000,
      },
    });
    return Boolean(assertion);
  } catch {
    return false;
  }
}
