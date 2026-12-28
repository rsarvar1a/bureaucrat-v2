import { describe, expect, test } from 'bun:test';
import { heldIds, nightSheet, wakeOrder } from '../src/game/night';
import { addSeats, newGame, setCharacter, toggleNpc } from '../src/game/reduce';
import { reminderChoices } from '../src/game/reminders';
import { lookupFor, scriptOf } from '../src/game/script';
import { readScript } from '../src/game/load';
import { ct } from './packs';

const tb = scriptOf(ct, { kind: 'edition', edition: 'tb' });
const lookup = lookupFor(ct, tb);

const seated = (...characters: string[]) => {
  let game = addSeats(
    newGame('T', ct),
    characters.map((_, i) => `P${i}`),
  );
  characters.forEach((character, i) => (game = setCharacter(game, game.seats[i]!.id, character)));
  return game;
};

describe('who wakes', () => {
  test('tokens are numbered in the night order, counting only those at the table', () => {
    const held = heldIds(seated('imp', 'poisoner', 'empath', 'soldier', 'fortuneteller'));
    const first = wakeOrder(ct, tb, 'first', held, lookup);
    expect([...first.keys()]).toEqual(['poisoner', 'empath', 'fortuneteller']);
    expect(first.get('fortuneteller')).toBe(3);
    const other = wakeOrder(ct, tb, 'other', held, lookup);
    expect([...other.keys()]).toEqual(['poisoner', 'imp', 'empath', 'fortuneteller']);
  });

  test('a Fabled at the table wakes though it is on no script', () => {
    const game = toggleNpc(seated('imp', 'chef'), 'toymaker');
    expect(heldIds(game)).toContain('toymaker');
    expect(wakeOrder(ct, tb, 'other', heldIds(game), lookup).has('toymaker')).toBe(true);
  });

  test("the sheet is the whole script's, markers and all, whoever is at the table", () => {
    const sheet = nightSheet(ct, tb, 'first', heldIds(seated('imp', 'poisoner')), lookup);
    if (!sheet.ok) throw new Error('no order');
    const ids = sheet.entries.map((e) => e.id);
    expect(ids.slice(0, 1)).toEqual(['dusk']);
    expect(sheet.entries[0]!.marker).toBe(true);
    expect(ids).toContain('minioninfo');
    expect(ids).toContain('poisoner');
    expect(ids).toContain('washerwoman');
    const empty: unknown = nightSheet(ct, tb, 'first', [], lookup);
    expect(empty).toEqual(sheet);
  });

  test('a Fabled at the table is on the sheet though it is on no script', () => {
    const sheet = nightSheet(ct, tb, 'other', ['toymaker'], lookup);
    expect(sheet.ok && sheet.entries.some((e) => e.id === 'toymaker')).toBe(true);
  });

  test("a script that numbers every character of its own wakes them by number, inside the pack's frame", () => {
    const loaded = readScript(
      JSON.stringify([
        { id: 'late', name: 'Late', team: 'townsfolk', firstNight: 9, firstNightReminder: 'Second.' },
        { id: 'early', name: 'Early', team: 'minion', firstNight: 2, firstNightReminder: 'First.' },
        { id: 'asleep', name: 'Asleep', team: 'townsfolk' },
      ]),
      ct,
    );
    if (!loaded.ok) throw new Error(loaded.reason);
    const sheet = nightSheet(ct, loaded.script, 'first', [], lookupFor(ct, loaded.script));
    if (!sheet.ok) throw new Error('no order');
    expect(sheet.entries.map((e) => e.id)).toEqual(['dusk', 'minioninfo', 'demoninfo', 'early', 'late', 'dawn']);
    expect(wakeOrder(ct, loaded.script, 'first', ['late', 'early'], lookupFor(ct, loaded.script)).get('late')).toBe(2);
  });

  test('a script that cannot be ordered says why', () => {
    // The Imp wakes by the pack's sheet and the Brewer by a number of its own: two scales, no one order.
    const loaded = readScript(
      JSON.stringify(['imp', { id: 'brewer', name: 'Brewer', team: 'townsfolk', otherNight: 3 }]),
      ct,
    );
    if (!loaded.ok) throw new Error(loaded.reason);
    const sheet = nightSheet(ct, loaded.script, 'other', [], lookupFor(ct, loaded.script));
    expect(sheet.ok).toBe(false);
  });
});

describe('reminders on offer', () => {
  test('those of the characters at the table, each once', () => {
    const game = seated('fortuneteller', 'poisoner', 'poisoner');
    const { table, other } = reminderChoices(game, ct, tb, lookup);
    const texts = table.map((r) => `${r.character.id}:${r.text}`);
    expect(texts).toContain('fortuneteller:Red Herring');
    expect(texts.filter((t) => t === 'poisoner:Poisoned')).toHaveLength(1);
    expect(texts.some((t) => t.startsWith('imp:'))).toBe(false);
    // The Imp is on the script and at no seat: its token is in the other box, and in neither twice.
    const rest = other.map((r) => `${r.character.id}:${r.text}`);
    expect(rest).toContain('imp:Dead');
    expect(rest.some((t) => texts.includes(t))).toBe(false);
  });

  test('a global reminder is out whether or not its character is', () => {
    const snv = scriptOf(ct, { kind: 'edition', edition: 'snv' });
    const { table, other } = reminderChoices(seated('clockmaker'), ct, snv, lookupFor(ct, snv));
    const texts = table.map((r) => r.text);
    expect(other.map((r) => r.text)).not.toContain('Is The Philosopher');
    expect(texts).toContain('Is The Philosopher');
  });
});

describe('reading a script', () => {
  test('what is not JSON, not a script, or empty is refused with a reason', () => {
    expect(readScript('nope', ct)).toMatchObject({ ok: false });
    expect(readScript('{"a":1}', ct)).toMatchObject({ ok: false });
    expect(readScript('[{"id":"_meta","name":"Empty"}]', ct)).toMatchObject({ ok: false });
  });

  test('a script comes back raw and parsed', () => {
    const loaded = readScript('[{"id":"_meta","name":"Mine","author":"Me"},"chef","imp"]', ct);
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.script.name).toBe('Mine');
    expect(loaded.raw).toHaveLength(3);
  });
});
