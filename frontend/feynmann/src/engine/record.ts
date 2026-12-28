// Looking back at the record (theory D6): what has happened, and since when.

import { characterOf, type Rulepack } from '../pack/types';
import { STORYTELLER, type DeathCause, type Entry, type World } from './types';

export type Since = 'today' | 'tonight' | 'ever';

/**
 * The lines of the record that are of today, of tonight, or of any time. By night "today" is the
 * day that has just ended; the execution at the day's boundary is of that day (D4a), and so is an
 * execution an ability makes in the night that follows, with the death by it (D0, D4b).
 */
export const happened = (world: World, since: Since): Entry[] => {
  if (since === 'ever') return world.record;
  const { phase, n } = world.clock;
  if (since === 'tonight') return world.record.filter((e) => e.clock.phase === 'night' && e.clock.n === n);
  const day = phase === 'night' ? n - 1 : n;
  return world.record.filter(
    (e) =>
      ((e.clock.phase === 'day' || e.clock.phase === 'dusk') && e.clock.n === day) ||
      (phase === 'night' &&
        e.clock.phase === 'night' &&
        e.clock.n === n &&
        (e.event === 'executed' || ((e.event === 'died' || e.event === 'survived') && e.cause.by === 'execution'))),
  );
};

/** A line of the record in words. */
export const lineWords = (world: World, pack: Rulepack, e: Entry): string => {
  const name = (id: string | null | undefined) =>
      id === STORYTELLER ? 'the Storyteller' : (world.players.find((p) => p.id === id)?.name ?? '?'),
    ability = (id: string) => {
      const x = world.instances.find((i) => i.id === id);
      return x ? 'the ' + (characterOf(pack, x.ability)?.name ?? x.ability) + ' ability (' + name(x.holder) + ')' : '?';
    },
    cause = (c: DeathCause) =>
      c.by === 'ability' ? 'by ' + ability(c.instance) : c.by === 'execution' ? 'by execution' : 'put in by hand';
  switch (e.event) {
    case 'died':
      return name(e.who) + ' died, ' + cause(e.cause);
    case 'survived':
      return (
        name(e.who) + ' was killed ' + cause(e.cause) + ' and did not die' + (e.seems ? ', and registers as dead' : '')
      );
    case 'executed':
      return (
        name(e.who) +
        ' was executed' +
        (e.by ? ', nominated by ' + name(e.by) : '') +
        (e.day ? " (the day's execution)" : " (not the day's execution)")
      );
    case 'nominated':
      return name(e.by) + ' nominated ' + name(e.whom) + (e.again ? " (after the day's execution)" : '');
    case 'voted':
      return name(e.by) + ' voted on ' + name(e.on);
    case 'closed':
      return 'the vote on ' + name(e.whom) + ' closed: ' + e.tally + ' of ' + e.threshold + ' needed';
    case 'chose':
      return (
        ability(e.instance) +
        ' ' +
        e.part +
        ' chose ' +
        (e.player ? name(e.player) : e.character ? (characterOf(pack, e.character)?.name ?? e.character) : 'nothing')
      );
    case 'called':
      return ability(e.instance) + ' ' + e.part + ' came up';
  }
};
