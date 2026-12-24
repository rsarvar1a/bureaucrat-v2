import { describe, expect, test } from 'bun:test';
import {
  addNote,
  backgroundAssets,
  clearSeats,
  isImageUrl,
  reviveBackground,
  scriptBackground,
  setBackground,
  addReminder,
  addSeat,
  addSeats,
  bagCounts,
  bluffsOf,
  MAX_BLUFFS,
  bagHolds,
  bagKey,
  bagSize,
  clearTable,
  cycleLife,
  deal,
  dropFromBag,
  editNote,
  editReminder,
  lifeOf,
  MAX_SEATS,
  moveReminder,
  moveSeat,
  newGame,
  playerSeats,
  randomBag,
  removeNote,
  removeReminder,
  removeSeat,
  reviveGame,
  setBagCount,
  setBluff,
  setPack,
  fromBagKey,
  setCharacter,
  setScript,
  swapSeats,
  tally,
  toggleBag,
  toggleNpc,
  toggleBluff,
} from '../src/game/reduce';
import { lookupFor, scriptOf } from '../src/game/script';
import type { Game } from '../src/game/types';
import { setupCounts } from '../src/pack/rules';
import { EXAMPLE } from '../scripts/example-pack';
import { ct } from './packs';

const table = (...names: string[]): Game => addSeats(newGame('Test', ct), names);
const names = (game: Game) => game.seats.map((seat) => seat.name).join('');
const id = (game: Game, name: string) => game.seats.find((seat) => seat.name === name)!.id;

/** A repeatable stand-in for Math.random. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const tray = (game: Game) => bluffsOf(game, 3);

const tb = scriptOf(ct, { kind: 'edition', edition: 'tb' });
const lookup = lookupFor(ct, tb);

describe('seats', () => {
  test('a seat moves to an index and the rest close up', () => {
    const game = table('A', 'B', 'C', 'D', 'E');
    expect(names(moveSeat(game, id(game, 'B'), 3))).toBe('ACDBE');
    expect(names(moveSeat(game, id(game, 'D'), 0))).toBe('DABCE');
    expect(names(moveSeat(game, id(game, 'A'), 99))).toBe('BCDEA');
  });

  test('a move to where the seat already is changes nothing', () => {
    const game = table('A', 'B', 'C');
    expect(moveSeat(game, id(game, 'B'), 1)).toBe(game);
    expect(moveSeat(game, 'nobody', 1)).toBe(game);
  });

  test('two seats swap and carry what is on them', () => {
    let game = table('A', 'B', 'C');
    game = setCharacter(game, id(game, 'A'), 'imp');
    const swapped = swapSeats(game, id(game, 'A'), id(game, 'C'));
    expect(names(swapped)).toBe('CBA');
    expect(swapped.seats[2]!.character).toBe('imp');
    expect(swapSeats(game, id(game, 'A'), id(game, 'A'))).toBe(game);
  });

  test('the table stops at its largest size', () => {
    const game = addSeats(
      newGame('Big', ct),
      Array.from({ length: MAX_SEATS + 5 }, () => ''),
    );
    expect(game.seats).toHaveLength(MAX_SEATS);
    expect(addSeat(game).seats).toHaveLength(MAX_SEATS);
  });

  test('a removed seat takes its reminders with it', () => {
    let game = table('A', 'B');
    game = addReminder(game, id(game, 'A'), { character: 'poisoner', text: 'Poisoned' });
    expect(removeSeat(game, id(game, 'A')).seats.map((seat) => seat.name)).toEqual(['B']);
  });
});

describe('life', () => {
  test('a tap goes alive, dead, vote spent, alive', () => {
    let game = table('A');
    const seat = () => game.seats[0]!;
    expect(lifeOf(seat())).toBe('alive');
    game = cycleLife(game, seat().id);
    expect(lifeOf(seat())).toBe('dead');
    game = cycleLife(game, seat().id);
    expect(lifeOf(seat())).toBe('spent');
    game = cycleLife(game, seat().id);
    expect(lifeOf(seat())).toBe('alive');
    expect(seat().voteUsed).toBe(false);
  });

  test('the tally counts the living, the votes left and the majority', () => {
    let game = table('A', 'B', 'C', 'D', 'E', 'F');
    game = cycleLife(game, id(game, 'A'));
    game = cycleLife(cycleLife(game, id(game, 'B')), id(game, 'B'));
    game = setCharacter(game, id(game, 'F'), 'beggar');
    expect(tally(game, ct, lookup)).toEqual({ players: 5, travellers: 1, alive: 4, votes: 5, majority: 2 });
  });
});

describe('reminders, bluffs and non-players', () => {
  test('a reminder is added and taken off by its id', () => {
    let game = table('A');
    game = addReminder(game, id(game, 'A'), { character: null, text: 'Mad' });
    const reminder = game.seats[0]!.reminders[0]!;
    expect(reminder.text).toBe('Mad');
    expect(removeReminder(game, id(game, 'A'), reminder.id).seats[0]!.reminders).toEqual([]);
  });

  test('only a custom reminder can be rewritten', () => {
    let game = table('A');
    game = addReminder(game, id(game, 'A'), { character: null, text: 'Mad' });
    game = addReminder(game, id(game, 'A'), { character: 'poisoner', text: 'Poisoned' });
    const [custom, standard] = game.seats[0]!.reminders;
    game = editReminder(game, id(game, 'A'), custom!.id, 'Mad as Imp');
    game = editReminder(game, id(game, 'A'), standard!.id, 'Healthy');
    expect(game.seats[0]!.reminders.map((r) => r.text)).toEqual(['Mad as Imp', 'Poisoned']);
  });

  test('a reminder moves within its stack and to another seat', () => {
    let game = table('A', 'B');
    for (const text of ['1', '2', '3']) game = addReminder(game, id(game, 'A'), { character: null, text });
    game = addReminder(game, id(game, 'B'), { character: null, text: 'x' });
    const texts = (g: Game, name: string) =>
      g.seats
        .find((s) => s.name === name)!
        .reminders.map((r) => r.text)
        .join('');
    const first = game.seats[0]!.reminders[0]!;

    const reordered = moveReminder(game, id(game, 'A'), first.id, id(game, 'A'), 2);
    expect(texts(reordered, 'A')).toBe('231');
    expect(moveReminder(game, id(game, 'A'), first.id, id(game, 'A'), 0)).toBe(game);

    const across = moveReminder(game, id(game, 'A'), first.id, id(game, 'B'), 0);
    expect(texts(across, 'A')).toBe('23');
    expect(texts(across, 'B')).toBe('1x');
    expect(texts(moveReminder(game, id(game, 'A'), first.id, id(game, 'B'), 99), 'B')).toBe('x1');
    expect(moveReminder(game, id(game, 'A'), 'nothing', id(game, 'B'), 0)).toBe(game);
    expect(moveReminder(game, id(game, 'A'), first.id, 'nowhere', 0)).toBe(game);
  });

  test('a bluff goes in its place, the tray as long as it needs to be, and no further than a tray may go', () => {
    const game = table();
    expect(game.bluffs).toEqual([]);
    expect(setBluff(game, 1, 'chef').bluffs).toEqual([null, 'chef']);
    expect(tray(setBluff(game, 1, 'chef'))).toEqual([null, 'chef', null]);
    expect(setBluff(game, MAX_BLUFFS, 'chef')).toBe(game);
    expect(setBluff(game, -1, 'chef')).toBe(game);
  });

  test('bluffs are chosen together, each press filling a place or freeing one', () => {
    let game = toggleBluff(table(), 'chef', 1, 3);
    expect(tray(game)).toEqual([null, 'chef', null]);
    game = toggleBluff(game, 'monk', 1, 3);
    expect(tray(game)).toEqual(['monk', 'chef', null]);
    game = toggleBluff(game, 'slayer', 1, 3);
    expect(tray(game)).toEqual(['monk', 'chef', 'slayer']);
    // All three taken: another replaces the place the box was opened on.
    expect(tray(toggleBluff(game, 'mayor', 1, 3))).toEqual(['monk', 'mayor', 'slayer']);
    expect(tray(toggleBluff(game, 'monk', 1, 3))).toEqual([null, 'chef', 'slayer']);
    // A tray of two has no third place to find.
    expect(tray(toggleBluff(setBluff(table(), 0, 'chef'), 'monk', 0, 2))).toEqual(['chef', 'monk', null]);
  });

  test('a Fabled toggles in and out', () => {
    const game = toggleNpc(table(), 'doomsayer');
    expect(game.npcs).toEqual(['doomsayer']);
    expect(toggleNpc(game, 'doomsayer').npcs).toEqual([]);
  });

  test('a new script clears the grimoire and keeps the seats and the notes', () => {
    let game = table('A', 'B');
    game = addReminder(setCharacter(game, id(game, 'A'), 'imp'), id(game, 'A'), { character: 'imp', text: 'Dead' });
    game = addNote(cycleLife(game, id(game, 'B')), 'Remember the Mayor');
    const next = setScript(game, { kind: 'edition', edition: 'snv' }, ct);
    expect(names(next)).toBe('AB');
    expect(next.seats.every((seat) => !seat.character && !seat.dead && seat.reminders.length === 0)).toBe(true);
    expect(next.notes.map((note) => note.text)).toEqual(['Remember the Mayor']);
    expect(setScript(game, { kind: 'edition', edition: 'tb' }, ct)).toBe(game);
  });

  test('a Fabled the script brought leaves with it, and one the Storyteller chose stays', () => {
    const homebrew = [
      { id: '_meta', name: 'Mine' },
      'chef',
      'imp',
      'djinn',
      { id: 'mine_warden', name: 'Warden', team: 'fabled', ability: 'Something of its own.' },
    ];
    let game = setScript(table('A'), { kind: 'custom', raw: homebrew, source: 'test' }, ct);
    for (const npc of ['djinn', 'mine_warden', 'doomsayer']) game = toggleNpc(game, npc);
    expect(game.npcs).toEqual(['djinn', 'mine_warden', 'doomsayer']);
    // The script's own two go; the official one picked beside them is still in the box, and stays.
    expect(setScript(game, { kind: 'edition', edition: 'bmr' }, ct).npcs).toEqual(['doomsayer']);
  });

  test("clearing the seats takes the table down and leaves what is the evening's", () => {
    const played = addNote(setBackground(table(), { kind: 'asset', id: 'one' }), 'kept');
    const cleared = clearSeats(played);
    expect(cleared.seats).toEqual([]);
    expect(cleared.bluffs).toEqual([]);
    expect(cleared.bag).toEqual({});
    expect(cleared.script).toEqual(played.script);
    expect(cleared.npcs).toEqual(played.npcs);
    expect(cleared.notes).toEqual(played.notes);
    expect(cleared.background).toEqual(played.background);
  });

  test('a background is an address or the name of a kept picture, and nothing else', () => {
    expect(reviveBackground({ kind: 'url', url: 'https://example.com/a.png' })).toEqual({
      kind: 'url',
      url: 'https://example.com/a.png',
    });
    expect(reviveBackground({ kind: 'url', url: 'javascript:alert(1)' })).toBeNull();
    expect(reviveBackground({ kind: 'asset', id: 'abc' })).toEqual({ kind: 'asset', id: 'abc' });
    expect(reviveBackground({ kind: 'asset' })).toBeNull();
    expect(reviveBackground('https://example.com/a.png')).toBeNull();
    const a = setBackground(table(), { kind: 'asset', id: 'one' });
    expect(
      backgroundAssets([a, a, table(), setBackground(table(), { kind: 'url', url: 'https://x.y/z.png' })]),
    ).toEqual(['one']);
    expect(reviveGame(JSON.parse(JSON.stringify(a)))!.background).toEqual({ kind: 'asset', id: 'one' });
    // Changing script leaves it; so does clearing.
    expect(setScript(a, { kind: 'edition', edition: 'bmr' }, ct).background).toEqual(a.background);
  });

  test('a picture is told from a script by how its address ends, and a script may name its own', () => {
    expect(isImageUrl('https://example.com/art/bg.WEBP?x=1')).toBe(true);
    expect(isImageUrl('https://example.com/script.json')).toBe(false);
    expect(isImageUrl('bg.png')).toBe(false);
    expect(scriptBackground([{ id: '_meta', name: 'S', background: 'https://example.com/b.jpg' }, 'imp'])).toEqual({
      kind: 'url',
      url: 'https://example.com/b.jpg',
    });
    expect(scriptBackground(['imp'])).toBeNull();
  });

  test('notes are added, rewritten and removed', () => {
    let game = addNote(addNote(table(), 'one'), 'two');
    const [first, second] = game.notes;
    game = editNote(game, first!.id, 'uno');
    expect(game.notes.map((note) => note.text)).toEqual(['uno', 'two']);
    expect(removeNote(game, second!.id).notes.map((note) => note.text)).toEqual(['uno']);
  });

  test('a new script empties the bag and the bluffs', () => {
    let game = toggleBag(setBluff(table('A'), 0, 'chef'), 'imp');
    game = setScript(game, { kind: 'edition', edition: 'bmr' }, ct);
    expect(game.bag).toEqual({});
    expect(game.bluffs).toEqual([]);
  });
});

describe('the bag', () => {
  test('a count of nought takes a character out', () => {
    let game = setBagCount(table(), 'imp', 2);
    expect(bagSize(game)).toBe(2);
    game = setBagCount(game, 'imp', 0);
    expect(game.bag).toEqual({});
  });

  test('a random bag holds the standard counts for every table from five to fifteen', () => {
    for (let players = 5; players <= 15; players++) {
      const game = addSeats(
        newGame('T', ct),
        Array.from({ length: players }, () => ''),
      );
      const drawn = randomBag(game, ct, tb, lookup, seeded(players));
      expect(drawn).not.toBeNull();
      expect(bagCounts(drawn!, ct, lookup)).toEqual(setupCounts(ct, players)!);
      expect(bagSize(drawn!)).toBe(players);
    }
  });

  test('past fifteen the bag stays at fifteen, and under five there is none', () => {
    const big = addSeats(
      newGame('T', ct),
      Array.from({ length: 18 }, () => ''),
    );
    expect(bagSize(randomBag(big, ct, tb, lookup, seeded(1))!)).toBe(15);
    expect(randomBag(table('A', 'B', 'C', 'D'), ct, tb, lookup)).toBeNull();
  });

  test('a seat holding a Traveller is not a player seat', () => {
    let game = addSeats(newGame('T', ct), ['A', 'B', 'C', 'D', 'E', 'F']);
    game = setCharacter(game, id(game, 'F'), 'scapegoat');
    expect(playerSeats(game, ct, lookup)).toHaveLength(5);
    expect(bagSize(randomBag(game, ct, tb, lookup, seeded(3))!)).toBe(5);
  });

  test('a script short of a team cannot fill a bag', () => {
    const thin = scriptOf(ct, { kind: 'custom', raw: ['chef', 'imp', 'poisoner'], source: 'test' });
    const game = addSeats(newGame('T', ct), ['A', 'B', 'C', 'D', 'E']);
    expect(randomBag(game, ct, thin, lookupFor(ct, thin))).toBeNull();
  });
});

describe('dealing', () => {
  test('every token in the bag lands on exactly one player seat', () => {
    let game = addSeats(newGame('T', ct), ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    game = setCharacter(game, id(game, 'G'), 'gunslinger');
    game = randomBag(game, ct, tb, lookup, seeded(7))!;
    const dealt = deal(game, ct, lookup, seeded(8));
    const held = dealt.seats.filter((seat) => seat.name !== 'G').map((seat) => seat.character);
    expect([...held].sort()).toEqual(Object.keys(game.bag).sort());
    expect(dealt.seats.find((seat) => seat.name === 'G')!.character).toBe('gunslinger');
  });

  test('a short bag leaves seats empty rather than repeating a token', () => {
    let game = table('A', 'B', 'C');
    game = toggleBag(game, 'imp');
    const dealt = deal(game, ct, lookup, seeded(2));
    expect(dealt.seats.map((seat) => seat.character).filter(Boolean)).toEqual(['imp']);
  });

  test('duplicates in the bag are dealt as many times as they are there', () => {
    const game = setBagCount(table('A', 'B', 'C'), 'villageidiot', 3);
    expect(deal(game, ct, lookup).seats.map((seat) => seat.character)).toEqual(Array(3).fill('villageidiot'));
  });

  test('a token put in the bag with an alignment is dealt with it', () => {
    let game = table('A', 'B');
    game = setBagCount(game, bagKey('chef', 'evil'), 1);
    game = setBagCount(game, bagKey('imp'), 1);
    expect(bagHolds(game, 'chef')).toBe(1);
    expect(bagCounts(game, ct, lookup)).toEqual({ townsfolk: 1, outsider: 0, minion: 0, demon: 1 });
    const dealt = deal(game, ct, lookup, seeded(4));
    const chef = dealt.seats.find((seat) => seat.character === 'chef')!;
    const imp = dealt.seats.find((seat) => seat.character === 'imp')!;
    expect(chef.alignment).toBe('evil');
    expect(imp.alignment).toBeNull();
    expect(dropFromBag(game, 'chef').bag).toEqual({ imp: 1 });
  });

  test('clearing the table keeps the seats and nothing else', () => {
    let game = table('A', 'B');
    game = cycleLife(setCharacter(game, id(game, 'A'), 'imp'), id(game, 'A'));
    game = addReminder(game, id(game, 'B'), { character: null, text: 'Drunk' });
    const cleared = clearTable(game);
    expect(names(cleared)).toBe('AB');
    expect(cleared.seats.every((s) => !s.character && !s.dead && s.reminders.length === 0)).toBe(true);
  });
});

describe('a game and its rulepack', () => {
  test('a new game is of the pack it is made with, on the first of its scripts', () => {
    expect(newGame('T', ct)).toMatchObject({ pack: 'clocktower', script: { kind: 'edition', edition: 'tb' } });
    expect(newGame('T', EXAMPLE)).toMatchObject({
      pack: 'harbour-lights',
      script: { kind: 'edition', edition: 'first-voyage' },
    });
  });

  test('a game from before there were rulepacks is a game of Clocktower, and keeps its edition', () => {
    const old = reviveGame({
      id: 'x',
      seats: [],
      script: { kind: 'edition', edition: 'bmr' },
      bluffs: ['chef', null, null],
    });
    expect(old).toMatchObject({
      pack: 'clocktower',
      script: { kind: 'edition', edition: 'bmr' },
      bluffs: ['chef', null, null],
    });
    expect(reviveGame({ id: 'x', seats: [], pack: 'Not An Id' })!.pack).toBe('clocktower');
    expect(reviveGame({ id: 'x', seats: [], pack: 'harbour-lights' })!.pack).toBe('harbour-lights');
  });

  test('another rulepack clears the table and the extras, and keeps the seats and the notes', () => {
    let game = table('A', 'B');
    game = toggleNpc(addNote(setCharacter(game, id(game, 'A'), 'imp'), 'kept'), 'doomsayer');
    const next = setPack(toggleBag(setBluff(game, 0, 'chef'), 'imp'), EXAMPLE);
    expect(next).toMatchObject({ pack: 'harbour-lights', script: { kind: 'edition', edition: 'first-voyage' } });
    expect(names(next)).toBe('AB');
    expect(next.seats.every((seat) => seat.character === null)).toBe(true);
    expect([next.npcs, next.bluffs, next.bag]).toEqual([[], [], {}]);
    expect(next.notes.map((note) => note.text)).toEqual(['kept']);
    expect(setPack(game, ct)).toBe(game);
  });

  test('an alignment in the bag is whatever the pack calls it', () => {
    expect(fromBagKey(bagKey('chef', 'evil'))).toEqual({ character: 'chef', alignment: 'evil' });
    expect(fromBagKey(bagKey('chef', 'third-side'))).toEqual({ character: 'chef', alignment: 'third-side' });
    expect(fromBagKey('chef')).toEqual({ character: 'chef', alignment: null });
  });
});

describe('reading a game back', () => {
  test('a game survives a round trip through JSON', () => {
    let game = table('A', 'B');
    game = addReminder(setCharacter(game, id(game, 'A'), 'imp'), id(game, 'A'), { character: 'imp', text: 'Dead' });
    expect(reviveGame(JSON.parse(JSON.stringify(game)))).toEqual(game);
  });

  test('what is missing is filled in and what is not a game is refused', () => {
    const revived = reviveGame({ id: 'x', seats: [{ name: 'A' }, null, { name: 'B', alignment: 7 }] });
    expect(revived!.seats.map((seat) => seat.name)).toEqual(['A', 'B']);
    expect(revived!.seats[1]!.alignment).toBeNull();
    // With no script named it is the first of whatever its rulepack has.
    expect(revived!.script).toEqual({ kind: 'edition', edition: '' });
    expect(reviveGame(null)).toBeNull();
    expect(reviveGame({ seats: [] })).toBeNull();
    expect(reviveGame([])).toBeNull();
  });
});
