import type { NominationRow } from '../../../../drizzle/nominations';
import type { BallotEntry } from '../../../../drizzle/votes';
import { statusOf, tally } from '../nominations/rules';
import type { NominationMark } from './marks';

/** A nomination with every hand: what is said aloud of each vote, never what was written for the Storytellers. */
export const nominationShown = (nomination: NominationRow, ballot: BallotEntry[]): NominationMark => {
  const votes = ballot.map((line) => line.vote);
  return {
    nomination: nomination.id,
    kind: nomination.kind,
    plaintiff: nomination.plaintiff,
    defendant: nomination.defendant,
    accusation: nomination.accusation,
    defense: nomination.defense,
    required: nomination.required,
    status: statusOf(votes, nomination.required, nomination.finalizedAt !== null),
    tally: tally(votes),
    block: nomination.block,
    votes: ballot.map(({ vote, seat }) => ({
      seat: seat.id,
      public: vote.public,
      locked: vote.locked,
      yes: vote.locked ? vote.yes : null,
      weight: vote.locked ? vote.weight : null,
    })),
  };
};
