import { defaultAlignment } from '../../../../frontend/shared/clocktower/alignment';
import { normalizeId, OFFICIAL, type Character } from '../../../../frontend/shared/clocktower/characters';
import {
  isGrimoireState,
  stateSeats,
  type GrimoireState,
  type StateScript,
} from '../../../../frontend/shared/clocktower/state';
import { liveRoleId, officialEdition, parseLiveGameState, type LiveParse } from './clocktower-live';
import type { SquareRow } from './published';

/**
 * The grimoire at bureaucrat.app and a game here, each as the other reads it. A state uploaded
 * is reduced to what a Discord seat can take (the same `LiveSeat` a clocktower.live upload
 * becomes, so matching and applying are shared); a game's seating goes out as a state the
 * grimoire loads. Pure: the views fetch and reply.
 */

/** Whether an upload could be a game state: the grimoire saves `.grimoire`, and either site's JSON is `.json`. */
export const isStateUpload = (file: { name: string; contentType: string | null }): boolean =>
  /\.(grimoire|json|txt)$/i.test(file.name) ||
  (file.contentType?.startsWith('application/json') ?? false) ||
  (file.contentType?.startsWith('text/plain') ?? false);

/**
 * An uploaded game state, read for its seats: the grimoire's own, or failing that one copied from
 * clocktower.live. A seat's alignment in the grimoire is an override already, which is what a
 * live seat's token is.
 */
export const parseGameState = (raw: unknown): LiveParse => {
  if (!isGrimoireState(raw)) {
    const live = parseLiveGameState(raw);
    return live.ok || (raw && typeof raw === 'object' && 'players' in raw)
      ? live
      : { ok: false, reason: 'it is neither a grimoire nor a clocktower.live game state.' };
  }
  const seats = stateSeats(raw);
  if (!seats) return { ok: false, reason: 'it has no seats.' };
  if (seats.length === 0) return { ok: false, reason: 'the grimoire has no seats.' };
  return {
    ok: true,
    seats: seats.map((seat, index) => ({
      name: seat.name.trim() || `Seat ${index + 1}`,
      role: seat.character ? normalizeId(seat.character) || null : null,
      dead: seat.dead,
      voteless: seat.dead && seat.voteUsed,
      token: seat.alignment,
    })),
  };
};

/** The script as the grimoire takes it: an edition when it is exactly one, else the JSON itself. */
export const stateScript = (script: unknown, characters: Character[] | null | undefined): StateScript => {
  const official = officialEdition(characters);
  if (official) return { kind: 'edition', edition: official };
  if (Array.isArray(script))
    return { kind: 'custom', raw: script.filter((entry) => entry !== null), source: 'Bureaucrat' };
  return { kind: 'edition', edition: 'tb' };
};

const teamOf = (id: string, characters: Character[] | null | undefined) =>
  characters?.find((c) => c.id === id)?.team ?? OFFICIAL[id]?.team ?? 'unknown';

/**
 * A game's seating as a grimoire state. `whole` is the Storytellers' view: every seat's true
 * role and alignment. Otherwise it is the town's: life states, and a role only for Travelers,
 * whose role is public. The alignment is written only where it is not the role's own.
 */
export const grimoireState = (
  name: string,
  rows: SquareRow[],
  nameOf: (row: SquareRow) => string,
  script: unknown,
  characters: Character[] | null | undefined,
  whole: boolean,
): GrimoireState => ({
  format: 'grimoire.state',
  version: 1,
  game: {
    name,
    script: stateScript(script, characters),
    seats: rows.map((row) => {
      const { seat } = row;
      const role = whole ? seat.trueRole : seat.traveler ? (seat.apparentRole ?? seat.trueRole) : null;
      const side = whole ? seat.trueAlignment : seat.traveler ? (seat.apparentAlignment ?? seat.trueAlignment) : null;
      const character = role ? (liveRoleId(role, characters) ?? (normalizeId(role) || null)) : null;
      const natural = character ? defaultAlignment(teamOf(character, characters)) : null;
      return {
        id: `seat-${seat.seat}`,
        name: nameOf(row),
        pronouns: '',
        character,
        alignment: character && side && side !== natural ? side : null,
        dead: seat.state !== 'alive',
        voteUsed: seat.state === 'spent',
        reminders: [],
      };
    }),
    npcs: [],
    bluffs: [null, null, null],
    bag: {},
    notes: [],
    night: 'first',
  },
});
