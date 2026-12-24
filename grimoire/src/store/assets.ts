/**
 * Pictures kept in this browser: a game's background, which is far too large for `localStorage`
 * and so lives in IndexedDB, named by the hash of its bytes. A game holds only the name. The same
 * picture used by two games, or by a game and its copy, is kept once; one no game uses is dropped
 * when the app starts (`pruneAssets`). An exported file carries the pictures its games use, as
 * data URLs under `assets`, and an import puts them back.
 */
const DB = 'grimoire.assets';
const STORE = 'assets';
/** The longest side a background is kept at; anything larger is drawn down to it. */
const MAX_SIDE = 2560;
/** The most one picture may be, as it is kept. */
export const MAX_ASSET_BYTES = 8 * 1024 * 1024;

let opened: Promise<IDBDatabase> | null = null;
const open = (): Promise<IDBDatabase> =>
  (opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('no database'));
  }));

const run = async <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = work(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('database error'));
  });
};

const hashOf = async (blob: Blob): Promise<string> => {
  // No digest off a secure page (a grimoire opened over a LAN address): any unique name will do.
  if (!globalThis.crypto?.subtle) return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(digest)]
    .slice(0, 16)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
};

/**
 * A picture as it is kept: drawn down to `MAX_SIDE` and written as WebP, which takes a photograph
 * of several megabytes to a few hundred kilobytes. One the browser cannot draw is kept as it came.
 */
export const prepareImage = async (blob: Blob): Promise<Blob> => {
  try {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const drawn = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    return drawn && drawn.size < blob.size ? drawn : blob;
  } catch {
    return blob;
  }
};

/** Keeps a picture and answers its name. */
export const putAsset = async (blob: Blob, id?: string): Promise<string> => {
  const name = id ?? (await hashOf(blob));
  await run('readwrite', (store) => store.put(blob, name));
  urls.delete(name);
  return name;
};

export const getAsset = async (id: string): Promise<Blob | null> =>
  ((await run('readonly', (store) => store.get(id) as IDBRequest<Blob | undefined>)) ?? null) as Blob | null;

const urls = new Map<string, Promise<string | null>>();
/** An address the page can draw a kept picture from; the same one each time it is asked. */
export const assetUrl = (id: string): Promise<string | null> => {
  let url = urls.get(id);
  if (!url) {
    url = getAsset(id).then(
      (blob) => (blob ? URL.createObjectURL(blob) : null),
      () => null,
    );
    urls.set(id, url);
  }
  return url;
};

const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('unreadable'));
    reader.readAsDataURL(blob);
  });

/** The named pictures as data URLs, for a file. One that is gone is left out. */
export const exportAssets = async (ids: readonly string[]): Promise<Record<string, string>> => {
  const out: Record<string, string> = {};
  for (const id of ids) {
    const blob = await getAsset(id).catch(() => null);
    if (blob) out[id] = await toDataUrl(blob);
  }
  return out;
};

/** Keeps the pictures a file carries under `assets`, at its top or in any folder within it. */
export const importAssets = async (raw: unknown, depth = 0): Promise<void> => {
  if (!raw || typeof raw !== 'object' || depth > 32) return;
  if (Array.isArray(raw)) {
    for (const part of raw) await importAssets(part, depth + 1);
    return;
  }
  const record = raw as { assets?: unknown; folders?: unknown };
  if (record.assets && typeof record.assets === 'object') {
    for (const [id, data] of Object.entries(record.assets)) {
      if (typeof data !== 'string' || !data.startsWith('data:image/')) continue;
      try {
        const blob = await (await fetch(data)).blob();
        if (blob.size <= MAX_ASSET_BYTES) await putAsset(blob, id);
      } catch {
        /* a picture that will not read is a game without its background, no more */
      }
    }
  }
  if (Array.isArray(record.folders)) await importAssets(record.folders, depth + 1);
};

/** Drops every kept picture that is not one of `used`. */
export const pruneAssets = async (used: readonly string[]): Promise<void> => {
  const keep = new Set(used);
  const all = await run('readonly', (store) => store.getAllKeys());
  for (const key of all) if (!keep.has(String(key))) await run('readwrite', (store) => store.delete(key));
};
