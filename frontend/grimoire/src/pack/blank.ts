import { PACK_FORMAT, PACK_VERSION, type Rulepack } from './types';

/** The id of no rulepack: what a game is of until one has been chosen for it. */
export const NO_PACK = '';

/** A pack of nothing, for a game that has none yet or whose own is not at hand. */
export const BLANK: Rulepack = {
  format: PACK_FORMAT,
  version: PACK_VERSION,
  id: NO_PACK,
  name: '',
  alignments: [],
  types: [],
  characters: [],
  scripts: [],
  images: {},
};
