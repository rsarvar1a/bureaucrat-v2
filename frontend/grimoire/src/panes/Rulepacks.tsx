import { useEffect, useState } from 'react';
import { setPack } from '../game/reduce';
import { packTitle, readPack, type PackInfo } from '../pack/revive';
import type { Rulepack } from '../pack/types';
import { apply } from '../store/games';
import { bundledPacks, usePacks, type Bundled } from '../store/packs';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const packDetail = (info: PackInfo): string =>
  [info.author, plural(info.characters, 'character'), plural(info.scripts.length, 'script')]
    .filter(Boolean)
    .join(' · ');

/** The packs the site offers that this browser does not yet hold. */
export const useBundled = (): Bundled[] => {
  const [offered, setOffered] = useState<Bundled[]>([]);
  useEffect(() => {
    let live = true;
    void bundledPacks().then((packs) => live && setOffered(packs));
    return () => {
      live = false;
    };
  }, []);
  return offered;
};

/**
 * Makes the game on the table a game of a kept rulepack, which clears the table (Undo brings it
 * back); another printing of the pack it is already of only changes what it is drawn with.
 */
export const playWith = async (key: string) => {
  const info = usePacks.getState().installed.find((other) => other.key === key);
  if (!info) return;
  await usePacks.getState().use(key);
  const pack = usePacks.getState().loaded[info.id];
  // The same pack in another printing is the same game: `setPack` leaves it be.
  if (pack) apply((g) => setPack(g, pack));
};

/** Keeps a pack and says what came of it: the note to show, good or bad. */
export const keepPack = async (pack: Rulepack): Promise<{ error: boolean; text: string }> => {
  const kept = await usePacks.getState().install(pack);
  return kept
    ? { error: false, text: `Added ${packTitle(pack)}.` }
    : {
        error: true,
        text: `${packTitle(pack)} is here until this page is closed: this browser would not keep it.`,
      };
};

/** Reads a rulepack from the text of a file and keeps it. Answers the pack, or why not. */
export const importPack = async (
  text: string,
): Promise<{ pack: Rulepack | null; note: { error: boolean; text: string } }> => {
  const read = readPack(text);
  if (!read.ok) return { pack: null, note: { error: true, text: read.reason } };
  return { pack: read.pack, note: await keepPack(read.pack) };
};
