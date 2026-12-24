import type { Alignment } from './alignment';

/**
 * A game as the grimoire hands it over: the table and what goes with it, and nothing of where it
 * was kept. This is the contract between the grimoire, which makes and reads these, and the bot,
 * which makes one from a game's seating and reads one back onto it. It travels packed (`pack.ts`).
 */
export type StateReminder = { id: string; character: string | null; text: string };

/** `alignment` is an override: null is whatever the character's team says. A dead seat keeps one vote until `voteUsed`. */
export type StateSeat = {
  id: string;
  name: string;
  pronouns: string;
  character: string | null;
  alignment: Alignment | null;
  dead: boolean;
  voteUsed: boolean;
  reminders: StateReminder[];
};

/** A base edition by id, or a script as its JSON. */
export type StateScript =
  | { kind: 'edition'; edition: 'tb' | 'bmr' | 'snv' }
  | { kind: 'custom'; raw: unknown[]; source: string };

export type GrimoireState = {
  format: 'grimoire.state';
  version: 1;
  game: {
    name: string;
    script: StateScript;
    seats: StateSeat[];
    npcs: string[];
    bluffs: [string | null, string | null, string | null];
    bag: Record<string, number>;
    notes: { id: string; text: string }[];
    /** Only ever an address: a picture kept in one browser is too large to carry and is left behind. */
    background?: { kind: 'url'; url: string } | null;
    night: 'first' | 'other';
  };
};

export const isGrimoireState = (raw: unknown): raw is { format: 'grimoire.state'; game?: unknown } =>
  !!raw && typeof raw === 'object' && (raw as { format?: unknown }).format === 'grimoire.state';

/** What a seat says of whoever sits in it, read from a state that came from anywhere. */
export type SeatReading = Pick<StateSeat, 'name' | 'character' | 'alignment' | 'dead' | 'voteUsed'>;

/** The seats of a state, in order, each read leniently; null if it is not a state or has no list of seats. */
export const stateSeats = (raw: unknown): SeatReading[] | null => {
  if (!isGrimoireState(raw)) return null;
  const seats = (raw.game as { seats?: unknown } | null | undefined)?.seats;
  if (!Array.isArray(seats)) return null;
  return seats
    .filter((seat): seat is Record<string, unknown> => !!seat && typeof seat === 'object')
    .map((seat) => ({
      name: typeof seat['name'] === 'string' ? seat['name'] : '',
      character: typeof seat['character'] === 'string' && seat['character'] ? seat['character'] : null,
      alignment: seat['alignment'] === 'good' || seat['alignment'] === 'evil' ? seat['alignment'] : null,
      dead: seat['dead'] === true,
      voteUsed: seat['voteUsed'] === true,
    }));
};
