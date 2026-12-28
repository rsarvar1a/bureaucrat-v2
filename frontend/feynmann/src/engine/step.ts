// The inside of a step (theory E2). A step takes the settled state and one happening, and runs in
// rounds: a copy of the state is taken; what this round's events set off is judged on the copy, and
// kills are resolved on it; everything is applied together and the fields settled; what that set off
// is the next round. When a round sets nothing off the state is at rest: only then are standing
// clauses read and grants owed made (L46), and what they give is one more round. A step ends at rest
// with nothing given.

import type { Choice, Effect, Kind, Part, Side, Test, Who } from '../pack/ability';
import { characterOf, typeOf, type Character, type Rulepack } from '../pack/types';
import { read, reading, sweep, type Read } from './derive';
import { causeFits, fits, holds, opens, whatOf, whoOf, type Occurrence, type Scope } from './interp';
import {
  abilityName,
  become,
  died,
  field,
  instance,
  instanceName,
  jinxName,
  nameOf,
  record,
  refuse,
  revive,
  type Ctx,
} from './make';
import { settle } from './settle';
import {
  STORYTELLER,
  type Answer,
  type Answers,
  type DeathCause,
  type Field,
  type Instance,
  type Target,
  type World,
} from './types';

/**
 * An attempt on a life (K1), resolved on the copy of the round it falls in. `barred`: the occasions
 * that may not answer it, having produced it (K4).
 */
export type Hit = { player: string; cause: DeathCause; overrides?: boolean; barred?: string[] };
/** An effect waiting for its round, with what it was judged of. */
export type Due = { x: Instance; part: Part; effect: Effect; chosen: Answer[]; event?: Occurrence };
/** What one round has to apply, and the events it starts with. */
export type Wave = { hits: Hit[]; due: Due[]; events: Occurrence[] };
export const noWave = (): Wave => ({ hits: [], due: [], events: [] });
const empty = (wave: Wave) => wave.hits.length + wave.due.length + wave.events.length === 0;

/** The verbs that are run. One that is not says so in the log. */
export const RUNS: ReadonlySet<Effect['do']> = new Set([
  'field',
  'kill',
  'answer',
  'execute',
  'nominateAgain',
  'change',
  'turn',
  'gain',
  'grant',
  'believe',
  'revive',
  'restoreVote',
  'endFields',
  'lose',
  'win',
  'swapWin',
  'holdWin',
  'either',
  'when',
  'note',
]);

/** A part that does nothing while a test holds: the test is laid against its own condition (J3). */
const unless = (part: Part, test: Test): Part => {
  const not: Test = { not: test };
  return part.when.kind === 'rest'
    ? { ...part, when: { kind: 'rest', while: { all: [part.when.while, not] } } }
    : { ...part, if: part.if ? { all: [part.if, not] } : not };
};
const overlaid = new WeakMap<Rulepack, Map<string, Part[]>>();
/** The parts of a character's ability with what the pack's jinxes change in them laid over (J3). */
const laidOver = (pack: Rulepack, character: Character): Part[] => {
  const kept = overlaid.get(pack) ?? new Map<string, Part[]>();
  overlaid.set(pack, kept);
  const known = kept.get(character.id);
  if (known) return known;
  let parts = character.parts ?? [];
  for (const jinx of pack.jinxes ?? [])
    for (const change of jinx.alters ?? []) {
      if (change.character !== character.id) continue;
      const { instead } = change;
      if (change.part === undefined) {
        // The same part given by several jinxes (the Leviathan's choice each night) is one part.
        if (change.with && !parts.some((part) => part.id === change.with?.id)) parts = [...parts, change.with];
        continue;
      }
      parts = parts.flatMap((part) =>
        part.id !== change.part
          ? [part]
          : change.with
            ? [change.with]
            : instead
              ? [
                  {
                    ...part,
                    effects: [{ do: 'when', if: instead.if, then: instead.effects, else: part.effects ?? [] }],
                  },
                ]
              : change.unless
                ? [unless(part, change.unless)]
                : [],
      );
    }
  kept.set(character.id, parts);
  return parts;
};
/**
 * The parts of an instance: its ability's as the pack's jinxes leave them (J3), those of the delegate
 * of that ability it is (A13), or those of the jinx it is (J1).
 */
export const partsOf = (pack: Rulepack, x: Instance): Part[] => {
  if (x.jinx !== undefined) return pack.jinxes?.find((jinx) => jinx.id === x.jinx)?.parts ?? [];
  const character = characterOf(pack, x.ability);
  if (!character) return [];
  return x.delegate === undefined
    ? laidOver(pack, character)
    : (character.delegates?.find((d) => d.id === x.delegate)?.parts ?? []);
};
const keyOf = (x: Instance, part: Part) => x.id + '/' + part.id;
const who = (ctx: Ctx, x: Instance) => nameOf(ctx.world, x.holder) + "'s " + instanceName(ctx.pack, x);
const kindWords = (pack: Rulepack, kind: Kind): string =>
  [
    kind.alive === undefined ? [] : [kind.alive ? 'alive' : 'dead'],
    kind.alignment ?? [],
    [kind.type ?? []].flat().map((id) => pack.types.find((type) => type.id === id)?.label ?? id),
    [kind.character ?? []].flat().map((id) => abilityName(pack, id)),
  ]
    .flat()
    .join(' ');

type Picked = Kind & { inPlay?: boolean };
const picksIn = (effects: Effect[] = []): Picked[] =>
  effects.flatMap((effect): Picked[] => {
    switch (effect.do) {
      case 'gain':
      case 'grant':
      case 'believe':
        return typeof effect.ability === 'object' && 'pick' in effect.ability ? [effect.ability.pick] : [];
      case 'change':
        return typeof effect.to === 'object' && 'pick' in effect.to ? [effect.to.pick] : [];
      case 'either':
        return effect.options.flatMap(picksIn);
      case 'when':
        return [...picksIn(effect.then), ...picksIn(effect.else ?? [])];
      default:
        return [];
    }
  });
/** The character a part leaves to the Storyteller to select (a grant's, a belief's), by its constraint. */
export const pickOf = (part: Part): Picked | undefined => picksIn(part.effects)[0];
/** The choices of a run, one list for each time its part is taken at the call (`times`, P13). */
export const takings = (
  part: Pick<Part, 'choose' | 'times'> | undefined,
  choices?: Answer[],
): (Answer[] | undefined)[] => {
  const times = part?.times ?? 1,
    each = part?.choose?.length ?? 0;
  if (times <= 1 || each === 0 || !choices) return [choices];
  return Array.from({ length: times }, (_, at) => choices.slice(at * each, (at + 1) * each)).filter(
    (turn, at) => at === 0 || turn.some((choice) => choice),
  );
};

/** The first night an instance has: "on your 1st night" is counted from when the ability was made. */
export const firstNightOf = (x: Instance): number =>
  !x.made || x.made.phase === 'setup' ? 1 : x.made.phase === 'night' ? Math.max(1, x.made.n) : x.made.n + 1;

/**
 * Why a part is not to be run now, or null (P15): an ability is used on its occasion and no other. A
 * call at night is made at night, on the nights its words give ("each night*" is every night but the
 * first), and once a night; one by day is made by day, once a day. Nothing is called while the table is laid.
 */
export const untimely = (world: World, pack: Rulepack, x: Instance, part: Part): string | null => {
  const when = part.when,
    { phase, n } = world.clock,
    name = nameOf(world, x.holder) + "'s " + instanceName(pack, x) + ' ability';
  // Only what an ability does on being made is done while the table is laid (S4).
  if (phase === 'setup' && when.kind !== 'creation') return name + ' is not used while the table is being laid.';
  // What a delegate places is placed at its ability's place on the first night's sheet (S4).
  if (phase === 'setup' && setsAtPlace(x, part))
    return name + "'s reminders are set at its place on the first night's sheet, not while the table is laid (S4).";
  // What an ability at the table from the start is told on being made, it is told at its place on the first night (S4).
  const tells = tellsAtPlace(x, part) && (pack.night?.first ?? []).includes(x.ability);
  if (tells && (phase !== 'night' || n !== 1))
    return (
      name +
      " is told what it starts knowing at its place on the first night's sheet" +
      (phase === 'setup' ? ', not while the table is laid' : ', and that night is over') +
      ' (S4).'
    );
  const nights = when.kind === 'night' || when.kind === 'may' ? when.nights : undefined;
  if (when.kind === 'day' && phase !== 'day') return name + ' is used by day.';
  if (when.kind === 'night' || nights !== undefined) {
    if (phase !== 'night')
      return (
        name +
        ' is used at night: ' +
        (phase === 'setup' ? 'the table is still being laid' : phase === 'day' ? 'it is day' : 'it is dusk') +
        '.'
      );
    if (nights === 'later' && n <= 1) return name + ' is used each night but the first.';
    if (nights === 'first' && n !== firstNightOf(x)) return name + ' is used on its first night only.';
  }
  if (
    (when.kind === 'night' || when.kind === 'day' || tells) &&
    world.record.some(
      (e) =>
        e.event === 'called' && e.instance === x.id && e.part === part.id && e.clock.phase === phase && e.clock.n === n,
    )
  )
    return name + ' has been used ' + (phase === 'night' ? 'tonight' : 'today') + ' already (P1).';
  return outOfTurn(world, pack, x, part);
};

/** The nights a part's words keep it to: every night but the first, or its instance's first only. */
export const nightsOf = (part: Part): 'first' | 'later' | undefined =>
  part.when.kind === 'night' || part.when.kind === 'may' ? part.when.nights : undefined;

/**
 * A part the night's order places: a call at night, or what may be done only at night, made at its
 * character's place on the sheet.
 */
export const placed = (part: Part): boolean => {
  const when = part.when;
  if (when.kind === 'night') return true;
  if (when.kind !== 'may') return false;
  const only = when.while;
  return when.nights !== undefined || (only !== undefined && 'phase' in only && only.phase === 'night');
};

/**
 * What a delegate sets at its ability's place on the sheet (S4): the reminders of a compound ability.
 * The delegate is made with its ability (A13); what it places waits for the place, that night if the
 * place is still to come and the next if it has passed.
 */
export const setsAtPlace = (x: Instance, part: Part): boolean =>
  part.when.kind === 'creation' &&
  x.delegate !== undefined &&
  ((part.choose?.length ?? 0) > 0 || pickOf(part) !== undefined);

/**
 * What an ability is told on being made, where it was made while the table was laid (S4): "you start
 * knowing" is a call of the first night, at the ability's place there, and is judged there.
 */
export const tellsAtPlace = (x: Instance, part: Part): boolean =>
  part.when.kind === 'creation' &&
  x.delegate === undefined &&
  (part.choose?.length ?? 0) === 0 &&
  pickOf(part) === undefined &&
  (part.effects?.length ?? 0) === 0 &&
  (x.made === undefined || x.made.phase === 'setup');

/**
 * Whether a part comes up tonight at its place: a call of this night, a delegate's reminders still to
 * be set, or what an ability made at setup starts knowing.
 */
export const comesUp = (world: World, x: Instance, part: Part): boolean => {
  const { phase, n } = world.clock;
  if (phase !== 'night') return false;
  if (setsAtPlace(x, part)) return !x.met?.includes(part.id);
  if (tellsAtPlace(x, part)) return n === 1;
  if (part.when.kind !== 'night') return false;
  const nights = part.when.nights;
  return nights === undefined || (nights === 'later' ? n > 1 : n === firstNightOf(x));
};

/**
 * The condition on a part's occasion, where it has one: a condition that does not turn on what is
 * chosen at the call says whether there is a call at all ("each night*, if no-one died today").
 */
const onOccasion = (part: Part): Test | undefined =>
  (part.when.kind === 'night' || part.when.kind === 'creation') &&
  part.if !== undefined &&
  !JSON.stringify(part.if).includes('"chosen"')
    ? part.if
    : undefined;

/**
 * Whether a part's occasion is there as things stand (P2): it is, it is not, or it turns on how a
 * player registers, which is the Storyteller's (G4), so the call may be made and need not be.
 */
export const wakes = (
  world: World,
  pack: Rulepack,
  x: Instance,
  part: Part,
  r: Read = reading(world),
): 'must' | 'may' | 'no' => {
  const test = onOccasion(part);
  if (test === undefined) return 'must';
  const scope: Scope = { world, r, pack, self: x, part: part.id, chosen: [] };
  if (holds(scope, test)) return 'must';
  return holds({ ...scope, registering: (_, __, truth) => !truth }, test) ? 'may' : 'no';
};

/**
 * Where on tonight's sheet an instance's parts fall, or -1 where the sheet gives its ability no place tonight.
 * What a delegate does at a place it does before the ability is called there: the reminder is placed,
 * and then its holder is told.
 */
export const spotOf = (world: World, pack: Rulepack, x: Instance): number => {
  const at = ((world.clock.n <= 1 ? pack.night?.first : pack.night?.other) ?? []).indexOf(x.ability);
  return at < 0 ? -1 : at + (x.delegate !== undefined ? 0 : 0.5);
};

/** How far tonight has been stepped: the last place something was called at, and whose it was. */
const reached = (world: World, pack: Rulepack): { at: number; by?: Instance } => {
  const { n } = world.clock;
  let at = -1,
    by: Instance | undefined;
  for (const e of world.record) {
    if (e.event !== 'called' || e.clock.phase !== 'night' || e.clock.n !== n) continue;
    const y = world.instances.find((i) => i.id === e.instance),
      of = y && partsOf(pack, y).find((p) => p.id === e.part),
      where = y && of && (placed(of) || setsAtPlace(y, of) || tellsAtPlace(y, of)) ? spotOf(world, pack, y) : -1;
    if (y && where > at) {
      at = where;
      by = y;
    }
  }
  return { at, by };
};

/**
 * Why nothing is built on this state, or null (E6): a choice of its last step is still open, and what
 * follows from that choice is part of the step. It is given again with the choice, from the step before.
 */
export const haltOf = (world: World, pack: Rulepack): string | null => {
  const open = world.asked.find((ask) => ask.halts),
    waits = open && world.instances.find((i) => i.id === open.instance);
  return open
    ? 'A choice of the step before is still open' +
        (waits ? ' (' + nameOf(world, waits.holder) + "'s " + abilityName(pack, waits.ability) + ' ability)' : '') +
        ': that step is given again with it, and nothing follows until it is (E6).'
    : null;
};

export type Owed = { x: Instance; part: Part; at: number };
/**
 * What tonight still owes (S5): each call that has to be made and has not been, in the order of the
 * sheet, then of the seats. A night is stepped place by place and none is passed over: an ability
 * that is called (A6) is called at its place, whether it works or not (P1), and one that may decline
 * declines there. An ability the sheet gives no place is owed all the same, at any point of the night.
 * One made after its place had passed has missed the night.
 */
export const owing = (world: World, pack: Rulepack): Owed[] => {
  if (world.clock.phase !== 'night') return [];
  const r = reading(world),
    { n } = world.clock,
    last = reached(world, pack).at,
    met = (x: Instance, part: Part) =>
      world.record.some(
        (e) =>
          e.event === 'called' &&
          e.instance === x.id &&
          e.part === part.id &&
          e.clock.phase === 'night' &&
          e.clock.n === n,
      ),
    seat = (id: string) => world.players.findIndex((p) => p.id === id),
    out: Owed[] = [];
  for (const x of world.instances) {
    if (x.gone || !r.instantiated(x.id) || !r.presents(x.id)) continue;
    for (const part of partsOf(pack, x)) {
      if (!comesUp(world, x, part) || (part.once && x.spentParts?.includes(part.id)) || met(x, part)) continue;
      const at = spotOf(world, pack, x);
      if ((at >= 0 && at <= last) || wakes(world, pack, x, part, r) !== 'must') continue;
      // What the sheet gives no place is not a telling of the night (a Baron's setup, a rule of the Storyteller's).
      if (at < 0 && part.when.kind === 'creation') continue;
      out.push({ x, part, at });
    }
  }
  const rank = (one: Owed) => (one.at < 0 ? Infinity : one.at);
  return out.sort((a, b) => rank(a) - rank(b) || seat(a.x.holder) - seat(b.x.holder));
};

const abilityOf = (world: World, pack: Rulepack, x: Instance) =>
  nameOf(world, x.holder) + "'s " + instanceName(pack, x) + ' ability';

/**
 * Why a part is not the night's to call now, or null (S5). The night is stepped in the order of its
 * sheet: nothing is called while a place before it is still owed, nor once its own place has passed,
 * nor where its occasion is not there (a Zombuul after a death today is not woken).
 */
export const outOfTurn = (world: World, pack: Rulepack, x: Instance, part: Part): string | null => {
  if (world.clock.phase !== 'night') return null;
  const comes = comesUp(world, x, part);
  if (!comes && !placed(part)) return null;
  if (comes && wakes(world, pack, x, part) === 'no')
    return abilityOf(world, pack, x) + ' is not called tonight: its condition does not hold (P2).';
  const at = spotOf(world, pack, x);
  if (at < 0) return null;
  const first = owing(world, pack).find((one) => one.at >= 0 && one.at < at);
  if (first) return abilityOf(world, pack, first.x) + ' comes first tonight, and has not been used (S5).';
  const { at: last, by } = reached(world, pack);
  if (by && (at < last || (at === last && part.when.kind !== 'may')))
    return (
      abilityOf(world, pack, x) +
      "'s place on tonight's sheet has passed: " +
      abilityOf(world, pack, by) +
      (at < last ? ', which comes after it,' : ', at the same place,') +
      ' has been used (S5).'
    );
  return null;
};

/** Whether a part's place has passed tonight with nothing of it called. */
export const hasPassed = (world: World, pack: Rulepack, x: Instance, part: Part): boolean => {
  if (world.clock.phase !== 'night' || !(comesUp(world, x, part) || placed(part))) return false;
  const at = spotOf(world, pack, x),
    last = reached(world, pack).at;
  return at >= 0 && (at < last || (at === last && part.when.kind !== 'may'));
};

/**
 * Why these calls are not one tick, or null (S1): the abilities that share a place are called
 * together, each judged as things stood before any of them, so none is left for a step of its own.
 */
export const apart = (world: World, pack: Rulepack, calls: { x: Instance; part: Part }[]): string | null => {
  const keys = calls.map((one) => keyOf(one.x, one.part));
  if (new Set(keys).size < keys.length) return 'A part is called once at a place.';
  const spots = calls.map((one) =>
    comesUp(world, one.x, one.part) || placed(one.part) ? spotOf(world, pack, one.x) : -1,
  );
  if (calls.length > 1 && (world.clock.phase !== 'night' || spots.some((at) => at < 0 || at !== spots[0])))
    return "Only abilities that share a place on tonight's sheet are called together (S1).";
  const at = spots[0];
  if (world.clock.phase !== 'night' || at === undefined || at < 0) return null;
  const left = owing(world, pack).find((one) => one.at === at && !keys.includes(keyOf(one.x, one.part)));
  return left
    ? abilityOf(world, pack, left.x) + ' shares this place, and is called in the same step: the two are one tick (S1).'
    : null;
};

/**
 * What an ability made owes before the clock moves on (S4, R67): a choice it makes on being made, a
 * grant or a belief the Storyteller selects. A delegate's reminders are not here; they wait for the sheet.
 */
export const owesOnMaking = (world: World, pack: Rulepack): { x: Instance; part: Part } | null => {
  const r = reading(world);
  for (const x of world.instances) {
    if (x.gone || x.delegate !== undefined || !r.instantiated(x.id) || !r.presents(x.id)) continue;
    for (const part of partsOf(pack, x)) {
      if (part.when.kind !== 'creation' || !((part.choose?.length ?? 0) > 0 || pickOf(part) !== undefined)) continue;
      if (wakes(world, pack, x, part, r) === 'no') continue;
      // A grant shown as a pretence, its maker not working, has had its protocol: it is owed again once it works (P5).
      const shown = grantsOf(world, x, part).some((y) => !y.gone && y.phantom === 'pending');
      if (grantOf(part) ? owed(world, r, pack, x, part) && (r.functional(x.id) || !shown) : !x.met?.includes(part.id))
        return { x, part };
    }
  }
  return null;
};

/** Whether one choice of a part may be of this: what its words allow, with what else is chosen at the call. */
export const mayBe = (
  world: World,
  pack: Rulepack,
  x: Instance,
  part: Pick<Part, 'id'>,
  choice: Choice,
  answer: NonNullable<Answer>,
  chosen: Answer[],
  r: Read = reading(world),
): boolean => {
  if (choice.of === 'player') {
    if (!answer.player || !world.players.some((p) => p.id === answer.player)) return false;
    if (choice.among === undefined) return true;
    // A player who may register otherwise may be chosen as either (G4): which is the Storyteller's, in the step.
    const scope: Scope = { world, r, pack, self: x, part: part.id, chosen, it: answer.player };
    return holds(scope, choice.among) || holds({ ...scope, registering: (_, __, truth) => !truth }, choice.among);
  }
  const id = answer.character,
    type = id === undefined ? undefined : typeOf(pack, id),
    from = choice.from;
  if (id === undefined || !characterOf(pack, id)) return false;
  return (
    !from ||
    ((from.type === undefined || [from.type].flat().includes(type?.id ?? '')) &&
      (from.character === undefined || [from.character].flat().includes(id)) &&
      (from.alignment === undefined || type?.alignment === from.alignment) &&
      (from.inPlay === undefined || world.players.some((p) => p.character === id) === from.inPlay))
  );
};

/**
 * Why the choices given for a part are not ones it may take, or null (P16): each is one its words
 * allow, none that has to be made is left out, and the players chosen at one call are different
 * players. `turns`: one list for each time the part is taken at the call. `partial`: a choice left
 * out is one not yet made, and no fault.
 */
export const misChosen = (
  world: World,
  pack: Rulepack,
  x: Instance,
  part: Pick<Part, 'id' | 'choose'>,
  turns: (Answer[] | undefined)[],
  partial = false,
): string | null => {
  const choices = part.choose ?? [],
    seen = new Set<string>(),
    r = reading(world),
    name = nameOf(world, x.holder) + "'s " + instanceName(pack, x) + ' ability',
    words = (answer: NonNullable<Answer>) =>
      answer.player !== undefined
        ? nameOf(world, answer.player)
        : answer.character !== undefined
          ? 'the ' + abilityName(pack, answer.character)
          : 'that';
  for (const turn of turns) {
    const chosen = turn ?? [];
    // Declined: nothing else of it is asked for.
    if (choices[0]?.optional && !chosen[0]) continue;
    for (const [at, choice] of choices.entries()) {
      const answer = chosen[at];
      if (!answer) {
        if (partial || choice.optional) continue;
        // Nothing to choose from is nothing left out (a character named that nobody is).
        if (
          choice.of === 'player' &&
          !world.players.some((p) => mayBe(world, pack, x, part, choice, { player: p.id }, chosen, r))
        )
          continue;
        return name + ' has a ' + choice.of + ' to choose.';
      }
      if (!mayBe(world, pack, x, part, choice, answer, chosen, r))
        return words(answer) + ' is not one ' + name + ' may choose there.';
      if (choice.of === 'player' && !choice.again) {
        if (seen.has(answer.player!))
          return name + ' chooses different players: ' + words(answer) + ' is chosen twice.';
        seen.add(answer.player!);
      }
    }
  }
  return null;
};

/** The selection given for a part: it follows the part's choices. */
const selected = (part: Part, chosen: Answer[]): string | null =>
  pickOf(part) ? (chosen[part.choose?.length ?? 0]?.character ?? null) : null;

/** A reading on behalf of a part: how a player registers to it is asked of the step's answers (G4). */
const scopeOf = (
  ctx: Ctx,
  world: World,
  r: Read,
  answers: Answers,
  x: Instance,
  part: Part,
  more: Partial<Scope> = {},
): Scope => ({
  world,
  r,
  pack: ctx.pack,
  self: x,
  part: part.id,
  pick: selected(part, more.chosen ?? []),
  registering: (player, kind, truth) => {
    const key = keyOf(x, part) + '/registers/' + player,
      given = answers[key],
      name = nameOf(ctx.world, player),
      words = kindWords(ctx.pack, kind) || 'that';
    ctx.world.asked.push({
      key,
      instance: x.id,
      part: part.id,
      open: typeof given !== 'number',
      options: [
        name + ' registers as they are: ' + (truth ? '' : 'not ') + words,
        name + ' registers otherwise: ' + (truth ? 'not ' : '') + words,
      ],
    });
    return given === 1 ? !truth : truth;
  },
  ...more,
});

type Grant = Extract<Effect, { do: 'grant' }>;
const grantOf = (part: Part): Grant | undefined =>
  (part.effects ?? []).find((effect): effect is Grant => effect.do === 'grant');
const described = (to: Grant['to']): to is { the: Kind } => typeof to === 'object' && 'the' in to;
/** Whom a grant is to: the players it names, or every living player who fits its description (P5a). */
const recipients = (s: Scope, to: Grant['to']): string[] =>
  described(to)
    ? s.world.players.filter((p) => p.alive && fits(s.pack, p, to.the)).map((p) => p.id)
    : whoOf(s, to as Who);
const grantsOf = (world: World, x: Instance, part: Part): Instance[] =>
  world.instances.filter((y) => y.source === x.id && y.via === part.id);
/**
 * Whether a grant whose ability the Storyteller selects is owed (P5): someone it is to holds no
 * instance of it, and it has never been made, or is owed again when its instance is gone (P5d), or
 * follows a description someone new has come to fit (P5a).
 */
export const owed = (world: World, r: Read, pack: Rulepack, x: Instance, part: Part): boolean => {
  const grant = grantOf(part);
  if (!grant) return false;
  const to = recipients({ world, r, pack, self: x }, grant.to),
    real = grantsOf(world, x, part).filter((y) => y.phantom === 'no');
  if (!to.some((id) => !real.some((y) => y.holder === id && !y.gone))) return false;
  return real.length === 0 || !!grant.again || described(grant.to);
};

/** The fields of standing parts: made once, and whom they are on worked out afresh (T5, A7). */
export const syncStanding = (ctx: Ctx): void => {
  const { world } = ctx,
    r = read(world, new Set());
  for (const x of world.instances) {
    if (x.gone) continue;
    for (const part of partsOf(ctx.pack, x)) {
      if (part.when.kind !== 'standing') continue;
      const scope: Scope = { world, r, pack: ctx.pack, self: x },
        on = part.if === undefined || holds(scope, part.if);
      (part.effects ?? []).forEach((effect, at) => {
        if (effect.do !== 'field') return;
        const key = keyOf(x, part) + '/' + at,
          targets = on ? whoOf(scope, effect.on) : [],
          mine = world.fields.filter((f) => f.standing === key && !f.expired),
          more = {
            kind: effect.kind,
            name: effect.name,
            against: effect.against,
            weight: effect.weight,
            as: effect.as,
            standing: key,
          };
        const own = (on: string): Partial<Field> => {
          if (x.jinx === undefined) return more;
          const stem = 'ej.' + x.jinx.replace('/', '+') + '.' + part.id + '.' + at + '.' + on + '.';
          return { ...more, id: stem + world.fields.filter((f) => f.id.startsWith(stem)).length };
        };
        if (effect.together) {
          const one = mine[0] ?? field(ctx, x.id, { kind: 'players', ids: targets }, null, own('all'));
          one.target = { kind: 'players', ids: targets };
          one.idle = targets.length === 0;
          return;
        }
        for (const f of mine) f.idle = !(f.target.kind === 'player' && targets.includes(f.target.id));
        for (const id of targets)
          if (!mine.some((f) => f.target.kind === 'player' && f.target.id === id))
            field(ctx, x.id, { kind: 'player', id }, null, own(id));
      });
    }
  }
};

/**
 * A jinx is a rule the Storyteller holds (J1): what is held for one is made once each of its two
 * characters is or has been in play, and is never put away.
 */
const syncJinxes = (ctx: Ctx): void => {
  const { world, pack } = ctx;
  for (const jinx of pack.jinxes ?? []) {
    if (!jinx.parts?.length || world.instances.some((x) => x.jinx === jinx.id)) continue;
    if (!jinx.characters.every((c) => world.instances.some((x) => x.jinx === undefined && x.ability === c))) continue;
    // Named after the jinx, as its standing fields are: a step that was already in a scenario makes
    // the same things under the same names with the jinx held as without.
    instance(ctx, pack.sheet?.jinxes ?? jinx.id, STORYTELLER, null, 'printed', {
      jinx: jinx.id,
      id: 'xj.' + jinx.id.replace('/', '+'),
    });
    ctx.say('The ' + jinxName(pack, jinx.id) + ' is in force: the Storyteller holds it (J1).');
  }
};

/** A grant to whoever fits a description is held only while its holder fits it, alive (P5a). */
const syncGrants = (ctx: Ctx): void => {
  const { world, pack } = ctx;
  for (const y of world.instances) {
    if (y.gone || !y.via || !y.source) continue;
    const source = world.instances.find((x) => x.id === y.source),
      part = source && partsOf(pack, source).find((p) => p.id === y.via),
      grant = part && grantOf(part),
      holder = world.players.find((p) => p.id === y.holder);
    if (!grant || !described(grant.to)) continue;
    if (holder && holder.alive && fits(pack, holder, grant.to.the)) continue;
    y.gone = true;
    y.lost = 'its holder no longer fits the grant (P5a)';
  }
};

/**
 * Standing fields and grants are brought up to date, then the fields in force are settled (A9, A10).
 * What is no longer instantiated is gone for good (A3); where a removal came back into force and took
 * something with it, settling is done again without it (A11).
 */
export const resettle = (ctx: Ctx, start: string[], created = true): void => {
  let from = start;
  for (let n = 0; n < 8; n += 1) {
    syncGrants(ctx);
    syncJinxes(ctx);
    syncStanding(ctx);
    const settled = settle(ctx.world, created ? [...from, ...ctx.created] : from);
    ctx.world.active = settled.active;
    ctx.world.alternatives = settled.alternatives;
    ctx.world.unsettled = settled.unsettled;
    const lost = sweep(ctx.world, reading(ctx.world));
    if (lost.length === 0) return;
    for (const x of lost)
      ctx.say(who(ctx, x) + ' ability is gone, for good: ' + (x.lost ?? 'its source is gone') + ' (A3).');
    from = ctx.world.active;
  }
};

const sideOf = (ctx: Ctx, scope: Scope, side: Side): string | null => {
  if (typeof side === 'string') return side;
  const of = 'of' in side ? side.of : side.against,
    // Read as the round found it, so two players may trade sides (the Snake Charmer and the Demon).
    alignment = scope.world.players.find((p) => p.id === whoOf(scope, of)[0])?.alignment ?? null;
  if ('of' in side || alignment === null) return alignment;
  return otherSide(ctx.pack, alignment);
};
const otherSide = (pack: Rulepack, side: string): string | null =>
  pack.types.map((t) => t.alignment).find((a) => a !== null && a !== side) ?? null;

type Round = {
  ctx: Ctx;
  copy: World;
  rc: Read;
  answers: Answers;
  /** What happens in this round that a trigger may be opened by. */
  events: Occurrence[];
  /** The kills of this round, resolved together once its effects are applied (K1). */
  hits: Hit[];
  /** What this round's kills came to that is itself the next round's: a kill in another's place, an effect. */
  next: Wave;
  changed: Set<string>;
};

const actorOf = (copy: World, cause: DeathCause): string | undefined =>
  cause.by === 'ability' ? copy.instances.find((x) => x.id === cause.instance)?.holder : undefined;

/** An answer to a kill that could be given (K4): a part a kill of its holder opens, working and unspent. */
type Reply = { was: Instance; x: Instance; part: Part; chosen: Answer[]; scope: Scope };
const replies = (round: Round, hit: Hit): Reply[] => {
  const { ctx, copy, rc, answers } = round,
    event: Occurrence = { kind: 'killed', subject: hit.player, actor: actorOf(copy, hit.cause), cause: hit.cause },
    found: Reply[] = [];
  for (const was of copy.instances) {
    if (!rc.instantiated(was.id) || !rc.presents(was.id) || !rc.functional(was.id)) continue;
    const x = ctx.world.instances.find((i) => i.id === was.id) ?? was;
    for (const part of partsOf(ctx.pack, was)) {
      if (part.when.kind !== 'trigger' || part.when.on.event !== 'killed') continue;
      const key = keyOf(was, part);
      if (hit.barred?.includes(key) || (part.once && x.spentParts?.includes(part.id))) continue;
      const bare = scopeOf(ctx, copy, rc, answers, was, part, { event });
      if (!opens(bare, part.when.on, event)) continue;
      let chosen: Answer[] = [];
      if (part.choose && part.choose.length > 0) {
        const given = answers[key],
          open = !Array.isArray(given);
        const wrong = open ? null : misChosen(copy, ctx.pack, was, part, [given], true);
        ctx.world.asked.push({ key, instance: was.id, part: part.id, open: open || wrong !== null });
        if (wrong) refuse(ctx, wrong);
        // It "might" answer: left unsaid, or declined, it does not.
        if (open || wrong) continue;
        if (part.choose.some((_, at) => !given[at])) continue;
        chosen = given;
      }
      const scope = { ...bare, chosen, pick: null };
      if (part.if !== undefined && !holds(scope, part.if)) continue;
      found.push({ was, x, part, chosen, scope });
    }
  }
  return found;
};

/**
 * K1 to K5, for every kill of the round together, on the round's copy. Each kill of a player is
 * stopped or not on its own (K2, K3); each one not stopped is a time of dying, which one ability may
 * answer (K4); if any stands, the player dies once, with a death recorded under each cause.
 */
const resolveAll = (round: Round): void => {
  const { ctx, copy, rc, answers } = round,
    { world, say } = ctx;
  for (const id of [...new Set(round.hits.map((hit) => hit.player))]) {
    const was = copy.players.find((p) => p.id === id),
      now = world.players.find((p) => p.id === id);
    // A kill of a dead player does nothing and records nothing.
    if (!was || !now || !was.alive) continue;
    const stands: DeathCause[] = [];
    for (const hit of round.hits.filter((h) => h.player === id)) {
      const plain = hit.cause.by === 'outside' || hit.overrides,
        against = (f: World['fields'][number]) =>
          f.against === undefined ||
          f.against.some((cause) => causeFits({ world: copy, r: rc, pack: ctx.pack }, cause, hit.cause));
      if (!plain && rc.on(id, 'protected').some(against)) {
        say(now.name + ' is protected and does not die (K2).');
        record(world, { event: 'survived', who: id, cause: hit.cause });
        continue;
      }
      const sparing = plain ? undefined : rc.on(id, 'mayPrevent').find(against);
      if (sparing) {
        const key = (sparing.standing?.split('/').slice(0, 2).join('/') ?? sparing.source + '/may') + '/prevent',
          given = answers[key];
        world.asked.push({
          key,
          instance: sparing.source ?? '',
          part: sparing.standing?.split('/')[1] ?? '',
          open: typeof given !== 'number',
          options: [now.name + ' dies', now.name + ' is spared'],
        });
        if (given === 1) {
          say(now.name + ' is spared: the Storyteller prevents the death (K3).');
          record(world, { event: 'survived', who: id, cause: hit.cause });
          continue;
        }
      }
      const able = plain ? [] : replies(round, hit);
      if (able.length === 0) {
        stands.push(hit.cause);
        continue;
      }
      let taken = 0;
      if (able.length > 1) {
        const key = id + '/answers',
          given = answers[key];
        world.asked.push({
          key,
          instance: able[0]!.was.id,
          part: able[0]!.part.id,
          open: given === undefined,
          options: able.map((reply) => who(ctx, reply.was) + ' ability answers'),
        });
        // By its place among them, or by the character whose ability it is.
        const named = Array.isArray(given) ? able.findIndex((reply) => reply.was.ability === given[0]?.character) : -1;
        if (typeof given === 'number' && able[given]) taken = given;
        else if (named >= 0) taken = named;
      }
      const reply = able[taken]!,
        key = keyOf(reply.was, reply.part);
      if (reply.part.once) reply.x.spentParts = [...(reply.x.spentParts ?? []), reply.part.id];
      for (const effect of reply.part.effects ?? []) {
        if (effect.do !== 'answer') {
          round.next.due.push({ x: reply.was, part: reply.part, effect, chosen: reply.chosen });
          continue;
        }
        if (effect.with === 'nothing') {
          say(now.name + ' does not die: ' + who(ctx, reply.was) + ' ability answers the kill (K4).');
          record(world, { event: 'survived', who: id, cause: hit.cause });
        } else if (effect.with === 'seemDead') {
          say(now.name + ' lives, and registers as dead from here (K4, G7).');
          field(ctx, reply.was.id, { kind: 'player', id }, null, {
            kind: 'mayRegister',
            as: [{ alive: false }],
            must: true,
            name: 'seemsDead',
          });
          record(world, { event: 'survived', who: id, cause: hit.cause, seems: true });
          // To every reader this is a death (K6): what names one opens, and another "the 1st time you
          // die" of this player's takes it for theirs, with nothing left to answer.
          round.events.push({ kind: 'dies', subject: id, actor: actorOf(copy, hit.cause), cause: hit.cause });
          for (const other of able)
            if (other !== reply && other.was.holder === id && other.part.once) {
              other.x.spentParts = [...(other.x.spentParts ?? []), other.part.id];
              say(who(ctx, other.was) + ' ability takes that for a death, and is used (K6).');
            }
        } else {
          const instead = whoOf(reply.scope, effect.with.kill);
          say(
            now.name +
              ' does not die: ' +
              (instead.map((q) => nameOf(world, q)).join(', ') || 'nobody') +
              ' is to die instead (K4).',
          );
          record(world, { event: 'survived', who: id, cause: hit.cause });
          for (const player of instead) round.next.hits.push({ ...hit, player, barred: [...(hit.barred ?? []), key] });
        }
      }
    }
    if (stands.length === 0) continue;
    now.alive = false;
    for (const cause of stands) {
      died(world, id, cause);
      round.events.push({ kind: 'dies', subject: id, actor: actorOf(copy, cause), cause });
    }
    say(now.name + ' dies' + (stands.some((cause) => cause.by === 'execution') ? ' by execution' : '') + ' (K5).');
  }
};

const targetOf = (ids: string[], together: boolean | undefined): Target[] =>
  together ? [{ kind: 'players', ids }] : ids.map((id) => ({ kind: 'player' as const, id }));

/** The holder is told they are a character they are not: a phantom of it that does not lapse (Y1, Y5). */
const believe = (ctx: Ctx, x: Instance, part: Part, character: string | null): void => {
  if (character === null) return;
  instance(ctx, character, x.holder, x.id, 'semi', { phantom: 'believed', via: part.id });
  ctx.say(
    nameOf(ctx.world, x.holder) +
      ' is told they are the ' +
      abilityName(ctx.pack, character) +
      ', and only appears to have that ability (Y1).',
  );
};

/**
 * What a part's making comes to while its ability does not function (P3): a gain leaves a pretence
 * that lapses; a grant to its own holder leaves one that stands in for it until it is made, and
 * nobody else is shown anything (P5b); a belief is believed all the same, being protocol (Y1).
 */
const pretend = (ctx: Ctx, x: Instance, part: Part, scope: Scope): void => {
  const { world, pack, say } = ctx;
  for (const effect of part.effects ?? []) {
    if (effect.do === 'believe') believe(ctx, x, part, whatOf(scope, effect.ability));
    if (effect.do === 'gain') {
      const character = whatOf(scope, effect.ability);
      if (character !== null)
        instance(ctx, character, x.holder, x.id, effect.binding, { phantom: 'lapsing', via: part.id });
    }
    if (effect.do !== 'grant') continue;
    const character = whatOf(scope, effect.ability);
    if (character === null) continue;
    if (!recipients(scope, effect.to).includes(x.holder)) {
      say('The grant is not made; nobody else is shown anything (P5b).');
      continue;
    }
    const held = grantsOf(world, x, part).filter((y) => !y.gone && y.holder === x.holder && y.phantom === 'pending');
    if (held.some((y) => y.ability === character)) continue;
    for (const y of held) y.gone = true;
    instance(ctx, character, x.holder, x.id, effect.binding, {
      phantom: 'pending',
      ignoresOwnDroison: effect.ignoresOwnDroison,
      via: part.id,
    });
    say(
      nameOf(world, x.holder) +
        ' is told they have the ' +
        abilityName(pack, character) +
        ' ability. It is a pretence; the grant is still owed (P5b).',
    );
  }
};

/** One effect of a functional part, applied. Whom it speaks of is read on the round's copy. */
const applyEffect = (round: Round, due: Due): void => {
  const { ctx, copy, rc } = round,
    { x, part, effect } = due,
    scope = scopeOf(ctx, copy, rc, round.answers, x, part, { chosen: due.chosen, event: due.event }),
    name = (id: string) => nameOf(ctx.world, id);
  switch (effect.do) {
    case 'field': {
      // A reminder of a character, with no character to note, is not placed.
      const noted = effect.notes === undefined ? undefined : whatOf(scope, effect.notes);
      if (noted === null) return;
      const more = {
          kind: effect.kind,
          name: effect.name,
          against: effect.against,
          weight: effect.weight,
          as: effect.as,
          ...(noted === undefined ? {} : { notes: noted }),
        },
        word =
          effect.kind === 'droison'
            ? 'droisoned'
            : effect.kind === 'mark'
              ? 'marked' + (noted === undefined ? '' : ' (' + abilityName(ctx.pack, noted) + ')')
              : effect.kind === 'noAbility'
                ? 'without an ability'
                : effect.kind;
      if (effect.follows && typeof effect.on === 'object' && 'holding' in effect.on) {
        const character = whatOf(scope, effect.on.holding);
        if (character === null) return;
        field(ctx, x.id, { kind: 'character', character }, effect.until ?? null, more);
        ctx.say(
          'Whoever is the ' + abilityName(ctx.pack, character) + ' is ' + word + ', for as long as this functions.',
        );
        return;
      }
      const ids = whoOf(scope, effect.on);
      if (ids.length === 0) return;
      // A field with no source is nobody's: it stands whatever becomes of the ability that made it.
      const made = targetOf(ids, effect.together).map((target) =>
        field(ctx, effect.unsourced ? null : x.id, target, effect.until ?? null, more),
      );
      ctx.say(
        ids.map(name).join(', ') +
          (ids.length === 1 ? ' is ' : ' are ') +
          word +
          (effect.together ? ', as one field (A8).' : '.'),
      );
      // A removal takes hold as it is made: what is bound to that player's abilities is gone now,
      // before anything is settled, the removal's own source included if it is among them (A11).
      if (effect.kind === 'noAbility')
        for (const x of sweep(ctx.world, read(ctx.world, new Set([...ctx.world.active, ...made.map((f) => f.id)]))))
          ctx.say(who(ctx, x) + ' ability, bound to one removed, is gone for good (A11).');
      return;
    }
    case 'kill':
      for (const player of whoOf(scope, effect.on))
        round.hits.push({ player, cause: { by: 'ability', instance: x.id }, overrides: effect.overrides });
      return;
    case 'answer':
    case 'nominateAgain':
    case 'swapWin':
    case 'holdWin':
      // Read where they matter: by a kill as it is resolved, by a nomination, by who has won.
      return;
    case 'execute':
      for (const player of whoOf(scope, effect.on)) {
        ctx.executions.push({ player, day: effect.as === 'day' });
        ctx.say(
          name(player) +
            ' is to be executed' +
            (effect.as === 'day' ? ": the day's execution, which ends the day (D4, D4a)." : ' (D4b).'),
        );
      }
      return;
    case 'change': {
      const character = whatOf(scope, effect.to);
      if (character === null) return;
      for (const id of whoOf(scope, effect.on)) {
        // Two changes of one player to one character in a round are one change (P14).
        if (round.changed.has(id + '>' + character)) continue;
        round.changed.add(id + '>' + character);
        become(ctx, id, character);
        ctx.say(name(id) + ' becomes the ' + abilityName(ctx.pack, character) + ' (E5).');
      }
      return;
    }
    case 'turn': {
      const side = sideOf(ctx, scope, effect.to);
      for (const id of whoOf(scope, effect.on)) {
        const p = ctx.world.players.find((q) => q.id === id);
        if (p && side !== null && p.alignment !== side) {
          p.alignment = side;
          ctx.say(p.name + ' turns ' + side + ' (N1).');
        }
      }
      return;
    }
    case 'gain': {
      const character = whatOf(scope, effect.ability);
      if (character === null) return;
      const holder = effect.by === 'storyteller' ? STORYTELLER : x.holder;
      instance(ctx, character, holder, x.id, effect.binding, { via: part.id });
      ctx.say(
        name(holder) +
          ' gains the ' +
          abilityName(ctx.pack, character) +
          ' ability' +
          (holder === STORYTELLER ? ': never dead, never droisoned (A14).' : '.'),
      );
      return;
    }
    case 'grant': {
      const character = whatOf(scope, effect.ability),
        to = recipients(scope, effect.to);
      if (character === null) return;
      if (to.length === 0) {
        ctx.say('Nobody fits the grant; it stays owed (P5a).');
        return;
      }
      for (const id of to) {
        const held = grantsOf(ctx.world, x, part).filter((y) => !y.gone && y.holder === id),
          pretence = held.find((y) => y.phantom === 'pending' && y.ability === character),
          kept = held.find((y) => y.phantom === 'no' && y.ability === character);
        for (const y of held) if (y !== pretence && y !== kept) y.gone = true;
        if (pretence) {
          pretence.phantom = 'no';
          ctx.say(
            'The grant is made: the pretended ' +
              abilityName(ctx.pack, character) +
              ' ability becomes real, and what it has done stands (P5c).',
          );
        } else if (!kept) {
          instance(ctx, character, id, x.id, effect.binding, {
            ignoresOwnDroison: effect.ignoresOwnDroison,
            via: part.id,
          });
          ctx.say('The grant is made: ' + name(id) + ' has the ' + abilityName(ctx.pack, character) + ' ability (P5).');
        }
      }
      return;
    }
    case 'believe':
      believe(ctx, x, part, whatOf(scope, effect.ability));
      return;
    case 'revive':
      // As a revival put in by hand: the husks are replaced, not woken (E4).
      for (const id of whoOf(scope, effect.on))
        if (revive(ctx, id) !== null) ctx.say(name(id) + ' is alive again, with their husks replaced (E4).');
      return;
    case 'restoreVote':
      for (const id of whoOf(scope, effect.on)) {
        const p = ctx.world.players.find((q) => q.id === id);
        if (!p?.voteSpent) continue;
        p.voteSpent = false;
        ctx.say(name(id) + ' has a vote again (V4).');
      }
      return;
    case 'endFields':
      for (const f of ctx.world.fields)
        if (
          f.source === x.id &&
          !f.expired &&
          !f.standing &&
          !ctx.created.includes(f.id) &&
          (effect.name === undefined || f.name === effect.name)
        )
          f.expired = true;
      return;
    case 'lose': {
      const mine = ctx.world.instances.find((i) => i.id === x.id);
      if (mine) mine.gone = true;
      ctx.say(who(ctx, x) + ' ability is lost.');
      return;
    }
    case 'win': {
      const side = sideOf(ctx, scope, effect.side);
      if (side !== null && ctx.world.decided === null) ctx.world.decided = side;
      return;
    }
    case 'when':
      for (const one of holds(scope, effect.if) ? effect.then : (effect.else ?? []))
        applyEffect(round, { ...due, effect: one });
      return;
    case 'either': {
      const key = keyOf(x, part) + '/either',
        taken = round.answers[key];
      ctx.world.asked.push({
        key,
        instance: x.id,
        part: part.id,
        open: typeof taken !== 'number',
        ...(typeof taken !== 'number' ? { halts: true } : {}),
      });
      if (typeof taken !== 'number') {
        ctx.say('The Storyteller has a choice to make for ' + who(ctx, x) + ' (E6).');
        return;
      }
      for (const option of effect.options[taken] ?? []) applyEffect(round, { ...due, effect: option });
      return;
    }
    case 'note':
      ctx.say(effect.text);
      return;
  }
};

/** A trigger that has opened and works, with the choice it turns on made or still open. */
type Opened = { was: Instance; part: Part; scope: Scope; event: Occurrence; chosen: Answer[]; open: boolean };

/**
 * P14: where one occasion leaves the Storyteller a choice of player that another, opened by the same
 * event, fixes, the choice agrees with it. Here: a change of the player chosen to a character, where
 * another makes someone that character who could have been chosen (the Imp's heir and the Scarlet Woman).
 */
const fixedBy = (one: Opened, all: Opened[]): { player: string; by: Opened } | null => {
  const asked = one.part.choose?.[0];
  if (!asked || asked.by !== 'storyteller' || asked.of !== 'player') return null;
  for (const effect of one.part.effects ?? []) {
    if (effect.do !== 'change' || !(effect.on === 'chosen' || (typeof effect.on === 'object' && 'chosen' in effect.on)))
      continue;
    const to = whatOf(one.scope, effect.to);
    if (to === null) continue;
    for (const other of all) {
      if (other === one || (other.part.choose?.length ?? 0) > 0) continue;
      for (const theirs of other.part.effects ?? []) {
        if (theirs.do !== 'change' || whatOf(other.scope, theirs.to) !== to) continue;
        const player = whoOf(other.scope, theirs.on).find(
          (id) => asked.among === undefined || holds({ ...one.scope, it: id }, asked.among),
        );
        if (player !== undefined) return { player, by: other };
      }
    }
  }
  return null;
};

/** The parts this round's events open (P9), judged on its copy (P10). Their effects are the next round's (P14). */
const triggered = (round: Round): Due[] => {
  const { ctx, copy, rc, answers } = round,
    opened: Opened[] = [],
    seen = new Set<string>();
  for (const event of round.events)
    for (const was of copy.instances) {
      if (!rc.instantiated(was.id)) continue;
      for (const part of partsOf(ctx.pack, was)) {
        if (part.when.kind !== 'trigger') continue;
        // One death under several causes is one death to what it opens.
        const once = keyOf(was, part) + '/' + event.kind + '/' + event.subject + '/' + (event.actor ?? '');
        if (seen.has(once)) continue;
        const scope = scopeOf(ctx, copy, rc, answers, was, part, { event });
        if (!opens(scope, part.when.on, event) || !rc.presents(was.id)) continue;
        seen.add(once);
        const x = ctx.world.instances.find((i) => i.id === was.id) ?? was;
        if (part.once) {
          if (x.spentParts?.includes(part.id)) continue;
          x.spentParts = [...(x.spentParts ?? []), part.id];
        }
        const works = rc.functional(was.id);
        ctx.say(
          who(ctx, was) +
            ' ability comes up, judged before the event: ' +
            (works ? 'functional' : 'not functional, so nothing follows (P3)') +
            '.',
        );
        if (!works || (part.if !== undefined && !holds(scope, part.if)) || !part.effects) continue;
        let chosen: Answer[] = [],
          open = false;
        if (part.choose && part.choose.length > 0) {
          const given = answers[keyOf(was, part)],
            wrong = Array.isArray(given) ? misChosen(copy, ctx.pack, was, part, [given], true) : null;
          if (wrong) refuse(ctx, wrong);
          const declined = Array.isArray(given) && !wrong && !!part.choose[0]?.optional && !given[0];
          open =
            !declined &&
            (!Array.isArray(given) ||
              wrong !== null ||
              part.choose.some((choice, at) => !choice.optional && !given[at]));
          if (Array.isArray(given) && !wrong) chosen = given;
          if (declined) {
            ctx.world.asked.push({ key: keyOf(was, part), instance: was.id, part: part.id, open: false });
            ctx.say('The choice for ' + who(ctx, was) + ' ability is declined.');
            continue;
          }
        }
        opened.push({ was, part, scope, event, chosen, open });
      }
    }
  const due: Due[] = [];
  for (const one of opened) {
    const fixed = fixedBy(one, opened);
    if (fixed) {
      if (one.chosen[0]?.player !== fixed.player)
        ctx.say(
          'The choice for ' +
            who(ctx, one.was) +
            ' agrees with ' +
            who(ctx, fixed.by.was) +
            ': ' +
            nameOf(ctx.world, fixed.player) +
            ' (P14).',
        );
      one.chosen = [{ player: fixed.player }, ...one.chosen.slice(1)];
      one.open = false;
    }
    if ((one.part.choose?.length ?? 0) > 0)
      ctx.world.asked.push({
        key: keyOf(one.was, one.part),
        instance: one.was.id,
        part: one.part.id,
        open: one.open,
        ...(one.open ? { halts: true } : {}),
      });
    if (one.open) {
      ctx.say('The Storyteller has a choice to make for ' + who(ctx, one.was) + ' (E6).');
      continue;
    }
    for (const effect of one.part.effects ?? [])
      due.push({ x: one.was, part: one.part, effect, chosen: one.chosen, event: one.event });
  }
  return due;
};

/** What stands, read where the step has come to rest (L46): each clause, and each grant, at most once a step. */
const atRest = (ctx: Ctx, given: Set<string>, answers: Answers, midway = false): Due[] => {
  const { world, pack } = ctx,
    due: Due[] = [];
  // P6: a selection held to a constraint is kept while the constraint holds.
  let replaced = false;
  for (const x of world.instances)
    for (const part of x.gone ? [] : partsOf(pack, x)) {
      if (!grantOf(part) || pickOf(part)?.inPlay !== false) continue;
      for (const y of grantsOf(world, x, part))
        if (!y.gone && y.phantom === 'no' && world.players.some((p) => p.character === y.ability)) {
          y.gone = true;
          y.lost = 'what was selected is now in play (P6)';
          replaced = true;
          ctx.say(who(ctx, x) + ' grant is of a character now in play: it is replaced, and selected again (P6).');
        }
    }
  if (replaced) resettle(ctx, world.active);
  // A13: the delegates of a compound ability are made where the step that made it comes to rest, if it
  // functions there, and never otherwise. While the table is being laid nothing is judged: an ability
  // made at setup is judged as the game begins.
  if (world.clock.phase !== 'setup') {
    const born = reading(world);
    for (const x of [...world.instances]) {
      const delegates = characterOf(pack, x.ability)?.delegates ?? [];
      if (x.judged || x.gone || x.delegate !== undefined || x.phantom === 'pending' || delegates.length === 0) continue;
      x.judged = true;
      if (born.functional(x.id))
        for (const delegate of delegates)
          instance(ctx, x.ability, x.holder, x.id, 'semi', { ignoresOwnDroison: true, delegate: delegate.id });
      else if (x.phantom === 'no')
        ctx.say(who(ctx, x) + ' ability is not working as it is made: it places no reminder, now or later (A13).');
    }
  }
  const r = reading(world);
  for (const x of world.instances) {
    if (!r.instantiated(x.id)) continue;
    for (const part of partsOf(pack, x)) {
      const key = keyOf(x, part),
        scope = scopeOf(ctx, world, r, answers, x, part),
        grant = grantOf(part),
        pick = pickOf(part),
        selection = answers[key],
        chosen = Array.isArray(selection) && selection[0]?.character ? selection : null;
      if (grant && (part.when.kind === 'creation' || part.when.kind === 'standing')) {
        if (given.has(key)) continue;
        if (!pick) {
          // What is granted is read off the game: made, and kept in step with it, while the granter functions.
          const want = whatOf(scope, grant.ability),
            real = grantsOf(world, x, part).filter((y) => !y.gone && y.phantom === 'no');
          if (
            want !== null &&
            r.functional(x.id) &&
            recipients(scope, grant.to).some((id) => !real.some((y) => y.holder === id && y.ability === want))
          ) {
            given.add(key);
            due.push({ x, part, effect: grant, chosen: [] });
          }
          continue;
        }
        if (!owed(world, r, pack, x, part) || !r.presents(x.id)) continue;
        if (!chosen) {
          world.asked.push({ key, instance: x.id, part: part.id, open: true });
          continue;
        }
        given.add(key);
        world.asked.push({ key, instance: x.id, part: part.id, open: false });
        if (r.functional(x.id)) for (const effect of part.effects ?? []) due.push({ x, part, effect, chosen });
        else pretend(ctx, x, part, { ...scope, chosen, pick: chosen[0]?.character ?? null });
        continue;
      }
      if (part.when.kind === 'creation' && !x.met?.includes(part.id)) {
        // What an ability does on being made waits for the first rest it functions at (P2). A choice
        // it needs is the Storyteller's or the holder's to make, and stays owed until it is run; a
        // selection alone may be given with the step.
        if (part.choose?.length || pick) {
          if (!r.presents(x.id) || (part.if !== undefined && !holds(scope, part.if))) continue;
          if (!chosen || part.choose?.length) {
            world.asked.push({ key, instance: x.id, part: part.id, open: true });
            continue;
          }
          x.met = [...(x.met ?? []), part.id];
          world.asked.push({ key, instance: x.id, part: part.id, open: false });
          if (r.functional(x.id)) for (const effect of part.effects ?? []) due.push({ x, part, effect, chosen });
          else pretend(ctx, x, part, { ...scope, chosen, pick: chosen[0]?.character ?? null });
        } else if (part.effects?.length && r.functional(x.id) && (part.if === undefined || holds(scope, part.if))) {
          x.met = [...(x.met ?? []), part.id];
          for (const effect of part.effects) due.push({ x, part, effect, chosen: [] });
        }
        continue;
      }
      // While the table is being laid nothing has happened yet: a standing clause is read once the game is on.
      // Nor is one read between a choice and what the choice does: the step has not come to rest (E2).
      if (part.when.kind !== 'rest' || midway || given.has(key) || !r.functional(x.id) || world.clock.phase === 'setup')
        continue;
      if (!holds(scope, part.when.while)) continue;
      given.add(key);
      ctx.say('At rest, ' + who(ctx, x) + ' standing clause holds (E2).');
      for (const effect of part.effects ?? []) due.push({ x, part, effect, chosen: [] });
    }
  }
  return due;
};

/**
 * Runs a step to its end. `start` is the settled state the first round judges on: the state before
 * the happening, so that what an event sets off is judged before it. `midway`: this is the part of a
 * step between a choice and what the choice does, so no standing clause is read where it settles.
 */
export const saturate = (ctx: Ctx, start: World, answers: Answers, first: Wave, midway = false): void => {
  const given = new Set<string>();
  let wave = first,
    copy = start;
  for (let n = 1; n <= 40; n += 1) {
    if (empty(wave)) {
      const due = atRest(ctx, given, answers, midway);
      if (due.length === 0) return;
      wave = { hits: [], due, events: [] };
      copy = structuredClone(ctx.world);
    }
    const round: Round = {
      ctx,
      copy,
      rc: reading(copy),
      answers,
      events: [...wave.events],
      hits: [...wave.hits],
      next: noWave(),
      changed: new Set(),
    };
    for (const due of wave.due) applyEffect(round, due);
    resolveAll(round);
    resettle(ctx, ctx.world.active);
    ctx.world.rounds = n;
    wave = { hits: round.next.hits, due: [...round.next.due, ...triggered(round)], events: [] };
    copy = structuredClone(ctx.world);
  }
  ctx.say('The step did not come to rest.');
};

/**
 * A part is run by hand: a call at its place or by day, a permission used, the choice a creation or a
 * death asks for, a grant or a belief with its selection. The choices are protocol, made and recorded
 * whether or not the ability works (P1). A choice of a player is an event of its own, and what it sets
 * off lands before the effect is judged (P13); an overriding kill is judged with the choice instead
 * (K7). Gives the round that applies the effects and the state it is judged on, or nothing if no
 * effect follows.
 */
export const call = (
  ctx: Ctx,
  before: World,
  run: { instance: string; part: string; choices?: Answer[] },
  answers: Answers,
): { wave: Wave; start: World } | null => {
  const { world, pack, say } = ctx,
    x = world.instances.find((i) => i.id === run.instance),
    part = x && partsOf(pack, x).find((p) => p.id === run.part);
  if (!x || !part) {
    refuse(ctx, 'No such part here.');
    return null;
  }
  const when = part.when,
    grant = grantOf(part);
  if (when.kind === 'standing' || when.kind === 'rest' || (when.kind === 'trigger' && when.on.event !== 'learnsDead')) {
    refuse(ctx, 'That part comes up by itself; it is not something to run.');
    return null;
  }
  const chosen = run.choices ?? [],
    label = who(ctx, x),
    was = reading(before);
  if (part.once && x.spentParts?.includes(part.id)) {
    refuse(ctx, label + ' ability has already been used.');
    return null;
  }
  if (!was.presents(x.id)) {
    refuse(ctx, label + ' ability is not called, so nothing happens (A6).');
    return null;
  }
  if (part.choose?.[0]?.optional && !chosen[0]) {
    say(nameOf(world, x.holder) + ' declines.');
    // The occasion is met all the same (P1): they were called, and chose nobody.
    if (when.kind === 'night' || when.kind === 'day')
      record(world, { event: 'called', by: x.holder, instance: x.id, part: part.id });
    return null;
  }
  if (pickOf(part) && selected(part, chosen) === null) {
    say('The Storyteller has a character to select for ' + label + ' (E6).');
    return null;
  }
  if (grant && !owed(before, was, pack, x, part)) {
    say('No grant is owed by ' + label + ' ability.');
    return null;
  }
  // A permission that turns on a condition is there only while it holds. Madness is not read: using
  // the permission is the Storyteller's judgement of it (D9).
  if (
    when.kind === 'may' &&
    when.while !== undefined &&
    !JSON.stringify(when.while).includes('"mad"') &&
    !holds(scopeOf(ctx, before, was, answers, x, part, { chosen }), when.while)
  ) {
    say('Its condition does not hold, so there is nothing to use.');
    return null;
  }
  if (part.once) x.spentParts = [...(x.spentParts ?? []), part.id];
  // A grant is no commitment: it is met when it is made, not when its protocol runs (P5).
  if (when.kind === 'creation' && !grant) x.met = [...(x.met ?? []), part.id];
  record(world, { event: 'called', by: x.holder, instance: x.id, part: part.id });
  const events: Occurrence[] = [];
  (part.choose ?? []).forEach((choice, at) => {
    const answer = chosen[at];
    if (!answer) return;
    record(world, {
      event: 'chose',
      by: x.holder,
      instance: x.id,
      part: part.id,
      ...(answer.player ? { player: answer.player } : {}),
      ...(answer.character ? { character: answer.character } : {}),
    });
    if (choice.by === 'holder' && answer.player)
      events.push({ kind: 'chooses', subject: answer.player, actor: x.holder });
  });
  const overriding = (part.effects ?? []).some((effect) => effect.do === 'kill' && effect.overrides);
  let start = before;
  if (events.length > 0 && !overriding) {
    saturate(ctx, before, answers, { hits: [], due: [], events }, true);
    start = structuredClone(world);
  }
  const judged = reading(start),
    works = judged.functional(x.id),
    event: Occurrence | undefined = when.kind === 'trigger' ? { kind: 'learnsDead', subject: x.holder } : undefined,
    rest: Wave = { hits: [], due: [], events: overriding ? events : [] },
    scope = scopeOf(ctx, start, judged, answers, x, part, { chosen, event });
  say(
    nameOf(world, x.holder) +
      ' (' +
      abilityName(pack, x.ability) +
      '): ' +
      (part.label ?? part.id) +
      (works
        ? '.'
        : '. The ability is not functional: the protocol runs' +
          (part.once ? ', it is spent,' : '') +
          ' and nothing follows (P1, P3).'),
  );
  if (!works) {
    pretend(ctx, x, part, scope);
    return { wave: rest, start };
  }
  if (part.if !== undefined && !holds(scope, part.if)) {
    say('Its condition does not hold, so nothing follows.');
    return { wave: rest, start };
  }
  return { wave: { ...rest, due: (part.effects ?? []).map((effect) => ({ x, part, effect, chosen, event })) }, start };
};

/**
 * Who has won is read when a step ends (theory W): the side an ability gave it to, else the first
 * condition that holds of a side no functional ability holds back; and the other side instead while
 * a functional ability turns the result over.
 */
export const judgeWin = (ctx: Ctx, was: string | null): void => {
  const { world, pack } = ctx;
  if (world.clock.phase === 'setup') return;
  const r = reading(world),
    scope: Scope = { world, r, pack },
    held = new Set<string>();
  for (const x of world.instances) {
    if (!r.functional(x.id)) continue;
    for (const part of partsOf(pack, x)) {
      if (part.when.kind !== 'standing') continue;
      const mine = scopeOf(ctx, world, r, {}, x, part);
      if (part.if && !holds(mine, part.if)) continue;
      for (const effect of part.effects ?? []) {
        const side = effect.do === 'holdWin' ? sideOf(ctx, mine, effect.side) : null;
        if (side !== null) held.add(side);
      }
    }
  }
  const side = world.decided ?? pack.wins?.find((win) => !held.has(win.side) && holds(scope, win.when))?.side ?? null,
    turned =
      world.instances.filter(
        (x) =>
          r.functional(x.id) &&
          partsOf(pack, x).some((part) => (part.effects ?? []).some((effect) => effect.do === 'swapWin')),
      ).length %
        2 ===
      1;
  world.over = side !== null && turned ? otherSide(pack, side) : side;
  if (world.over !== null && world.over !== was) ctx.say('The ' + world.over + ' team wins.');
};
