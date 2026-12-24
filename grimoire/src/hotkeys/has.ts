import { hasNight } from '../game/night';
import type { ParsedScript } from '../pack/script';
import type { Rulepack } from '../pack/types';
import type { Has } from './actions';

/** What a rulepack, with the script in play, gives the page to offer (see `offered`). */
export const hasOf = (pack: Rulepack, script: ParsedScript): Has => ({
  bluffs: pack.trays?.bluffs?.label ?? null,
  extras: pack.trays?.extras?.label ?? null,
  night: hasNight(pack, script),
  setup: !!pack.setup,
});
