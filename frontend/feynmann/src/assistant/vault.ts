// Where a user's API key is kept. There is no server, so there is no hiding it from script that
// runs on this page: what this does is keep it off the disk in the clear. Unlocked, the key is in
// memory only. Remembered, it is stored encrypted under a passphrase (PBKDF2 into AES-GCM), and the
// passphrase is asked for again in each new session.

export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Sealed = { v: 1; salt: string; iv: string; data: string };

const KEY = 'feynmann.assistant.key';
const ROUNDS = 600_000;

const b64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));
const unb64 = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

const keyFrom = async (passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> => {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
};

/** Whether a key is kept on this device (sealed: it still needs its passphrase). */
export const remembered = (store: Store): boolean => store.getItem(KEY) !== null;

/** Keeps the key on this device, readable only with the passphrase. */
export const seal = async (store: Store, apiKey: string, passphrase: string): Promise<void> => {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await keyFrom(passphrase, salt),
    new TextEncoder().encode(apiKey),
  );
  const sealed: Sealed = { v: 1, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) };
  store.setItem(KEY, JSON.stringify(sealed));
};

/** The kept key, or null when the passphrase is wrong or what is kept is damaged. */
export const unseal = async (store: Store, passphrase: string): Promise<string | null> => {
  try {
    const sealed = JSON.parse(store.getItem(KEY) ?? 'null') as Sealed | null;
    if (!sealed || sealed.v !== 1) return null;
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: unb64(sealed.iv) },
      await keyFrom(passphrase, unb64(sealed.salt)),
      unb64(sealed.data),
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
};

export const forget = (store: Store): void => store.removeItem(KEY);
