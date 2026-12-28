// The rulepacks this browser keeps, whole, in IndexedDB (one with its pictures is megabytes), and
// the ones the site carries, which are fetched only when someone asks for one. None is compiled in.

import { database } from '@shared/library/idb';
import { revivePack, type PackInfo, type Rulepack } from './pack/types';

const run = database('feynmann', 'packs');
/** Where the one pack was kept before several were. */
const OLD = 'current';

/**
 * What storage says of a pack: the pack, null where it holds none it can read, and `'shut'` where it
 * could not be asked at all (which says nothing of whether the pack is there).
 */
export const askPack = async (key: string): Promise<Rulepack | null | 'shut'> => {
  let raw: unknown;
  try {
    raw = await run('readonly', (store) => store.get(key) as IDBRequest<unknown>);
  } catch {
    return 'shut';
  }
  const revived = raw === undefined ? null : revivePack(raw);
  return revived?.ok ? revived.pack : null;
};

const read = async (key: string): Promise<Rulepack | null> => {
  const pack = await askPack(key);
  return pack === 'shut' ? null : pack;
};

/** A pack as it was imported, by its id. */
export const storedPack = (id: string): Promise<Rulepack | null> => read(id);
/** False if this browser would not keep it: it is then here until the page is closed. */
export const keepPack = (pack: Rulepack): Promise<boolean> =>
  run('readwrite', (store) => store.put(pack, pack.id)).then(
    () => true,
    () => false,
  );
export const dropPack = (id: string): Promise<void> =>
  run('readwrite', (store) => store.delete(id)).then(
    () => undefined,
    () => undefined,
  );
/** The pack an older build kept as the only one, moved to be kept under its id. */
export const olderPack = async (): Promise<Rulepack | null> => {
  const pack = await read(OLD);
  if (!pack) return null;
  if (await keepPack(pack)) await dropPack(OLD);
  return pack;
};

/** A pack that comes with the site. */
export type Bundled = PackInfo & { file: string };
const BASE = import.meta.env.BASE_URL;
let bundled: Promise<Bundled[]> | null = null;
/** The packs the site offers, from the list its build leaves beside them. None if there is no such list. */
export const bundledPacks = (): Promise<Bundled[]> =>
  (bundled ??= fetch(BASE + 'packs/index.json')
    .then((response) => (response.ok ? (response.json() as Promise<unknown>) : []))
    .then((raw) =>
      Array.isArray(raw)
        ? raw.filter(
            (item): item is Bundled =>
              !!item && typeof item === 'object' && typeof item.id === 'string' && typeof item.file === 'string',
          )
        : [],
    )
    .catch(() => []));

export const fetchBundled = async (pack: Bundled): Promise<Rulepack | null> => {
  try {
    const response = await fetch(BASE + 'packs/' + pack.file);
    if (!response.ok) return null;
    const revived = revivePack(await response.json());
    return revived.ok ? revived.pack : null;
  } catch {
    return null;
  }
};
