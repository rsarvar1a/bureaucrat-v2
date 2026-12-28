// What can be done with an ability by hand, and what a step has left for the Storyteller to choose:
// the parts of an instance that are run (a call, a permission, a choice it owes), with whom or what
// each choice may be of. Pure; the panels, the palette and the assistant all offer from here.

import type { Choice, Effect, Part, What, Who } from '../pack/ability';
import { characterOf, type Action, type Rulepack } from '../pack/types';
import { reading } from './derive';
import {
  comesUp,
  haltOf,
  mayBe,
  owed,
  owing,
  partsOf,
  pickOf,
  placed,
  RUNS,
  spotOf,
  tellsAtPlace,
  untimely,
} from './step';
import type { Answer, Ask, Instance, Mutation, World } from './types';

/**
 * One choice of a part: who or what it may be of, in this state, before anything else is chosen at
 * the call (`roomAt` narrows it by the rest). `turn`: which taking of the part it belongs to (`times`).
 */
export type Slot = { choice: Choice; players: string[]; characters: string[]; turn: number };
export type Offer = {
  instance: string;
  part: Part;
  label: string;
  slots: Slot[];
  /** Where the part ends in one of several things, the Storyteller's to choose between: each in words. */
  options: string[];
  /** A once-only part that has been used. */
  spent: boolean;
  /** A choice the ability has owed since it was made. */
  owed: boolean;
  /** Why it is not to be run now (P15): it is not its occasion, or its occasion has been met. */
  barred: string | null;
};

/**
 * Run by hand: a call at night or by day, a permission, a creation's choice or the selection it leaves
 * to the Storyteller (a grant's, a belief's), the choice on learning of one's death.
 */
export const byHand = (part: Part): boolean =>
  part.when.kind === 'night' ||
  part.when.kind === 'day' ||
  part.when.kind === 'may' ||
  (part.when.kind === 'creation' && ((part.choose?.length ?? 0) > 0 || pickOf(part) !== undefined)) ||
  (part.when.kind === 'trigger' && part.when.on.event === 'learnsDead');
/** Comes up by itself inside a step, and turns on a choice of the Storyteller's given with the step. */
export const asksInStep = (part: Part): boolean =>
  part.when.kind === 'trigger' && part.when.on.event !== 'learnsDead' && (part.choose?.length ?? 0) > 0;

const runs = (effect: Effect): boolean =>
  RUNS.has(effect.do) &&
  (effect.do !== 'either' || effect.options.every((option) => option.every(runs))) &&
  (effect.do !== 'when' || [...effect.then, ...(effect.else ?? [])].every(runs));

/** The older actions of a character, offered while its parts are none to run by hand or use a verb not run yet. */
export const legacyOf = (pack: Rulepack, ability: string): Action[] => {
  const character = characterOf(pack, ability),
    parts = [...(character?.parts ?? []), ...(character?.delegates ?? []).flatMap((delegate) => delegate.parts)];
  if (parts.some(byHand) && parts.every((part) => (part.effects ?? []).every(runs))) return [];
  return character?.actions ?? [];
};

const whoWords = (who: Who): string => {
  if (who === 'holder') return 'the holder';
  if (who === 'chosen') return 'the player chosen';
  if (who === 'subject' || who === 'actor' || who === 'it') return 'the ' + who;
  if ('chosen' in who) return 'the ' + (['first', 'second', 'third'][who.chosen] ?? 'next') + ' player chosen';
  if ('marked' in who) return 'whoever is marked ' + who.marked;
  return 'those it names';
};
const whatWords = (what: What): string => {
  if (what === 'chosen') return 'the character chosen';
  if ('chosen' in what) return 'the ' + (['first', 'second', 'third'][what.chosen] ?? 'next') + ' character chosen';
  if ('of' in what) return 'what ' + whoWords(what.of) + ' is';
  if ('pick' in what) return "a character of the Storyteller's choosing";
  if ('noted' in what) return 'the character noted as ' + what.noted;
  if ('named' in what) return 'the character named';
  if ('first' in what) return what.first.map(whatWords).join(', else ');
  if ('if' in what) return whatWords(what.what) + ' (on a condition)';
  return what.character;
};
/** An effect in a few words, for telling alternatives apart. */
export const effectWords = (effect: Effect): string => {
  switch (effect.do) {
    case 'field':
      return (
        (effect.kind === 'droison' ? 'droisons ' : effect.kind + ' on ') +
        whoWords(effect.on) +
        (effect.until ? ' until ' + effect.until.point : '')
      );
    case 'kill':
    case 'revive':
      return effect.do + 's ' + whoWords(effect.on);
    case 'execute':
      return (
        'executes ' + whoWords(effect.on) + (effect.as === 'day' ? " as the day's execution" : ', and the day goes on')
      );
    case 'answer':
      return effect.with === 'nothing'
        ? 'does not die'
        : effect.with === 'seemDead'
          ? 'lives, and registers as dead'
          : whoWords(effect.with.kill) + ' dies instead';
    case 'change':
      return whoWords(effect.on) + ' becomes ' + whatWords(effect.to);
    case 'turn':
      return whoWords(effect.on) + ' changes side';
    case 'gain':
      return (
        (effect.by === 'storyteller' ? 'the Storyteller ' : '') + 'gains the ability of ' + whatWords(effect.ability)
      );
    case 'grant':
      return 'grants an ability';
    case 'believe':
      return 'believes they are another character';
    case 'either':
      return 'one of: ' + effect.options.map(optionWords).join(' / ');
    case 'when':
      return [effect.then, effect.else ?? []]
        .filter((list) => list.length > 0)
        .map(optionWords)
        .join(', or else ');
    case 'note':
      return effect.text;
    default:
      return effect.do;
  }
};
const optionWords = (option: Effect[]): string => option.map(effectWords).join(' and ') || 'nothing';
const optionsOf = (part: Part): string[] =>
  (part.effects ?? []).flatMap((effect) => (effect.do === 'either' ? effect.options.map(optionWords) : []));

/** The choices of a part, with the selection it leaves to the Storyteller after them. */
const choicesOf = (part: Part): Choice[] => {
  const pick = pickOf(part);
  return [
    ...(part.choose ?? []),
    ...(pick ? [{ by: 'storyteller' as const, of: 'character' as const, from: pick }] : []),
  ];
};
const slotsOf = (
  world: World,
  pack: Rulepack,
  x: Instance,
  part: Pick<Part, 'id'>,
  choices: Choice[],
  characters: string[],
  turn = 0,
): Slot[] => {
  const r = reading(world);
  return choices.map((choice) =>
    choice.of === 'player'
      ? {
          choice,
          turn,
          characters: [],
          players: world.players
            .filter((p) => mayBe(world, pack, x, part, choice, { player: p.id }, [], r))
            .map((p) => p.id),
        }
      : {
          choice,
          turn,
          players: [],
          characters: characters.filter((id) => mayBe(world, pack, x, part, choice, { character: id }, [], r)),
        },
  );
};

/** What stands at a place, as the answer it is. */
export const answerAt = (slot: Slot, picked: string | undefined): Answer =>
  picked ? (slot.choice.of === 'player' ? { player: picked } : { character: picked }) : null;

/** Places to be filled for one instance and part: an offer, a question, what a trigger left. */
export type Places = { instance: string; part: Pick<Part, 'id'>; slots: Slot[] };
/**
 * What one place may be of, with what stands at the others (P16): what the ability's words allow
 * given the rest of the call, and never a player chosen at another place of it.
 */
export const roomAt = (
  world: World,
  pack: Rulepack,
  places: Places,
  picked: (string | undefined)[],
  n: number,
): string[] => {
  const slot = places.slots[n],
    x = world.instances.find((i) => i.id === places.instance);
  if (!slot || !x) return [];
  if (slot.choice.of === 'character') return slot.characters;
  const chosen = places.slots.flatMap((other, k) => (other.turn === slot.turn ? [answerAt(other, picked[k])] : [])),
    taken = new Set(
      places.slots.flatMap((other, k) =>
        k !== n && other.choice.of === 'player' && !other.choice.again && picked[k] ? [picked[k]] : [],
      ),
    ),
    r = reading(world);
  return world.players
    .map((p) => p.id)
    .filter(
      (id) =>
        (slot.choice.again || !taken.has(id)) &&
        mayBe(world, pack, x, places.part, slot.choice, { player: id }, chosen, r),
    );
};
/** What the places stand at before anything is picked: the first each may be of, or nobody where it may be declined. */
export const standingAt = (world: World, pack: Rulepack, places: Places, given: (string | undefined)[]): string[] => {
  const picked = places.slots.map((_, n) => given[n] ?? '');
  places.slots.forEach((slot, n) => {
    if (given[n] !== undefined || slot.choice.optional) return;
    picked[n] = (slot.choice.of === 'player' ? roomAt(world, pack, places, picked, n) : slot.characters)[0] ?? '';
  });
  return picked;
};

/** The parts of an instance that may be run by hand from this state. `characters` are those a choice may name. */
export const offersOf = (world: World, pack: Rulepack, x: Instance, characters: string[]): Offer[] =>
  partsOf(pack, x)
    // What is run by hand, and what an ability at the table from the start is told at its place on the
    // first night (S4): a step of the night like any other, though nothing is chosen at it.
    .filter((part) => byHand(part) || (tellsAtPlace(x, part) && (pack.night?.first ?? []).includes(x.ability)))
    .map((part) => ({
      instance: x.id,
      part,
      label: part.label ?? part.id,
      // A part taken several times at one call asks for its choices each time (P13).
      slots: Array.from({ length: (part.choose?.length ?? 0) > 0 ? (part.times ?? 1) : 1 }).flatMap((_, turn) =>
        slotsOf(world, pack, x, part, choicesOf(part), characters, turn),
      ),
      // A choice of the step before still open (E6); not its occasion (P15); or an ability that is not
      // called: a husk, or one held down from afar (A6).
      barred:
        haltOf(world, pack) ??
        untimely(world, pack, x, part) ??
        (reading(world).presents(x.id) ? null : 'The ability is not called, so there is nothing of it to run (A6).'),
      options: optionsOf(part),
      spent: !!part.once && !!x.spentParts?.includes(part.id),
      owed:
        part.when.kind === 'creation' &&
        ((part.effects ?? []).some((effect) => effect.do === 'grant')
          ? owed(world, reading(world), pack, x, part)
          : !x.met?.includes(part.id)),
    }));

/**
 * The other calls owed at an offer's place tonight (S1): the abilities that share a place are one
 * tick, so they are given in the same step, each with its own choices.
 */
export const sharersOf = (world: World, pack: Rulepack, offer: Offer, characters: string[]): Offer[] => {
  const x = world.instances.find((i) => i.id === offer.instance);
  if (!x || world.clock.phase !== 'night' || !(comesUp(world, x, offer.part) || placed(offer.part))) return [];
  const at = spotOf(world, pack, x);
  if (at < 0) return [];
  return owing(world, pack)
    .filter((one) => one.at === at && !(one.x.id === x.id && one.part.id === offer.part.id))
    .flatMap((one) => offersOf(world, pack, one.x, characters).filter((other) => other.part.id === one.part.id));
};
/** What the night asks for next (S5): the calls of the first place still owed, which are one step. */
export const nextOf = (world: World, pack: Rulepack, characters: string[]): Offer[] => {
  const owed = owing(world, pack),
    first = owed[0];
  if (!first || haltOf(world, pack) !== null) return [];
  return (first.at < 0 ? [first] : owed.filter((one) => one.at === first.at)).flatMap((one) =>
    offersOf(world, pack, one.x, characters).filter((offer) => offer.part.id === one.part.id),
  );
};
/** A call as it is given: the choices for an offer, and which alternative where it ends in one. */
export type Call = { offer: Offer; choices: Answer[]; either?: number };
/** The calls of one place as the one step they are (S1): the first carries the rest. */
export const runOf = (calls: Call[]): Mutation | null => {
  const [first, ...rest] = calls;
  if (!first) return null;
  const answers = Object.fromEntries(
    calls.flatMap((call) =>
      call.either === undefined ? [] : [[call.offer.instance + '/' + call.offer.part.id + '/either', call.either]],
    ),
  );
  return {
    type: 'run',
    instance: first.offer.instance,
    part: first.offer.part.id,
    choices: first.choices,
    ...(rest.length > 0
      ? {
          with: rest.map((call) => ({
            instance: call.offer.instance,
            part: call.offer.part.id,
            choices: call.choices,
          })),
        }
      : {}),
    ...(Object.keys(answers).length > 0 ? { answers } : {}),
  };
};

export type Question = { ask: Ask; holder: string; ability: string; label: string; slots: Slot[]; options: string[] };
/**
 * The choices of the Storyteller's that the last step turned on, open or made: they are given with
 * the step itself, since what follows from them is part of it. A choice a creation owes is not
 * here; it is run by hand, as an offer.
 */
export const questionsOf = (world: World, pack: Rulepack, characters: string[]): Question[] =>
  world.asked.flatMap((ask) => {
    const x = world.instances.find((i) => i.id === ask.instance),
      part = x && partsOf(pack, x).find((p) => p.id === ask.part);
    if (!x || !part) return [];
    const either = ask.key.endsWith('/either');
    if (!either && !ask.options && !asksInStep(part)) return [];
    return [
      {
        ask,
        holder: x.holder,
        ability: x.ability,
        label: part.label ?? part.id,
        slots: either || ask.options ? [] : slotsOf(world, pack, x, part, part.choose ?? [], characters),
        options: ask.options ?? (either ? optionsOf(part) : []),
      },
    ];
  });
