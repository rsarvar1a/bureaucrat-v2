// The night as its sheet steps it (theory section 16): the entries of tonight's order that someone at
// the table has, in order, and what each is: a call, or only a reminder of what a trigger did in the
// tick of its event. The order is the pack's data, or a script's own; nothing here changes the world.

import { characterOf, type Rulepack } from '../pack/types';
import { reading } from './derive';
import { firstNightOf, hasPassed, nightsOf, owing, partsOf, pickOf, placed } from './step';
import type { World } from './types';

export type SheetEntry = {
  character: string;
  instance: string;
  holder: string;
  /** S2: a scheduled occasion judged here, or a reminder of a trigger, where nothing happens. */
  kind: 'call' | 'reminder';
  /** The parts that come up here tonight. None for a call that is only a telling, which the engine does not keep. */
  parts: string[];
  /** A part of it has run tonight (P1: an occasion is met once). */
  done: boolean;
  /** Nothing of it was called and a place after it has been: its place has passed (S5). */
  passed: boolean;
  /** It is what the night owes next (S5): nothing after it is called until it has been. */
  next: boolean;
  /** Its ability is not called: a husk, or held down from afar (A6). */
  presents: boolean;
  /** The instance is a delegate of the character's ability (A13): what it places is placed here. */
  delegate?: string;
};

/** Which night the sheet is for: the one in progress, else the one to come. */
export const nightOf = (world: World): number => (world.clock.phase === 'night' ? world.clock.n : world.clock.n + 1);

export const sheetOf = (world: World, pack: Rulepack, order?: string[]): SheetEntry[] => {
  const night = nightOf(world),
    first = night <= 1,
    r = reading(world),
    owed = owing(world, pack),
    seat = (id: string) => world.players.findIndex((p) => p.id === id),
    tonight =
      world.clock.phase === 'night' ? world.record.filter((e) => e.clock.phase === 'night' && e.clock.n === night) : [];
  return (order ?? (first ? pack.night?.first : pack.night?.other) ?? []).flatMap((character) =>
    world.instances
      .filter((x) => x.ability === character && r.instantiated(x.id))
      .sort((a, b) => seat(a.holder) - seat(b.holder))
      .flatMap((x): SheetEntry[] => {
        const all = partsOf(pack, x),
          ran = (part: string) => tonight.some((e) => e.event === 'called' && e.instance === x.id && e.part === part),
          parts = all.filter(
            (part) =>
              // A call, or what may be done only at night (S5). "Each night*" is every night but the
              // first; "on your 1st night" is the instance's own first.
              (placed(part) &&
                (nightsOf(part) === undefined || (nightsOf(part) === 'later' ? !first : night === firstNightOf(x)))) ||
              // S4: what an ability made at setup does on being made comes up at its entry on the first
              // night. A choice is owed here, on any night, only until it is made: one made while the
              // table was laid (the Lleech's host, R67) is not asked for again.
              (part.when.kind === 'creation' &&
                (ran(part.id) ||
                  ((part.choose?.length ?? 0) > 0 || pickOf(part) !== undefined
                    ? !x.met?.includes(part.id)
                    : first && (x.made === undefined || x.made.phase === 'setup')))),
          ),
          entry = x.delegate === undefined ? characterOf(pack, character)?.nightEntry : undefined,
          // S2: with nothing to come up, a place is a reminder where a trigger does the ability's work,
          // and otherwise a call all the same: a telling, which the engine does not keep.
          bare = all.some((part) => part.when.kind === 'trigger') ? 'reminder' : 'call';
        // A delegate has a place only while something of its own comes up there.
        if (x.delegate !== undefined && parts.length === 0) return [];
        return [
          {
            character,
            instance: x.id,
            holder: x.holder,
            kind: parts.length > 0 ? 'call' : (entry ?? bare),
            parts: parts.map((part) => part.id),
            done: tonight.some((e) => e.event === 'called' && e.instance === x.id),
            passed:
              !tonight.some((e) => e.event === 'called' && e.instance === x.id) &&
              parts.length > 0 &&
              parts.every((part) => hasPassed(world, pack, x, part)),
            next: owed.some((one) => one.x.id === x.id && one.at === owed[0]?.at),
            presents: r.presents(x.id),
            ...(x.delegate === undefined ? {} : { delegate: x.delegate }),
          },
        ];
      }),
  );
};
