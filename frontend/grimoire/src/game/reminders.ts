import { describe } from '../pack/rules';
import type { ParsedScript } from '../pack/script';
import type { Character, Rulepack } from '../pack/types';
import { heldIds } from './night';
import type { Lookup } from './script';
import type { Game } from './types';

export type ReminderChoice = { character: Character; text: string };

/**
 * The reminder tokens there are to place, in the two boxes the menu shows. `table`: those of
 * every character at the table (one in the extras tray counts), and the global ones of every
 * character on the script, which are out whether or not their character is. `other`: the rest of
 * the script's, belonging to characters nobody holds.
 */
export const reminderChoices = (
  game: Game,
  pack: Rulepack,
  script: ParsedScript,
  lookup: Lookup,
): { table: ReminderChoice[]; other: ReminderChoice[] } => {
  const table = new Map<string, ReminderChoice>();
  const other = new Map<string, ReminderChoice>();
  const put = (box: Map<string, ReminderChoice>, character: Character, texts: string[]) => {
    for (const text of texts) {
      const key = `${character.id}/${text}`;
      if (!table.has(key)) box.set(key, { character, text });
    }
  };
  const held = heldIds(game);
  for (const id of held) {
    const character = lookup(id);
    if (character) put(table, character, describe(pack, character).reminders);
  }
  for (const character of script.characters) put(table, character, describe(pack, character).remindersGlobal);
  const here = new Set(held);
  for (const character of script.characters) {
    if (!here.has(character.id)) put(other, character, describe(pack, character).reminders);
  }
  return { table: [...table.values()], other: [...other.values()] };
};

/** A custom reminder this short is written round the token's edge like any other; a longer one fills the token. */
export const CURVED_UP_TO = 16;
