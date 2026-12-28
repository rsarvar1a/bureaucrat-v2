import { hasRole, reviveAlignment, setupCounts } from '../pack/rules';
import type { ParsedScript } from '../pack/script';
import type { Rulepack } from '../pack/types';
import { newId } from './ids';
import { reviveReveal } from './reveal';
import { dealtTypes, npcChoices, scriptOf, type Lookup } from './script';
import type { Alignment, Bluffs, Game, Night, Reminder, ScriptChoice, Seat, Note, Background } from './types';

/**
 * Every change to a game is one of these: a function from a game to the next one, touching
 * nothing else. The store stamps the time and keeps the history.
 */
export type Rng = () => number;

export const newSeat = (name = ''): Seat => ({
  id: newId(),
  name,
  pronouns: '',
  character: null,
  alignment: null,
  dead: false,
  voteUsed: false,
  reminders: [],
});

/** The pack a game with none named is a game of: every game made before there were packs. */
export const LEGACY_PACK = 'clocktower';

/** As much of a rulepack as a game is made from: a pack itself, or its line in the list of them. */
export type PackRef = { id: string; scripts: readonly { id: string }[] };

/** A new game of a rulepack, on the first of its scripts. */
export const newGame = (name: string, pack: PackRef, now = Date.now()): Game => ({
  id: newId(),
  name,
  createdAt: now,
  updatedAt: now,
  pack: pack.id,
  script: { kind: 'edition', edition: pack.scripts[0]?.id ?? '' },
  seats: [],
  npcs: [],
  bluffs: [],
  bag: {},
  notes: [],
  background: null,
  night: 'first',
  grimShown: true,
  reveal: null,
});

/** What a seat is called when it has no name yet. */
export const seatLabel = (seat: Seat, index: number): string => seat.name.trim() || `Seat ${index + 1}`;

const patchSeat = (game: Game, seatId: string, patch: (seat: Seat) => Seat): Game => ({
  ...game,
  seats: game.seats.map((seat) => (seat.id === seatId ? patch(seat) : seat)),
});

export const MAX_SEATS = 30;

export const addSeats = (game: Game, names: string[]): Game => ({
  ...game,
  seats: [...game.seats, ...names.map((name) => newSeat(name.trim()))].slice(0, MAX_SEATS),
});

export const addSeat = (game: Game, name = ''): Game => addSeats(game, [name]);

export const removeSeat = (game: Game, seatId: string): Game => ({
  ...game,
  seats: game.seats.filter((seat) => seat.id !== seatId),
});

export const renameSeat = (game: Game, seatId: string, name: string): Game =>
  patchSeat(game, seatId, (seat) => ({ ...seat, name }));

export const setPronouns = (game: Game, seatId: string, pronouns: string): Game =>
  patchSeat(game, seatId, (seat) => ({ ...seat, pronouns }));

/** Takes a seat out of the ring and puts it back at `toIndex`, the others closing up round it. */
export const moveSeat = (game: Game, seatId: string, toIndex: number): Game => {
  const from = game.seats.findIndex((seat) => seat.id === seatId);
  if (from < 0) return game;
  const seats = [...game.seats];
  const [seat] = seats.splice(from, 1);
  const to = Math.min(Math.max(0, toIndex), seats.length);
  if (to === from) return game;
  seats.splice(to, 0, seat!);
  return { ...game, seats };
};

/** Two seats trade places; everything on each (token, reminders, shroud) goes with it. */
export const swapSeats = (game: Game, a: string, b: string): Game => {
  const i = game.seats.findIndex((seat) => seat.id === a);
  const j = game.seats.findIndex((seat) => seat.id === b);
  if (i < 0 || j < 0 || i === j) return game;
  const seats = [...game.seats];
  [seats[i], seats[j]] = [seats[j]!, seats[i]!];
  return { ...game, seats };
};

/** The alignment override belongs to the seat, not the character, so a new token keeps it. */
export const setCharacter = (game: Game, seatId: string, character: string | null): Game =>
  patchSeat(game, seatId, (seat) => ({ ...seat, character }));

export const setAlignment = (game: Game, seatId: string, alignment: Alignment | null): Game =>
  patchSeat(game, seatId, (seat) => ({ ...seat, alignment }));

export type Life = 'alive' | 'dead' | 'spent';

export const lifeOf = (seat: Seat): Life => (!seat.dead ? 'alive' : seat.voteUsed ? 'spent' : 'dead');

export const setLife = (game: Game, seatId: string, life: Life): Game =>
  patchSeat(game, seatId, (seat) => ({ ...seat, dead: life !== 'alive', voteUsed: life === 'spent' }));

/** Alive, dead with a vote, dead with none, and round again: what a tap in the town square does. */
export const cycleLife = (game: Game, seatId: string): Game => {
  const seat = game.seats.find((s) => s.id === seatId);
  if (!seat) return game;
  const life = lifeOf(seat);
  return setLife(game, seatId, life === 'alive' ? 'dead' : life === 'dead' ? 'spent' : 'alive');
};

export const addReminder = (game: Game, seatId: string, reminder: Omit<Reminder, 'id'>): Game =>
  patchSeat(game, seatId, (seat) => ({ ...seat, reminders: [...seat.reminders, { ...reminder, id: newId() }] }));

export const removeReminder = (game: Game, seatId: string, reminderId: string): Game =>
  patchSeat(game, seatId, (seat) => ({ ...seat, reminders: seat.reminders.filter((r) => r.id !== reminderId) }));

/** A custom reminder's text, rewritten. One that is a character's token is not custom and is left alone. */
export const editReminder = (game: Game, seatId: string, reminderId: string, text: string): Game =>
  patchSeat(game, seatId, (seat) => ({
    ...seat,
    reminders: seat.reminders.map((r) => (r.id === reminderId && r.character === null ? { ...r, text } : r)),
  }));

/**
 * Takes a reminder off one seat's stack and puts it at `index` of another's, or of its own:
 * `index` is where it ends up once it has been taken out.
 */
export const moveReminder = (game: Game, fromSeat: string, reminderId: string, toSeat: string, index: number): Game => {
  const reminder = game.seats.find((seat) => seat.id === fromSeat)?.reminders.find((r) => r.id === reminderId);
  if (!reminder || !game.seats.some((seat) => seat.id === toSeat)) return game;
  const from = game.seats.find((seat) => seat.id === fromSeat)!;
  if (
    fromSeat === toSeat &&
    from.reminders.indexOf(reminder) === Math.min(Math.max(0, index), from.reminders.length - 1)
  ) {
    return game;
  }
  const without = removeReminder(game, fromSeat, reminderId);
  return patchSeat(without, toSeat, (seat) => {
    const reminders = [...seat.reminders];
    reminders.splice(Math.min(Math.max(0, index), reminders.length), 0, reminder);
    return { ...seat, reminders };
  });
};

/**
 * A different script clears the grimoire: the tokens, reminders, bluffs and bag were all chosen
 * from the old one and may not be on the new one at all. The seats stay, as do the notes. The
 * same script chosen again changes nothing.
 *
 * An extra that the old script brought with it goes with it; so does any the new one could not
 * offer, since one the box does not show could never be put back. One the Storyteller chose from
 * the pack's own stays.
 */
export const setScript = (game: Game, script: ScriptChoice, pack: Rulepack): Game => {
  if (JSON.stringify(script) === JSON.stringify(game.script)) return game;
  const brought = new Set(scriptOf(pack, game.script).characters.map((character) => character.id));
  const offered = new Set(npcChoices(pack, scriptOf(pack, script)).map((character) => character.id));
  return {
    ...clearTable(game),
    script,
    npcs: game.npcs.filter((id) => !brought.has(id) && offered.has(id)),
  };
};

/**
 * Another rulepack is another game: the table is cleared, the extras go, and the script is the
 * new pack's first. The seats and their names stay, as do the notes and the background. The
 * same pack chosen again changes nothing.
 */
export const setPack = (game: Game, pack: PackRef): Game =>
  pack.id === game.pack
    ? game
    : {
        ...clearTable(game),
        pack: pack.id,
        script: { kind: 'edition', edition: pack.scripts[0]?.id ?? '' },
        npcs: [],
      };

/** No extras at all: those chosen and any left over from a script that no longer offers them. */
export const clearNpcs = (game: Game): Game => (game.npcs.length ? { ...game, npcs: [] } : game);

export const toggleNpc = (game: Game, id: string): Game => ({
  ...game,
  npcs: game.npcs.includes(id) ? game.npcs.filter((npc) => npc !== id) : [...game.npcs, id],
});

/** The most places a bluff tray may have. */
export const MAX_BLUFFS = 12;

/** The bluff tray as `count` places, the empty ones null. */
export const bluffsOf = (game: Game, count: number): Bluffs =>
  Array.from({ length: count }, (_, index) => game.bluffs[index] ?? null);

export const setBluff = (game: Game, index: number, character: string | null): Game => {
  if (index < 0 || index >= MAX_BLUFFS) return game;
  const bluffs = bluffsOf(game, Math.max(game.bluffs.length, index + 1));
  bluffs[index] = character;
  return { ...game, bluffs };
};

/** No bluffs at all: every place of the tray empty, one held by a character the box no longer shows among them. */
export const clearBluffs = (game: Game): Game => (game.bluffs.some(Boolean) ? { ...game, bluffs: [] } : game);

/**
 * A press on a character in the bluff box of `count` places. One that is a bluff stops being one.
 * Another takes the place the box was opened on if that is free, else the first free place, else
 * that place anyway.
 */
export const toggleBluff = (game: Game, character: string, opened: number, count: number): Game => {
  const bluffs = bluffsOf(game, count);
  const held = bluffs.indexOf(character);
  if (held >= 0) return setBluff(game, held, null);
  const free = bluffs[opened] === null ? opened : bluffs.indexOf(null);
  return setBluff(game, free >= 0 ? free : opened, character);
};

/**
 * The table taken down: every seat gone, and with them all that `clearTable` takes. The script, the
 * extras, the notes and the background stay, since they are the evening's and not the table's.
 */
export const clearSeats = (game: Game): Game => ({ ...clearTable(game), seats: [] });

export const setBackground = (game: Game, background: Background | null): Game => ({ ...game, background });

/** A background read back from anywhere: an http(s) address or the id of a kept picture, else none. */
export const reviveBackground = (raw: unknown): Background | null => {
  const record = raw as { kind?: unknown; url?: unknown; id?: unknown } | null | undefined;
  if (record?.kind === 'url' && typeof record.url === 'string' && /^https?:\/\//i.test(record.url))
    return { kind: 'url', url: record.url };
  if (record?.kind === 'asset' && typeof record.id === 'string' && record.id) return { kind: 'asset', id: record.id };
  return null;
};

/** The kept pictures some games use, each once. */
export const backgroundAssets = (games: Iterable<Game>): string[] => [
  ...new Set([...games].flatMap((game) => (game.background?.kind === 'asset' ? [game.background.id] : []))),
];

/** Whether text is the address of a picture, by how it ends. */
export const isImageUrl = (text: string): boolean =>
  /^https?:\/\/\S+\.(png|jpe?g|webp|gif|avif|svg)(\?\S*)?(#\S*)?$/i.test(text.trim());

/** The background a script names for itself in its `_meta`, if it does. */
export const scriptBackground = (raw: readonly unknown[]): Background | null => {
  const meta = raw.find((entry) => !!entry && typeof entry === 'object' && (entry as { id?: unknown }).id === '_meta');
  const url = (meta as { background?: unknown } | undefined)?.background;
  return reviveBackground({ kind: 'url', url });
};

/** A note at the foot of the list. */
export const addNote = (game: Game, text: string): Game => ({
  ...game,
  notes: [...game.notes, { id: newId(), text }],
});

export const editNote = (game: Game, noteId: string, text: string): Game => ({
  ...game,
  notes: game.notes.map((note) => (note.id === noteId ? { ...note, text } : note)),
});

export const removeNote = (game: Game, noteId: string): Game => ({
  ...game,
  notes: game.notes.filter((note) => note.id !== noteId),
});

export const setNight = (game: Game, night: Night): Game => ({ ...game, night });

export const setGrimShown = (game: Game, grimShown: boolean): Game => ({ ...game, grimShown });

/**
 * What a token in the bag is filed under: its character, and `@` and an alignment after it when
 * it is to be dealt as other than the character's own.
 */
export const bagKey = (character: string, alignment: Alignment | null = null): string =>
  alignment ? `${character}@${alignment}` : character;

export const fromBagKey = (key: string): { character: string; alignment: Alignment | null } => {
  const [character = key, alignment] = key.split('@');
  return { character, alignment: reviveAlignment(alignment) };
};

/** How many of one token (see `bagKey`) are in the bag; nought takes it out. */
export const setBagCount = (game: Game, key: string, count: number): Game => {
  const bag = { ...game.bag };
  if (count > 0) bag[key] = Math.floor(count);
  else delete bag[key];
  return { ...game, bag };
};

export const toggleBag = (game: Game, key: string): Game => setBagCount(game, key, game.bag[key] ? 0 : 1);

/** How many of a character are in the bag, whatever alignment each is to be dealt as. */
export const bagHolds = (game: Game, character: string): number =>
  Object.entries(game.bag).reduce((sum, [key, n]) => sum + (fromBagKey(key).character === character ? n : 0), 0);

/** Takes every token of a character out of the bag. */
export const dropFromBag = (game: Game, character: string): Game => ({
  ...game,
  bag: Object.fromEntries(Object.entries(game.bag).filter(([key]) => fromBagKey(key).character !== character)),
});

export const clearBag = (game: Game): Game => ({ ...game, bag: {} });

export const bagSize = (game: Game): number => Object.values(game.bag).reduce((sum, n) => sum + n, 0);

/** The seats a character is dealt to: every one that is not holding a character of a `seated` type. */
export const playerSeats = (game: Game, pack: Rulepack, lookup: Lookup): Seat[] =>
  game.seats.filter((seat) => !hasRole(pack, lookup(seat.character)?.team, 'seated'));

export const shuffled = <T>(items: readonly T[], rng: Rng = Math.random): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

/**
 * A bag drawn at random for the table as it stands: the pack's count of each type for the number
 * of players, from this script. It does not read abilities, so a character that changes the
 * setup is left for the Storyteller to account for. Null when the pack has no setup table, the
 * table is too small to set up or the script has too few of a type.
 */
export const randomBag = (
  game: Game,
  pack: Rulepack,
  script: ParsedScript,
  lookup: Lookup,
  rng: Rng = Math.random,
): Game | null => {
  const counts = setupCounts(pack, playerSeats(game, pack, lookup).length);
  if (!counts) return null;
  const bag: Record<string, number> = {};
  for (const team of dealtTypes(pack)) {
    const wanted = counts[team] ?? 0;
    const pool = script.characters.filter((c) => c.team === team);
    if (pool.length < wanted) return null;
    for (const character of shuffled(pool, rng).slice(0, wanted)) bag[character.id] = 1;
  }
  return { ...game, bag };
};

/** How many of each dealt type the bag holds. */
export const bagCounts = (game: Game, pack: Rulepack, lookup: Lookup): Record<string, number> => {
  const counts: Record<string, number> = Object.fromEntries(dealtTypes(pack).map((team) => [team, 0]));
  for (const [key, n] of Object.entries(game.bag)) {
    const team = lookup(fromBagKey(key).character)?.team;
    if (team !== undefined && team in counts) counts[team] = (counts[team] ?? 0) + n;
  }
  return counts;
};

/**
 * Deals the bag onto the player seats at random, one token each. A seat holding a character of a
 * `seated` type is passed over. With fewer tokens than seats the last seats dealt to are left empty, and spare
 * tokens stay in the bag undealt. A dealt seat takes the alignment its token was put in the bag
 * with, which for most is none: the character's own.
 */
export const deal = (game: Game, pack: Rulepack, lookup: Lookup, rng: Rng = Math.random): Game => {
  const tokens = shuffled(
    Object.entries(game.bag).flatMap(([key, n]) => Array.from({ length: n }, () => fromBagKey(key))),
    rng,
  );
  const players = new Set(playerSeats(game, pack, lookup).map((seat) => seat.id));
  let next = 0;
  return {
    ...game,
    // A reveal was of the tokens before these.
    reveal: null,
    seats: game.seats.map((seat) => {
      if (!players.has(seat.id)) return seat;
      const token = tokens[next++];
      return { ...seat, character: token?.character ?? null, alignment: token?.alignment ?? null };
    }),
  };
};

/**
 * Back to an undealt table: the seats and their names stay, and everything a game put on them
 * goes, with the bluffs and the bag. The script, the extras and the notes are not the table's.
 */
export function clearTable(game: Game): Game {
  return clearedTable(game);
}

const clearedTable = (game: Game): Game => ({
  ...game,
  seats: game.seats.map((seat) => ({
    ...seat,
    character: null,
    alignment: null,
    dead: false,
    voteUsed: false,
    reminders: [],
  })),
  bluffs: [],
  bag: {},
  night: 'first',
  reveal: null,
});

export type Tally = { players: number; travellers: number; alive: number; votes: number; majority: number };

/** The numbers in the middle of the town square. A dead player votes once more; half the living, rounded up, executes. */
export const tally = (game: Game, pack: Rulepack, lookup: Lookup): Tally => {
  const travellers = game.seats.filter((seat) => hasRole(pack, lookup(seat.character)?.team, 'seated')).length;
  const alive = game.seats.filter((seat) => !seat.dead).length;
  return {
    players: game.seats.length - travellers,
    travellers,
    alive,
    votes: game.seats.filter((seat) => !seat.dead || !seat.voteUsed).length,
    majority: Math.ceil(alive / 2),
  };
};

/** A game read back from a file or from storage, with anything missing filled in; null if it is not a game. */
export const reviveGame = (raw: unknown): Game | null => {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Partial<Game>;
  if (typeof record.id !== 'string' || !Array.isArray(record.seats)) return null;
  // A game from before there were rulepacks names none, and is a game of the one there was.
  // One made before any pack was chosen says so with an empty id, and still has none.
  const pack =
    typeof record.pack === 'string' && (record.pack === '' || /^[a-z0-9][a-z0-9_-]{0,31}$/.test(record.pack))
      ? record.pack
      : LEGACY_PACK;
  const base = newGame(typeof record.name === 'string' ? record.name : 'Imported game', { id: pack, scripts: [] });
  const script: ScriptChoice =
    record.script?.kind === 'custom' && Array.isArray(record.script.raw)
      ? { kind: 'custom', raw: record.script.raw, source: String(record.script.source ?? '') }
      : record.script?.kind === 'edition' && typeof record.script.edition === 'string'
        ? { kind: 'edition', edition: record.script.edition }
        : base.script;
  const bluffs: unknown[] = Array.isArray(record.bluffs) ? record.bluffs.slice(0, MAX_BLUFFS) : [];
  return {
    ...base,
    id: record.id,
    createdAt: typeof record.createdAt === 'number' ? record.createdAt : base.createdAt,
    updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : base.updatedAt,
    script,
    seats: record.seats
      .filter((seat): seat is Seat => !!seat && typeof seat === 'object')
      .map((seat) => ({
        ...newSeat(),
        ...(typeof seat.id === 'string' ? { id: seat.id } : {}),
        name: typeof seat.name === 'string' ? seat.name : '',
        pronouns: typeof seat.pronouns === 'string' ? seat.pronouns : '',
        character: typeof seat.character === 'string' ? seat.character : null,
        alignment: reviveAlignment(seat.alignment),
        dead: seat.dead === true,
        voteUsed: seat.voteUsed === true,
        reminders: Array.isArray(seat.reminders)
          ? seat.reminders
              .filter((r): r is Reminder => !!r && typeof r === 'object' && typeof r.text === 'string')
              .map((r) => ({
                id: typeof r.id === 'string' ? r.id : newId(),
                character: r.character ?? null,
                text: r.text,
              }))
          : [],
      })),
    npcs: Array.isArray(record.npcs) ? record.npcs.filter((id): id is string => typeof id === 'string') : [],
    bluffs: bluffs.map((bluff): string | null => (typeof bluff === 'string' ? bluff : null)),
    bag:
      record.bag && typeof record.bag === 'object'
        ? Object.fromEntries(Object.entries(record.bag).filter(([, n]) => typeof n === 'number' && n > 0))
        : {},
    notes: Array.isArray(record.notes)
      ? record.notes
          .filter((note): note is Note => !!note && typeof note === 'object' && typeof note.text === 'string')
          .map((note) => ({ id: typeof note.id === 'string' ? note.id : newId(), text: note.text }))
      : [],
    background: reviveBackground(record.background),
    night: record.night === 'other' ? 'other' : 'first',
    grimShown: record.grimShown !== false,
    reveal: reviveReveal(record.reveal),
  };
};
