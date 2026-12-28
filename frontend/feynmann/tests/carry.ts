// Playing out what a table owes, for the families of scenarios that hold every character to one thing:
// the table round the character has its night to play too, and a night is stepped place by place
// with none passed over (S5). Each place is a step in the tree, as any other; the choices are the
// first the ability's words allow, among the names preferred where any are given.

import { answerAt, offersOf, roomAt, type Places } from '../src/engine/offer';
import { owesOnMaking, owing } from '../src/engine/step';
import type { Answer, Answers, Instance } from '../src/engine/types';
import type { Part } from '../src/pack/ability';
import { CLOCKTOWER, type Table } from './clocktower';

const EVERY = CLOCKTOWER.characters.map((c) => c.id);

/** The first each place may be of, given the places before it: a choice that may be declined is made too. */
export const firstOf = (t: Table, places: Places, prefer: string[] = []): Answer[] => {
  const picked: string[] = [],
    rank = (id: string) => {
      const at = prefer.indexOf(t.world.players.find((p) => p.id === id)?.name ?? '');
      return at < 0 ? prefer.length : at;
    };
  places.slots.forEach((slot, n) => {
    const room =
      slot.choice.of === 'player'
        ? [...roomAt(t.world, CLOCKTOWER, places, picked, n)].sort((a, b) => rank(a) - rank(b))
        : slot.characters;
    picked[n] = room[0] ?? '';
  });
  return places.slots.map((slot, n) => answerAt(slot, picked[n]));
};

export type Carried = {
  /** Players to choose before any other, by name. */
  prefer?: string[];
  /** A choice that may be declined is declined. */
  decline?: boolean;
  /** Stop before this place on tonight's sheet (`Table.spot`). */
  before?: number;
};

/** The calls of one place, as the one step they are (S1). */
export const place = (t: Table, group: { x: Instance; part: Part }[], how: Carried = {}): Table => {
  const answers: Answers = {},
    calls = group.map(({ x, part }) => {
      const offer = offersOf(t.world, CLOCKTOWER, x, EVERY).find((one) => one.part.id === part.id),
        declined = how.decline && part.choose?.[0]?.optional;
      if (offer && offer.options.length > 0) answers[x.id + '/' + part.id + '/either'] = 0;
      return { instance: x.id, part: part.id, choices: offer && !declined ? firstOf(t, offer, how.prefer) : [] };
    }),
    [first, ...rest] = calls;
  if (!first) return t;
  return t.play({ type: 'run', ...first, ...(rest.length > 0 ? { with: rest } : {}), answers });
};

/** What abilities owe on being made, then tonight's places in order: to `before`, or to the end of the night. */
export const carry = (t: Table, how: Carried = {}): Table => {
  const stuck = (key: string, last: string | null) => {
    if (key === last) throw new Error('The table does not move on from ' + key + '.');
    return key;
  };
  let last: string | null = null;
  for (let n = 0; n < 60; n += 1) {
    const making = owesOnMaking(t.world, CLOCKTOWER);
    if (!making) break;
    last = stuck(making.x.id + '/' + making.part.id + '/' + t.world.tick, last);
    place(t, [making], how);
  }
  last = null;
  for (let n = 0; n < 200 && t.world.clock.phase === 'night'; n += 1) {
    const owed = owing(t.world, CLOCKTOWER),
      first = owed[0];
    if (!first || (how.before !== undefined && (first.at < 0 || first.at >= how.before))) break;
    last = stuck(first.x.id + '/' + first.part.id, last);
    place(t, first.at < 0 ? [first] : owed.filter((one) => one.at === first.at), how);
  }
  return t;
};
