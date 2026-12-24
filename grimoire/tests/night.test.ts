import { describe, expect, test } from 'bun:test';
import { heldIds, nightSheet, wakeOrder } from '../src/game/night';
import { addSeats, newGame, setCharacter, toggleNpc } from '../src/game/reduce';
import { reminderChoices } from '../src/game/reminders';
import { lookupFor, scriptOf } from '../src/game/script';
import { readScript } from '../src/game/load';

const tb = scriptOf({ kind: 'edition', edition: 'tb' });
const lookup = lookupFor(tb);

const seated = (...characters: string[]) => {
  let game = addSeats(
    newGame('T'),
    characters.map((_, i) => `P${i}`),
  );
  characters.forEach((character, i) => (game = setCharacter(game, game.seats[i]!.id, character)));
  return game;
};

describe('who wakes', () => {
  test('tokens are numbered in the night order, counting only those at the table', () => {
    const held = heldIds(seated('imp', 'poisoner', 'empath', 'soldier', 'fortuneteller'));
    const first = wakeOrder(tb, 'first', held, lookup);
    expect([...first.keys()]).toEqual(['poisoner', 'empath', 'fortuneteller']);
    expect(first.get('fortuneteller')).toBe(3);
    const other = wakeOrder(tb, 'other', held, lookup);
    expect([...other.keys()]).toEqual(['poisoner', 'imp', 'empath', 'fortuneteller']);
  });

  test('a Fabled at the table wakes though it is on no script', () => {
    const game = toggleNpc(seated('imp', 'chef'), 'toymaker');
    expect(heldIds(game)).toContain('toymaker');
    expect(wakeOrder(tb, 'other', heldIds(game), lookup).has('toymaker')).toBe(true);
  });

  test('the sheet carries the markers, and the whole script when asked', () => {
    const held = heldIds(seated('imp', 'poisoner'));
    const inPlay = nightSheet(tb, 'first', held, lookup, true);
    const all = nightSheet(tb, 'first', held, lookup, false);
    if (!inPlay.ok || !all.ok) throw new Error('no order');
    expect(inPlay.entries.map((e) => e.id)).toEqual(['dusk', 'minioninfo', 'demoninfo', 'poisoner', 'dawn']);
    expect(inPlay.entries[0]!.marker).toBe(true);
    expect(all.entries.length).toBeGreaterThan(inPlay.entries.length);
  });

  test('a script that cannot be ordered says why', () => {
    // The Imp wakes by the official sheet and the Brewer by a number of its own: two scales, no one order.
    const loaded = readScript(
      JSON.stringify(['imp', { id: 'brewer', name: 'Brewer', team: 'townsfolk', otherNight: 3 }]),
    );
    if (!loaded.ok) throw new Error(loaded.reason);
    const sheet = nightSheet(loaded.script, 'other', [], lookupFor(loaded.script), false);
    expect(sheet.ok).toBe(false);
  });
});

describe('reminders on offer', () => {
  test('those of the characters at the table, each once', () => {
    const game = seated('fortuneteller', 'poisoner', 'poisoner');
    const texts = reminderChoices(game, tb, lookup).map((r) => `${r.character.id}:${r.text}`);
    expect(texts).toContain('fortuneteller:Red Herring');
    expect(texts.filter((t) => t === 'poisoner:Poisoned')).toHaveLength(1);
    expect(texts.some((t) => t.startsWith('imp:'))).toBe(false);
  });

  test('a global reminder is out whether or not its character is', () => {
    const snv = scriptOf({ kind: 'edition', edition: 'snv' });
    const texts = reminderChoices(seated('clockmaker'), snv, lookupFor(snv)).map((r) => r.text);
    expect(texts).toContain('Is The Philosopher');
  });
});

describe('reading a script', () => {
  test('what is not JSON, not a script, or empty is refused with a reason', () => {
    expect(readScript('nope')).toMatchObject({ ok: false });
    expect(readScript('{"a":1}')).toMatchObject({ ok: false });
    expect(readScript('[{"id":"_meta","name":"Empty"}]')).toMatchObject({ ok: false });
  });

  test('a script comes back raw and parsed', () => {
    const loaded = readScript('[{"id":"_meta","name":"Mine","author":"Me"},"chef","imp"]');
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.script.name).toBe('Mine');
    expect(loaded.raw).toHaveLength(3);
  });
});
