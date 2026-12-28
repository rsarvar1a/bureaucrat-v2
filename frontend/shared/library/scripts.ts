// Scripts as something a browser keeps: the script tool's JSON under a name, in folders. A game or
// a scenario takes a copy of the one it is played on, so nothing kept here is ever needed to open
// one; this is where a script is found again for the next. Pure, and of no game: whether its
// characters are a rulepack's is settled when it is used.

import { bundleFile, readImport, type Bundle, type Incoming, type Kept, type Shape } from './library';

/** `from` is the rulepack's own script this was copied from when the pack was added (`fromOf`), if it was. */
export type KeptScript = Kept & { raw: unknown[]; from?: string };

/** One of a rulepack's own scripts, as much of it as is needed here. */
export type Edition = { id: string; name: string; author?: string; characters: readonly string[] };
export const fromOf = (packId: string, editionId: string): string => `${packId}/${editionId}`;
/** A rulepack's script as the script tool would write it. */
export const editionRaw = (edition: Edition): unknown[] => [
  { id: '_meta', name: edition.name, ...(edition.author ? { author: edition.author } : {}) },
  ...edition.characters,
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
/** A script as the script tool writes it: a list of character ids, or of things with an id. */
export const isScript = (raw: unknown): raw is unknown[] =>
  Array.isArray(raw) &&
  raw.length > 0 &&
  raw.every((entry) => typeof entry === 'string' || (isRecord(entry) && typeof entry['id'] === 'string'));

const metaOf = (raw: readonly unknown[]): Record<string, unknown> | undefined =>
  raw.find((entry): entry is Record<string, unknown> => isRecord(entry) && entry['id'] === '_meta');
const words = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);
/** What a script calls itself, and who wrote it. */
export const scriptName = (raw: readonly unknown[]): string | null => words(metaOf(raw)?.['name']);
export const scriptAuthor = (raw: readonly unknown[]): string | null => words(metaOf(raw)?.['author']);
/** How many characters it lists. */
export const scriptSize = (raw: readonly unknown[]): number =>
  raw.filter((entry) => typeof entry === 'string' || (isRecord(entry) && entry['id'] !== '_meta')).length;

export const keptScript = (id: string, raw: unknown[], name?: string | null, now = Date.now()): KeptScript => ({
  id,
  name: (words(name) ?? scriptName(raw) ?? 'Script').slice(0, 120),
  createdAt: now,
  updatedAt: now,
  raw,
});

/** Whether two are the same script, whatever they are called here. */
export const sameScript = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  JSON.stringify(a) === JSON.stringify(b);
/** The kept script that is this one, if it is kept. */
export const keptAs = (files: Record<string, KeptScript>, raw: readonly unknown[]): KeptScript | undefined =>
  Object.values(files).find((file) => sameScript(file.raw, raw));

/** A script as it is stored. */
export const reviveKeptScript = (raw: unknown, now = Date.now()): KeptScript | null => {
  if (!isRecord(raw) || typeof raw['id'] !== 'string' || !isScript(raw['raw'])) return null;
  const date = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : now);
  return {
    ...keptScript(raw['id'], raw['raw'], words(raw['name'])),
    createdAt: date(raw['createdAt']),
    updatedAt: date(raw['updatedAt']),
    ...(typeof raw['from'] === 'string' ? { from: raw['from'] } : {}),
  };
};

/** The script of a pack that a kept one is still a faithful copy of, if it is one. */
export const editionOf = <E extends Edition>(
  script: KeptScript,
  packId: string,
  editions: readonly E[],
): E | undefined =>
  editions.find((edition) => script.from === fromOf(packId, edition.id) && sameScript(script.raw, editionRaw(edition)));
/** The kept copy of one of a pack's scripts, if there still is one. */
export const copyOf = (files: Record<string, KeptScript>, packId: string, edition: Edition): KeptScript | undefined =>
  Object.values(files).find((file) => editionOf(file, packId, [edition]));

const SCRIPTS: Shape = { format: 'scripts.folder', holds: 'scripts' };
/** One script goes out as the script tool's own JSON, so anything that reads a script reads it. */
export const scriptFile = (script: KeptScript): unknown[] => script.raw;
/** A folder of them as one file. */
export const scriptsFile = (bundle: Bundle<KeptScript>): Record<string, unknown> =>
  bundleFile(SCRIPTS, bundle, (script) => ({ name: script.name, raw: script.raw }));

/**
 * Reads a script, a folder of scripts, or a list of either. A script is itself a list, so that is
 * asked first. `called` names one that does not name itself (its file's name).
 */
export const readScripts = (
  raw: unknown,
  makeId: () => string,
  called?: string | null,
  now = Date.now(),
): Incoming<KeptScript> | null => {
  if (isScript(raw)) return { files: [keptScript(makeId(), raw, scriptName(raw) ?? called, now)], folders: [] };
  return readImport(SCRIPTS, raw, (one) => {
    if (isScript(one)) return keptScript(makeId(), one, scriptName(one) ?? called, now);
    if (isRecord(one) && isScript(one['raw']))
      return keptScript(makeId(), one['raw'], words(one['name']) ?? called, now);
    return null;
  });
};
