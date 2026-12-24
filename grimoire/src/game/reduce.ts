import { MAX_PLAYERS, setupCounts } from '@clocktower/setup';
import type { ParsedScript } from '@clocktower/parse';
import { newId } from './ids';
import { CORE_TEAMS, isCore, type Lookup } from './script';
import type { Alignment, Bluffs, Game, Night, Reminder, ScriptChoice, Seat } from './types';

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

export const newGame = (name: string, now = Date.now()): Game => ({
  id: newId(),
  name,
  createdAt: now,
  updatedAt: now,
  script: { kind: 'edition', edition: 'tb' },
  seats: [],
  npcs: [],
  bluffs: [null, null, null],
  bag: {},
  night: 'first',
  grimShown: true,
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

/** A new script empties the bag and the bluffs, which were chosen from the old one; the seats keep their tokens. */
export const setScript = (game: Game, script: ScriptChoice): Game => ({
  ...game,
  script,
  bag: {},
  bluffs: [null, null, null],
});

export const toggleNpc = (game: Game, id: string): Game => ({
  ...game,
  npcs: game.npcs.includes(id) ? game.npcs.filter((npc) => npc !== id) : [...game.npcs, id],
});

export const setBluff = (game: Game, index: number, character: string | null): Game => {
  if (index < 0 || index > 2) return game;
  const bluffs = [...game.bluffs] as Bluffs;
  bluffs[index] = character;
  return { ...game, bluffs };
};

export const setNight = (game: Game, night: Night): Game => ({ ...game, night });

export const setGrimShown = (game: Game, grimShown: boolean): Game => ({ ...game, grimShown });

/** How many of one character are in the bag; nought takes it out. */
export const setBagCount = (game: Game, character: string, count: number): Game => {
  const bag = { ...game.bag };
  if (count > 0) bag[character] = Math.floor(count);
  else delete bag[character];
  return { ...game, bag };
};

export const toggleBag = (game: Game, character: string): Game =>
  setBagCount(game, character, game.bag[character] ? 0 : 1);

export const clearBag = (game: Game): Game => ({ ...game, bag: {} });

export const bagSize = (game: Game): number => Object.values(game.bag).reduce((sum, n) => sum + n, 0);

/** The seats a character is dealt to: every one that is not holding a Traveller. */
export const playerSeats = (game: Game, lookup: Lookup): Seat[] =>
  game.seats.filter((seat) => lookup(seat.character)?.team !== 'traveler');

export const shuffled = <T>(items: readonly T[], rng: Rng = Math.random): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

/**
 * A bag drawn at random for the table as it stands: the standard count of each team for the
 * number of players, from this script. It does not read abilities, so a character that changes
 * the setup (a Baron) is left for the Storyteller to account for. Null when the table is too
 * small to set up or the script has too few of a team.
 */
export const randomBag = (game: Game, script: ParsedScript, lookup: Lookup, rng: Rng = Math.random): Game | null => {
  const counts = setupCounts(Math.min(playerSeats(game, lookup).length, MAX_PLAYERS));
  if (!counts) return null;
  const bag: Record<string, number> = {};
  for (const team of CORE_TEAMS) {
    const pool = script.characters.filter((c) => c.team === team);
    if (pool.length < counts[team]) return null;
    for (const character of shuffled(pool, rng).slice(0, counts[team])) bag[character.id] = 1;
  }
  return { ...game, bag };
};

/** How many of each team the bag holds. */
export const bagCounts = (game: Game, lookup: Lookup): Record<(typeof CORE_TEAMS)[number], number> => {
  const counts = { townsfolk: 0, outsider: 0, minion: 0, demon: 0 };
  for (const [id, n] of Object.entries(game.bag)) {
    const team = lookup(id)?.team;
    if (team && isCore(team)) counts[team] += n;
  }
  return counts;
};

/**
 * Deals the bag onto the player seats at random, one token each. A seat holding a Traveller is
 * passed over. With fewer tokens than seats the last seats dealt to are left empty, and spare
 * tokens stay in the bag undealt. A dealt seat starts again as its character's own alignment.
 */
export const deal = (game: Game, lookup: Lookup, rng: Rng = Math.random): Game => {
  const tokens = shuffled(
    Object.entries(game.bag).flatMap(([id, n]) => Array.from({ length: n }, () => id)),
    rng,
  );
  const players = new Set(playerSeats(game, lookup).map((seat) => seat.id));
  let next = 0;
  return {
    ...game,
    seats: game.seats.map((seat) =>
      players.has(seat.id) ? { ...seat, character: tokens[next++] ?? null, alignment: null } : seat,
    ),
  };
};

/** Back to an undealt table: the seats and their names stay, everything a game put on them goes. */
export const clearTable = (game: Game): Game => ({
  ...game,
  seats: game.seats.map((seat) => ({
    ...seat,
    character: null,
    alignment: null,
    dead: false,
    voteUsed: false,
    reminders: [],
  })),
  bluffs: [null, null, null],
  night: 'first',
});

export type Tally = { players: number; travellers: number; alive: number; votes: number; majority: number };

/** The numbers in the middle of the town square. A dead player votes once more; half the living, rounded up, executes. */
export const tally = (game: Game, lookup: Lookup): Tally => {
  const travellers = game.seats.filter((seat) => lookup(seat.character)?.team === 'traveler').length;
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
  const base = newGame(typeof record.name === 'string' ? record.name : 'Imported game');
  const script: ScriptChoice =
    record.script?.kind === 'custom' && Array.isArray(record.script.raw)
      ? { kind: 'custom', raw: record.script.raw, source: String(record.script.source ?? '') }
      : record.script?.kind === 'edition' && ['tb', 'bmr', 'snv'].includes(record.script.edition)
        ? { kind: 'edition', edition: record.script.edition }
        : base.script;
  const bluffs = Array.isArray(record.bluffs) ? record.bluffs : [];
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
        alignment: seat.alignment === 'good' || seat.alignment === 'evil' ? seat.alignment : null,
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
    bluffs: [0, 1, 2].map((i) => (typeof bluffs[i] === 'string' ? bluffs[i] : null)) as Bluffs,
    bag:
      record.bag && typeof record.bag === 'object'
        ? Object.fromEntries(Object.entries(record.bag).filter(([, n]) => typeof n === 'number' && n > 0))
        : {},
    night: record.night === 'other' ? 'other' : 'first',
    grimShown: record.grimShown !== false,
  };
};
