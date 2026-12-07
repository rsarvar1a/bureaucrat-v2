import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { listSeating } from '../../../../drizzle/seating';
import { HYDRA, seatCalled, seatCalledPlain, seatPersona, showFor, speaksAsSeat, type Called } from './rules';

/**
 * The game's hydras by the participant each one's record is kept on, its
 * lead (every held seat, where splits are hidden: `speaksAsSeat`), and how the town is to be told of them: `show` is `mask` in a game
 * that hides its splits, where a hydra is written by name alone.
 */
export type Hydras = Map<string, Called> & { show: 'names' | 'mask' };

export const hydrasOf = async (gameId: string): Promise<Hydras> => {
  const [seating, settings] = await Promise.all([listSeating(gameId), getOrCreateGameSettings(gameId)]);
  const hydras = new Map(
    seating
      .filter((row) => row.seat.player !== null && speaksAsSeat(row.heads.length > 0, settings.hydraSplits))
      .map((row) => [
        row.seat.player!,
        {
          nickname: row.seat.nickname ?? (row.heads.length > 0 ? null : seatPersona(row.seat.seat)),
          lead: row.member,
          heads: row.heads.map((head) => head.member),
        },
      ]),
  );
  return Object.assign(hydras, { show: showFor(settings.hydraSplits, false) });
};

/** Every head of every hydra, for a `namer` to look up beside the participants themselves; none while they are masked. */
export const hydraMembers = (hydras: Hydras): bigint[] =>
  hydras.show === 'mask'
    ? []
    : [...hydras.values()].flatMap((hydra) => [...(hydra.lead === null ? [] : [hydra.lead]), ...hydra.heads]);

type Named = { id: string; member: bigint };

/** A participant where they act for a seat (a whisper, a card): the hydra they lead, or themselves. */
export const participantCalled = (hydras: Hydras, participant: Named, name: (member: bigint) => string): string => {
  const hydra = hydras.get(participant.id);
  return hydra ? seatCalled(hydra, name, hydras.show) : name(participant.member);
};

export const participantCalledPlain = (
  hydras: Hydras,
  participant: Named,
  name: (member: bigint) => string,
): string => {
  const hydra = hydras.get(participant.id);
  if (!hydra) return name(participant.member);
  return hydras.show === 'mask' ? (hydra.nickname ?? HYDRA) : seatCalledPlain(hydra, name);
};
