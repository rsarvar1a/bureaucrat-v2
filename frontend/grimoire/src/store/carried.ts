import { revivePack } from '../pack/revive';
import type { Rulepack } from '../pack/types';
import { keyInUse, usePacks } from './packs';

/**
 * A rulepack carried along with a game: in an exported file under `packs`, in a gamestate under
 * `rulepack`. With one, a game is whole on its own and opens in a browser that has never seen
 * its pack. It is asked for, never assumed: a pack with its pictures is megabytes.
 */

/** The packs games of these ids are drawn with here, as their files. Those not in this browser are left out. */
export const packsFor = async (ids: readonly string[]): Promise<Rulepack[]> => {
  const packs: Rulepack[] = [];
  for (const id of new Set(ids)) {
    const key = keyInUse(usePacks.getState(), id);
    const pack = key ? await usePacks.getState().file(key) : null;
    if (pack) packs.push(pack);
  }
  return packs;
};

/**
 * Keeps whatever rulepacks came with a file or a state, beside those already here: a pack this
 * browser already draws with another printing of goes on being drawn with that one. Answers how
 * many were kept.
 */
export const keepCarried = async (raw: unknown): Promise<number> => {
  if (!raw || typeof raw !== 'object') return 0;
  const record = raw as { packs?: unknown; rulepack?: unknown };
  let kept = 0;
  for (const given of [...(Array.isArray(record.packs) ? record.packs : []), record.rulepack]) {
    const revived = given === undefined ? null : revivePack(given);
    if (!revived?.ok) continue;
    await usePacks.getState().install(revived.pack, true);
    kept++;
  }
  return kept;
};
