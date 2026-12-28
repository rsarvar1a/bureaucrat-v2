// Reading the vocabulary of pack/ability.ts against a world: who a part speaks of, whether a
// condition holds, which character is meant. Everything here reads; nothing changes the world.

import type { Cause, FieldKind, Kind, Look, Opening, Test, What, Who } from '../pack/ability';
import { characterOf, typeOf, type Rulepack } from '../pack/types';
import type { Read } from './derive';
import { happened } from './record';
import {
  STORYTELLER,
  type Answer,
  type DeathCause,
  type Entry,
  type Instance,
  type Player,
  type Seen,
  type World,
} from './types';

const KINDS: FieldKind[] = ['droison', 'protected', 'mayPrevent', 'voteWeight', 'mayRegister', 'noAbility', 'mark'];

/** Something that happened in a round, which a trigger may be opened by. */
export type Occurrence = {
  kind: Opening['event'];
  /** Who died, was killed, was nominated or was chosen. */
  subject: string;
  /** Who nominated or chose, or holds the ability that killed. */
  actor?: string;
  cause?: DeathCause;
};
/** What a reading is made of: a world (often the copy a round judges on), and whose part is asking. */
export type Scope = {
  world: World;
  r: Read;
  pack: Rulepack;
  self?: Instance;
  /** The part that is asking, and the character the Storyteller selected for it (a grant's, a belief's). */
  part?: string;
  pick?: string | null;
  chosen?: Answer[];
  event?: Occurrence;
  it?: string;
  /** Inside a look back: the players of the line being read, as they were (D6). */
  was?: Record<string, Seen>;
  /**
   * Asked where a permission lets a player register otherwise than they are (G4): the Storyteller's
   * choice for this reading. Without it a player registers as they are.
   */
  registering?: (player: string, kind: Kind, truth: boolean) => boolean;
};

const playerOf = (s: Scope, id: string): Player | undefined => {
  const p = s.world.players.find((q) => q.id === id),
    was = s.was?.[id];
  return p && was ? { ...p, character: was.character, alignment: was.alignment, alive: was.alive } : p;
};
/** How a player is, or appears: the four aspects (G1). `type` is given only where it is not the character's own. */
type Looks = { character: string | null; alignment: string | null; alive: boolean; type?: string };
export const fits = (pack: Rulepack, p: Looks, kind: Kind): boolean =>
  (kind.type === undefined || (p.type ?? typeOf(pack, p.character)?.id) === kind.type) &&
  (kind.character === undefined ||
    (p.type === undefined ? p.character === kind.character : typeOf(pack, kind.character)?.id === p.type)) &&
  (kind.alignment === undefined || p.alignment === kind.alignment) &&
  (kind.alive === undefined || p.alive === kind.alive);
/** A player seen through one thing a permission lets them register as: its aspects over theirs, cohering (G5). */
const overlaid = (p: Looks, as: Kind): Looks => ({
  character: as.character ?? p.character,
  alignment: as.alignment ?? p.alignment,
  alive: as.alive ?? p.alive,
  type: as.character !== undefined ? undefined : (as.type ?? p.type),
});
/**
 * How a player registers to this reading (G2 to G4). One who must register as dead does. Where a
 * permission in force (now, or when the line being read was written) could change the answer, it is
 * the Storyteller's choice.
 */
const registers = (s: Scope, id: string, kind: Kind): boolean => {
  const p = playerOf(s, id);
  if (!p) return false;
  const was = s.was?.[id],
    fields = was ? [] : s.r.on(id, 'mayRegister'),
    seems = was ? !!was.seems : fields.some((f) => f.must),
    looks: Looks = seems ? { ...p, alive: false } : p,
    truth = fits(s.pack, looks, kind),
    may = was ? (was.may ?? []) : fields.filter((f) => !f.must).flatMap((f) => f.as ?? []);
  if (!s.registering || !may.some((as) => fits(s.pack, overlaid(looks, as), kind) !== truth)) return truth;
  return s.registering(id, kind, truth);
};

export const causeFits = (s: Scope, wanted: Cause, actual: DeathCause | undefined): boolean => {
  if (!actual) return false;
  if (wanted === 'execution' || wanted === 'exile') return actual.by === wanted;
  if (actual.by !== 'ability') return false;
  if (wanted === 'own') return actual.instance === s.self?.id;
  const ability = s.world.instances.find((x) => x.id === actual.instance)?.ability ?? null,
    character = characterOf(s.pack, ability),
    type = typeOf(s.pack, ability);
  return (
    !!character &&
    (wanted.ability.type === undefined || type?.id === wanted.ability.type) &&
    (wanted.ability.character === undefined || character.id === wanted.ability.character) &&
    (wanted.ability.alignment === undefined || type?.alignment === wanted.ability.alignment)
  );
};

const whomOf = (e: Entry): string | undefined => {
  switch (e.event) {
    case 'died':
    case 'survived':
    case 'executed':
      return e.who;
    case 'nominated':
    case 'closed':
      return e.whom;
    case 'chose':
      return e.player;
    case 'voted':
      return e.on;
    case 'called':
      return undefined;
  }
};
const byOf = (e: Entry): string | undefined =>
  e.event === 'died' || e.event === 'survived' ? undefined : (e.by ?? undefined);
/**
 * The lines of the record a look back is of, oldest first. The players in them are read as they
 * were when each was written (D6). A player who came to register as dead then is a death to it (K4).
 */
const looked = (s: Scope, look: Look): Entry[] =>
  happened(s.world, look.since).filter((e) => {
    const seemed = look.event === 'died' && e.event === 'survived' && e.seems === true;
    if (e.event !== look.event && !seemed) return false;
    const whom = whomOf(e),
      by = byOf(e),
      then = { ...s, was: e.was };
    if (e.event === 'chose' && look.part !== undefined && (e.part !== look.part || e.instance !== s.self?.id))
      return false;
    if (
      look.cause !== undefined &&
      !((e.event === 'died' || e.event === 'survived') && causeFits(s, look.cause, e.cause))
    )
      return false;
    if (look.whom !== undefined && !(whom !== undefined && holds({ ...then, it: whom }, look.whom))) return false;
    if (look.by !== undefined && !(by !== undefined && holds({ ...then, it: by }, look.by))) return false;
    return true;
  });

/**
 * The live fields of a name that the asking ability reads as its own: its instance's, and those of the
 * rest of a compound ability (A13), which is an instance with the delegates made of it.
 */
const named = (s: Scope, name: string): World['fields'] => {
  const self = s.self;
  if (!self) return [];
  const root = self.delegate !== undefined && self.source ? self.source : self.id,
    mine = s.world.instances
      .filter((x) => x.id === root || (x.source === root && x.delegate !== undefined))
      .map((x) => x.id);
  return s.world.fields.filter((f) => f.source !== null && mine.includes(f.source) && f.name === name && s.r.live(f));
};

export const whatOf = (s: Scope, what: What): string | null => {
  if (what === 'chosen') return s.chosen?.find((answer) => answer?.character)?.character ?? null;
  if ('chosen' in what) return s.chosen?.[what.chosen]?.character ?? null;
  if ('character' in what) return what.character;
  if ('noted' in what) return named(s, what.noted).findLast((f) => f.notes !== undefined)?.notes ?? null;
  if ('named' in what) {
    const last = s.world.record.findLast(
      (e) => e.event === 'chose' && e.instance === s.self?.id && e.part === what.named && e.character !== undefined,
    );
    return last?.event === 'chose' ? (last.character ?? null) : null;
  }
  if ('first' in what) {
    for (const one of what.first) {
      const character = whatOf(s, one);
      if (character !== null) return character;
    }
    return null;
  }
  if ('if' in what) return holds(s, what.if) ? whatOf(s, what.what) : null;
  if ('of' in what) return playerOf(s, whoOf(s, what.of)[0] ?? '')?.character ?? null;
  // One of the Storyteller's choosing: the selection given with the part.
  return s.pick ?? null;
};

export const whoOf = (s: Scope, who: Who): string[] => {
  const one = (id: string | undefined): string[] => (id !== undefined && playerOf(s, id) ? [id] : []);
  switch (who) {
    case 'holder':
      return one(s.self?.holder);
    case 'it':
      return one(s.it);
    case 'chosen':
      return one(s.chosen?.find((answer) => answer?.player)?.player);
    case 'subject':
      return one(s.event?.subject);
    case 'actor':
      return one(s.event?.actor);
  }
  if ('chosen' in who) return one(s.chosen?.[who.chosen]?.player);
  if ('marked' in who) return [...new Set(named(s, who.marked).flatMap((f) => s.r.targets(f)))];
  if ('picked' in who) {
    const last = s.world.record.findLast(
      (e) => e.event === 'chose' && e.instance === s.self?.id && e.part === who.picked && e.player !== undefined,
    );
    return one(last?.event === 'chose' ? last.player : undefined);
  }
  if ('holding' in who) {
    const character = whatOf(s, who.holding);
    return character === null ? [] : s.world.players.filter((p) => p.character === character).map((p) => p.id);
  }
  if ('last' in who) {
    const last = looked(s, who.last).at(-1);
    return one(last && whomOf(last));
  }
  if ('each' in who) return s.world.players.filter((p) => holds({ ...s, it: p.id }, who.each)).map((p) => p.id);
  const seats = s.world.players,
    found: string[] = [];
  for (const id of whoOf(s, who.neighbours.of)) {
    const at = seats.findIndex((p) => p.id === id);
    for (const way of [1, -1])
      for (let step = 1; step < seats.length; step += 1) {
        const q = seats[(at + way * step + seats.length * step) % seats.length]!;
        if (q.id === id) break;
        if (who.neighbours.where === undefined || holds({ ...s, it: q.id }, who.neighbours.where)) {
          if (!found.includes(q.id)) found.push(q.id);
          break;
        }
      }
  }
  return found;
};

/** A test of nobody is false. */
export function holds(s: Scope, test: Test): boolean {
  if ('all' in test) return test.all.every((t) => holds(s, t));
  if ('any' in test) return test.any.some((t) => holds(s, t));
  if ('not' in test) return !holds(s, test.not);
  if ('is' in test) {
    const of = whoOf(s, test.of ?? 'it');
    return of.length > 0 && of.every((id) => fits(s.pack, playerOf(s, id)!, test.is));
  }
  if ('registers' in test) {
    const of = whoOf(s, test.of ?? 'it');
    return of.length > 0 && of.every((id) => registers(s, id, test.registers));
  }
  if ('same' in test) {
    const a = whoOf(s, test.same[0]),
      b = whoOf(s, test.same[1]);
    return a.length > 0 && a.every((id) => b.includes(id));
  }
  if ('droisoned' in test) {
    const of = whoOf(s, test.droisoned);
    return of.length > 0 && of.every((id) => s.r.droisoners(id).length > 0);
  }
  if ('held' in test)
    return s.world.instances.some(
      (x) => !x.gone && x.holder === STORYTELLER && x.jinx === undefined && x.ability === test.held,
    );
  if ('declined' in test) {
    // The calls before this occasion: the one being made now is not its own "last choice".
    const now = s.world.clock,
      mine = s.world.record.filter(
        (e) =>
          (e.event === 'called' || e.event === 'chose') &&
          e.instance === s.self?.id &&
          !(e.clock.phase === now.phase && e.clock.n === now.n),
      ),
      last = mine.at(-1);
    return last?.event === 'called' && last.part === test.declined;
  }
  if ('names' in test) return whatOf(s, test.names) === test.as;
  if ('under' in test) {
    const of = whoOf(s, test.of ?? 'it'),
      { character, kind, name } = test.under;
    return (
      of.length > 0 &&
      of.every((id) =>
        (kind === undefined ? KINDS : [kind]).some((one) =>
          s.r
            .on(id, one)
            .some(
              (f) =>
                (name === undefined || f.name === name) &&
                (character === undefined ||
                  s.world.instances.some((x) => x.id === f.source && x.jinx === undefined && x.ability === character)),
            ),
        ),
      )
    );
  }
  if ('count' in test) {
    const n = s.world.players.filter((p) => holds({ ...s, it: p.id }, test.count)).length;
    return (test.min === undefined || n >= test.min) && (test.max === undefined || n <= test.max);
  }
  if ('recorded' in test) return looked(s, test.recorded).length > 0;
  if ('phase' in test) return s.world.clock.phase === test.phase;
  if ('days' in test) {
    // The days that have begun since the ability was made; by night, the day just ended is the last of them.
    // A14: what the Storyteller holds counts the game's days, whenever it came to the table.
    const made = s.self?.holder === STORYTELLER ? undefined : s.self?.made,
      now = s.world.clock,
      today = now.phase === 'night' ? now.n - 1 : now.n,
      before = !made || made.phase === 'setup' ? 0 : made.phase === 'night' ? made.n - 1 : made.n;
    return today - before === test.days;
  }
  // Madness is the Storyteller's to judge (D9): using a permission that turns on it is that judgement.
  return false;
}

/** Whether an event opens a trigger: read on the copy of the round the event is in (P10). */
export const opens = (s: Scope, on: Opening, event: Occurrence): boolean => {
  if (on.event !== event.kind) return false;
  const scope = { ...s, event };
  switch (on.event) {
    case 'dies':
    case 'killed':
      return (
        holds({ ...scope, it: event.subject }, on.whom) &&
        (on.cause === undefined || causeFits(s, on.cause, event.cause))
      );
    case 'nominates':
      return (
        (on.by === undefined || (event.actor !== undefined && holds({ ...scope, it: event.actor }, on.by))) &&
        (on.whom === undefined || holds({ ...scope, it: event.subject }, on.whom))
      );
    case 'chooses':
      return (
        holds({ ...scope, it: event.subject }, on.whom) &&
        !(on.first && happened(s.world, 'tonight').some((e) => e.event === 'chose' && e.player === event.subject))
      );
    case 'learnsDead':
      return event.subject === s.self?.holder;
  }
};
