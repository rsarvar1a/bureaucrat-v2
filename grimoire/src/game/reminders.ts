import { describe, type Character } from '@clocktower/characters';
import type { ParsedScript } from '@clocktower/parse';
import { heldIds } from './night';
import type { Lookup } from './script';
import type { Game } from './types';

export type ReminderChoice = { character: Character; text: string };

/**
 * The reminder tokens there are to place: those of every character at the table, and the global
 * ones of every character on the script, which are out whether or not their character is.
 */
export const reminderChoices = (game: Game, script: ParsedScript, lookup: Lookup): ReminderChoice[] => {
  const choices = new Map<string, ReminderChoice>();
  const put = (character: Character, texts: string[]) => {
    for (const text of texts) choices.set(`${character.id}/${text}`, { character, text });
  };
  for (const id of heldIds(game)) {
    const character = lookup(id);
    if (character) put(character, describe(character).reminders);
  }
  for (const character of script.characters) put(character, describe(character).remindersGlobal);
  return [...choices.values()];
};
