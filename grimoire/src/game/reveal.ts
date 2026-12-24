import { reviveAlignment } from '../pack/rules';
import { newId } from './ids';
import type { Alignment, Game, Reminder, Reveal, RevealSeat, Seat } from './types';

/**
 * The reveal: the game's end, told on a table of its own. Every token starts face down and comes
 * up as the true one, and what is done to it (flipped, swapped for another, given reminders) is kept on
 * `Game.reveal` and never on the seats.
 */
const faceDown = (seat: Seat): RevealSeat => ({
  character: seat.character,
  alignment: seat.alignment,
  shown: false,
  reminders: [],
});

const fresh = (game: Game): Reveal => ({
  on: true,
  result: null,
  seats: Object.fromEntries(game.seats.map((seat) => [seat.id, faceDown(seat)])),
});

/** A seat as the reveal has it; one that sat down since the reveal began is its true self, face down. */
const faceOf = (reveal: Reveal, seat: Seat): RevealSeat => reveal.seats[seat.id] ?? faceDown(seat);

export const revealing = (game: Game): boolean => game.reveal?.on === true;

/** Shows the reveal: the one already begun, as it was left, or else a new one with every token down. */
export const enterReveal = (game: Game): Game => {
  if (!game.reveal) return { ...game, reveal: fresh(game) };
  return game.reveal.on ? game : { ...game, reveal: { ...game.reveal, on: true } };
};

/** Back to the game itself. The reveal is kept as it stands. */
export const leaveReveal = (game: Game): Game =>
  game.reveal?.on ? { ...game, reveal: { ...game.reveal, on: false } } : game;

/** Every token down again, as the game now has them, with no reminders and no result. */
export const restartReveal = (game: Game): Game => ({ ...game, reveal: fresh(game) });

/**
 * The reveal's table as a game: the seats with the reveal's tokens and reminders on them, and
 * nobody dead. Any change written for a game can be run against it (`onSurface`).
 */
export const surfaceOf = (game: Game): Game => {
  const reveal = game.reveal;
  if (!reveal) return game;
  return {
    ...game,
    seats: game.seats.map((seat) => {
      const face = faceOf(reveal, seat);
      return {
        ...seat,
        character: face.character,
        alignment: face.alignment,
        reminders: face.reminders,
        dead: false,
        voteUsed: false,
      };
    }),
  };
};

/** Runs a change against the reveal's table and keeps only what it did to tokens and reminders. */
export const onSurface = (game: Game, change: (surface: Game) => Game): Game => {
  const reveal = game.reveal;
  if (!reveal) return game;
  const before = surfaceOf(game);
  const after = change(before);
  if (after === before) return game;
  const changed = new Map(after.seats.map((seat) => [seat.id, seat]));
  const seats = Object.fromEntries(
    game.seats.map((seat) => {
      const now = changed.get(seat.id);
      const face = faceOf(reveal, seat);
      return [
        seat.id,
        now ? { ...face, character: now.character, alignment: now.alignment, reminders: now.reminders } : face,
      ];
    }),
  );
  return { ...game, reveal: { ...reveal, seats } };
};

/** The table the page is showing: the reveal's while it is on, else the game's own. */
export const tableOf = (game: Game): Game => (revealing(game) ? surfaceOf(game) : game);

/** A change aimed at whichever table the page is showing. */
export const onTable =
  (change: (game: Game) => Game) =>
  (game: Game): Game =>
    revealing(game) ? onSurface(game, change) : change(game);

export const isFaceUp = (game: Game, seatId: string): boolean => game.reveal?.seats[seatId]?.shown === true;

/** Turns a token over, or to the side asked for. */
export const flip = (game: Game, seatId: string, shown?: boolean): Game => {
  const reveal = game.reveal;
  const seat = game.seats.find((s) => s.id === seatId);
  if (!reveal || !seat) return game;
  const face = faceOf(reveal, seat);
  const next = shown ?? !face.shown;
  if (next === face.shown && reveal.seats[seatId]) return game;
  return { ...game, reveal: { ...reveal, seats: { ...reveal.seats, [seatId]: { ...face, shown: next } } } };
};

/**
 * What a press on a face-down token does: it comes up as the token the seat holds in the game
 * now, whatever the reveal had under it. To bring up something else, change it and turn it with `flip`.
 */
export const turnUp = (game: Game, seatId: string): Game => {
  const reveal = game.reveal;
  const seat = game.seats.find((s) => s.id === seatId);
  if (!reveal || !seat) return game;
  const face = faceOf(reveal, seat);
  if (face.shown) return game;
  const up = { ...face, character: seat.character, alignment: seat.alignment, shown: true };
  return { ...game, reveal: { ...reveal, seats: { ...reveal.seats, [seatId]: up } } };
};

/** Who is written in the middle as having won; null for nobody yet. */
export const setResult = (game: Game, result: Alignment | null): Game =>
  !game.reveal || game.reveal.result === result ? game : { ...game, reveal: { ...game.reveal, result } };

/**
 * Whether undo or redo may step from `now` to `other`. In the reveal it only steps through the
 * reveal: it never reaches back into the game behind it.
 */
export const maySteps = (now: Game, other: Game | undefined): boolean =>
  !!other && (!revealing(now) || revealing(other));

const side = (raw: unknown): Alignment | null => reviveAlignment(raw);

/** A reveal read back from storage; null for anything that is not one. */
export const reviveReveal = (raw: unknown): Reveal | null => {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as { on?: unknown; seats?: unknown; result?: unknown };
  if (!record.seats || typeof record.seats !== 'object') return null;
  const seats: Record<string, RevealSeat> = {};
  for (const [id, value] of Object.entries(record.seats as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const face = value as Partial<RevealSeat>;
    seats[id] = {
      character: typeof face.character === 'string' ? face.character : null,
      alignment: side(face.alignment),
      shown: face.shown === true,
      reminders: Array.isArray(face.reminders)
        ? face.reminders
            .filter((r): r is Reminder => !!r && typeof r === 'object' && typeof r.text === 'string')
            .map((r) => ({
              id: typeof r.id === 'string' ? r.id : newId(),
              character: typeof r.character === 'string' ? r.character : null,
              text: r.text,
            }))
        : [],
    };
  }
  return { on: record.on === true, seats, result: side(record.result) };
};
