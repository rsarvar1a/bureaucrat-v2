// What the assistant proposes is written by name (players as they are called, characters as they are
// spelt) and turned into the engine's mutations here, against the state each step lands on. Nothing
// is applied unless every step of a proposal resolves.

import { dayOf } from '../engine/day';
import { reading } from '../engine/derive';
import { offClock } from '../engine/mutate';
import { asksInStep, legacyOf, offersOf, sharersOf, type Slot } from '../engine/offer';
import { haltOf, misChosen, partsOf, pickOf, takings } from '../engine/step';
import type { Tree } from '../engine/tree';
import {
  STORYTELLER,
  type Answer,
  type Answers,
  type CheckpointSeat,
  type Instance,
  type Mutation,
  type Until,
  type World,
} from '../engine/types';
import { characterOf, typeOf, type Character, type Rulepack } from '../pack/types';

export type Step = {
  do?: unknown;
  player?: unknown;
  character?: unknown;
  action?: unknown;
  target_player?: unknown;
  target_character?: unknown;
  targets?: unknown;
  cause?: unknown;
  storyteller?: unknown;
  source_player?: unknown;
  to?: unknown;
  alignment?: unknown;
  until?: unknown;
  name?: unknown;
  text?: unknown;
  seats?: unknown;
  option?: unknown;
  ask?: unknown;
  with?: unknown;
};

/** What the assistant may propose. */
export const STEP_KINDS = [
  'clock',
  'act',
  'note',
  'nominate',
  'vote',
  'execute',
  'add',
  'leave',
  'swap',
  'table',
  'pick',
] as const;
/**
 * Effects made by hand, around the model: a droison with no ability behind it, a field ended early,
 * a death, a revival, a change of character or of side that nothing in play brought about. They are
 * the user's escape hatches, in the Actions window and the palette. They resolve here too, but the
 * assistant is not offered them and is refused them: what it proposes is play, so a state it reaches
 * is one a game reaches. Passing `hatches` opens them. The same holds of a table set whole: without
 * the hatches it only lays the table before the first night, everyone alive and on their own side.
 */
export const HATCHES = ['droison', 'end', 'kill', 'revive', 'become', 'align'] as const;
/** How each comes about in play, said to the assistant when it asks for one by hand. */
const BY_PLAY: Record<(typeof HATCHES)[number], string> = {
  droison: 'a droison comes from an ability acting (do: act) and ends when the model says it does',
  end: 'a droison comes from an ability acting (do: act) and ends when the model says it does',
  kill: 'a death comes from an ability acting (do: act) or from an execution (do: execute)',
  revive: 'a player comes back to life only by an ability acting (do: act)',
  become: 'a player changes character only by an ability acting (do: act)',
  align: 'a player changes side only by an ability acting (do: act)',
};

type Resolved = { ok: true; mutation: Mutation } | { ok: false; error: string };
const fail = (error: string): Resolved => ({ ok: false, error });
const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const str = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);

/** A player by what they are called: exactly, or else the only one the text begins or is part of. */
export const playerNamed = (world: World, raw: unknown): World['players'][number] | string => {
  const name = str(raw);
  if (!name) return 'no player was named';
  const want = plain(name),
    exact = world.players.filter((p) => plain(p.name) === want);
  const near =
    exact.length > 0
      ? exact
      : world.players.filter(
          (p) => plain(p.name).startsWith(want) || plain(p.name).includes(want) || want.includes(plain(p.name)),
        );
  if (near.length === 1) return near[0]!;
  const names = world.players.map((p) => p.name).join(', ') || 'nobody';
  return near.length === 0
    ? 'no player is called "' + name + '" (at the table: ' + names + ')'
    : '"' + name + '" could be ' + near.map((p) => p.name).join(' or ');
};

/** A character by id or name, however it is spelt (a Discord emoji name such as :poisoner: included). */
export const characterNamed = (pack: Rulepack, raw: unknown): Character | string => {
  const name = str(raw);
  if (!name) return 'no character was named';
  const want = plain(name.replace(/^<?:([^:]+):.*$/, '$1'));
  return (
    pack.characters.find((c) => plain(c.id) === want || plain(c.name) === want) ??
    'this rulepack has no character "' + name + '"'
  );
};

/** A droison field in words: whose ability it comes from and whom it lies on. */
export const fieldSays = (world: World, pack: Rulepack, f: World['fields'][number]): string => {
  const nameOf = (id: string | null) => world.players.find((x) => x.id === id)?.name ?? '?',
    source = world.instances.find((x) => x.id === f.source);
  return (
    (source
      ? (characterOf(pack, source.ability)?.name ?? source.ability) + ' (' + nameOf(source.holder) + ')'
      : 'outside') +
    ' -> ' +
    (f.target.kind === 'player'
      ? nameOf(f.target.id)
      : f.target.kind === 'players'
        ? f.target.ids.map(nameOf).join(', ')
        : 'whoever is the ' + (characterOf(pack, f.target.character)?.name ?? f.target.character))
  );
};

/** One of the arrangements of fields the settling could have taken: which fields it holds in force. */
export const arrangementSays = (world: World, pack: Rulepack, active: string[]): string =>
  active.length === 0
    ? 'no field in force'
    : active
        .map((id) => world.fields.find((f) => f.id === id))
        .map((f) => (f ? fieldSays(world, pack, f) : '?'))
        .join(' and ');

const UNTIL: Record<string, Until | null> = {
  dusk: { point: 'dusk', count: 1 },
  night: { point: 'night', count: 1 },
  ended: null,
};

/**
 * A numbered alternative a step turns on, named so it can be written before the step has run:
 * `Holder/part/registers/Player` (how Player registers to that part of Holder's ability),
 * `Holder/part/prevent` (a death it may spare), `Holder/part/either`, and `Player/answers` (which
 * of several abilities answers a kill of Player). `Holder:character` says which ability of several.
 */
export const askName = (world: World, key: string): string => {
  const [head, ...rest] = key.split('/') as [string, ...string[]],
    name = (id: string) => world.players.find((p) => p.id === id)?.name ?? id,
    x = world.instances.find((i) => i.id === head),
    several = x ? world.instances.filter((i) => i.holder === x.holder && !i.gone).length > 1 : false;
  return [
    x ? name(x.holder) + (several ? ':' + x.ability : '') : name(head),
    ...rest.map((word, at) => (rest[at - 1] === 'registers' ? name(word) : word)),
  ].join('/');
};
export const askKey = (
  world: World,
  pack: Rulepack,
  raw: unknown,
): { ok: true; key: string } | { ok: false; error: string } => {
  const text = str(raw),
    [head, ...rest] = (text ?? '').split('/').map((word) => word.trim()) as [string, ...string[]],
    no = (error: string) => ({ ok: false as const, error });
  if (!text || rest.length === 0)
    return no('ask is written as the state lists it, such as "Name/part/registers/Other"');
  const [who, which] = head.split(':') as [string, string | undefined],
    p = playerNamed(world, who);
  if (typeof p === 'string') return no(p);
  const tail: string[] = [];
  for (const [at, word] of rest.entries()) {
    if (rest[at - 1] !== 'registers') tail.push(word);
    else {
      const read = playerNamed(world, word);
      if (typeof read === 'string') return no(read);
      tail.push(read.id);
    }
  }
  if (rest[0] === 'answers') return { ok: true, key: [p.id, ...tail].join('/') };
  const wanted = which === undefined ? null : characterNamed(pack, which);
  if (typeof wanted === 'string') return no(wanted);
  const held = world.instances.filter((x) => x.holder === p.id && !x.gone),
    // The one of them that has the part named: an ability, or a delegate of it (A13).
    x =
      held.find((i) => (!wanted || i.ability === wanted.id) && partsOf(pack, i).some((part) => part.id === rest[0])) ??
      (wanted ? held.find((i) => i.ability === wanted.id) : held[0]);
  return x ? { ok: true, key: [x.id, ...tail].join('/') } : no(p.name + ' has no such ability');
};

/**
 * The Storyteller's choices inside a step, as the assistant writes them: whose ability asks, and whom
 * or what is chosen. They go with the step that sets the ability off.
 */
const choicesOf = (world: World, pack: Rulepack, raw: unknown): Answers | string => {
  if (raw === undefined || raw === null) return {};
  if (!Array.isArray(raw)) return 'storyteller is a list of choices';
  const answers: Answers = {};
  for (const one of raw as Step[]) {
    if (one?.ask !== undefined) {
      // One of the numbered alternatives a step turns on: how a player registers, a death spared, which ability answers.
      const key = askKey(world, pack, one.ask),
        option = typeof one.option === 'number' ? one.option : Number.NaN;
      if (!key.ok) return 'storyteller: ' + key.error;
      if (!Number.isInteger(option) || option < 1)
        return 'storyteller: ' + String(one.ask) + ' needs option, a number from 1';
      answers[key.key] = option - 1;
      continue;
    }
    const p = playerNamed(world, one?.player);
    if (typeof p === 'string') return 'storyteller: ' + p;
    const named = one.character === undefined ? null : characterNamed(pack, one.character);
    if (typeof named === 'string') return 'storyteller: ' + named;
    const asking = world.instances
      .filter((x) => x.holder === p.id && !x.gone && (!named || x.ability === named.id))
      .flatMap((x) =>
        partsOf(pack, x)
          // What a trigger asks, and the selection a grant made again inside a step leaves to the Storyteller (P5d).
          .filter((part) => asksInStep(part) || (part.when.kind === 'creation' && pickOf(part) !== undefined))
          .map((part) => ({ x, part })),
      )
      .filter(({ part }) => str(one.action) === null || plain(part.id) === plain(str(one.action)!));
    if (asking.length !== 1)
      return (
        'storyteller: ' +
        (asking.length === 0
          ? 'no ability of ' + p.name + ' asks for a choice inside a step'
          : 'name which with action: ' + asking.map(({ part }) => part.id).join(', '))
      );
    const { x, part } = asking[0]!,
      chosen: Answer[] = [],
      // Several players are given in order (the Barber's two); one alone may be target_player.
      players = Array.isArray(one.targets)
        ? [...(one.targets as unknown[])]
        : one.target_player === undefined
          ? []
          : [one.target_player];
    for (const slot of [
      ...(part.choose ?? []).map((choice) => ({ of: choice.of, optional: choice.optional === true })),
      ...(pickOf(part) ? [{ of: 'character' as const, optional: false }] : []),
    ]) {
      const raw = slot.of === 'player' ? players.shift() : one.target_character;
      // A choice that may be declined, with nothing given: declined, and what is given ends there.
      if ((raw === undefined || raw === null) && slot.optional) break;
      const target = slot.of === 'player' ? playerNamed(world, raw) : characterNamed(pack, raw);
      if (typeof target === 'string') return 'storyteller, ' + part.id + ': ' + target;
      chosen.push(slot.of === 'player' ? { player: target.id } : { character: target.id });
    }
    answers[x.id + '/' + part.id] = chosen;
  }
  return answers;
};

/** The choices a step gives for these slots, in order: players from targets or target_player, a character from target_character. */
const chosenFor = (world: World, pack: Rulepack, step: Step, slots: Slot[], what: string): Answer[] | string => {
  const players = Array.isArray(step.targets)
      ? [...(step.targets as unknown[])]
      : step.target_player === undefined
        ? []
        : [step.target_player],
    several = slots.filter((slot) => slot.choice.of === 'player').length > 1,
    choices: Answer[] = [];
  for (const slot of slots) {
    const raw = slot.choice.of === 'player' ? players.shift() : step.target_character;
    if (raw === undefined || raw === null) {
      if (!slot.choice.optional)
        return (
          what +
          ' needs ' +
          (slot.choice.of === 'character'
            ? 'target_character'
            : several
              ? 'targets: every player chosen, in order'
              : 'target_player')
        );
      choices.push(null);
    } else if (slot.choice.of === 'player') {
      const target = playerNamed(world, raw);
      if (typeof target === 'string') return 'target_player: ' + target;
      choices.push({ player: target.id });
    } else {
      const target = characterNamed(pack, raw);
      if (typeof target === 'string') return 'target_character: ' + target;
      choices.push({ character: target.id });
    }
  }
  return choices;
};

export const resolveStep = (world: World, pack: Rulepack, step: Step, hatches = false): Resolved => {
  // A choice of the step before is still open: nothing is built on that state (E6).
  const halted = haltOf(world, pack);
  if (halted)
    return fail(
      halted +
        ' Propose that step again from the step before it (from: its number less one), with the choice in storyteller',
    );
  const resolved = resolveBare(world, pack, step, hatches);
  if (!resolved.ok) return resolved;
  const answers = choicesOf(world, pack, step.storyteller);
  if (typeof answers === 'string') return fail(answers);
  return Object.keys(answers).length === 0
    ? resolved
    : { ok: true, mutation: { ...resolved.mutation, answers: { ...resolved.mutation.answers, ...answers } } };
};

const resolveBare = (world: World, pack: Rulepack, step: Step, hatches: boolean, nested = false): Resolved => {
  const kind = str(step.do);
  if (!hatches && (HATCHES as readonly string[]).includes(kind ?? ''))
    return fail(
      kind +
        ' is not something to do by hand: ' +
        BY_PLAY[kind as (typeof HATCHES)[number]] +
        '. If the ability is not modelled, record a note and say the model does not cover it',
    );
  const who = () => playerNamed(world, step.player);
  switch (kind) {
    case 'clock': {
      if (step.to !== 'night' && step.to !== 'day' && step.to !== 'dusk')
        return fail('clock needs to: night, day or dusk');
      // The phases follow one another, and a night is not left while a place of it is owed (S5).
      const off = offClock(world, pack, step.to);
      return off ? fail(off) : { ok: true, mutation: { type: 'clock', to: step.to } };
    }
    case 'note': {
      const text = str(step.text);
      if (!text) return fail('a note needs text');
      const about = step.character === undefined ? null : characterNamed(pack, step.character);
      return {
        ok: true,
        mutation: { type: 'note', text, character: about && typeof about !== 'string' ? about.id : null },
      };
    }
    case 'add': {
      const name = str(step.name),
        character = characterNamed(pack, step.character);
      if (typeof character === 'string') return fail(character);
      // A character the Storyteller holds is put on the table as it is: nobody is seated.
      if (typeOf(pack, character.id)?.storyteller)
        return { ok: true, mutation: { type: 'hold', character: character.id } };
      if (!name) return fail('add needs a name');
      return { ok: true, mutation: { type: 'addPlayer', name, character: character.id } };
    }
    case 'kill':
    case 'revive':
    case 'leave': {
      const p = who();
      if (typeof p === 'string') return fail(p);
      if (kind === 'kill' && !p.alive) return fail(p.name + ' is already dead');
      if (kind === 'revive' && p.alive) return fail(p.name + ' is alive');
      if (kind === 'kill' && step.cause !== undefined && step.cause !== 'execution')
        return fail('cause is "execution", or left out for a death that is simply put in');
      return {
        ok: true,
        mutation:
          kind === 'kill' && step.cause === 'execution'
            ? // By day it is the day's execution, which is recorded as one whether or not it kills.
              world.clock.phase === 'day'
              ? { type: 'execute', player: p.id }
              : { type: 'kill', player: p.id, cause: { by: 'execution' } }
            : { type: kind, player: p.id },
      };
    }
    case 'nominate': {
      const by = who(),
        whom = playerNamed(world, step.target_player);
      if (typeof by === 'string') return fail(by);
      if (typeof whom === 'string') return fail('target_player: ' + whom);
      if (world.clock.phase !== 'day')
        return fail('nominations are made by day: move the clock first (do: clock, to: day)');
      return { ok: true, mutation: { type: 'nominate', by: by.id, whom: whom.id } };
    }
    case 'vote': {
      const open = dayOf(world).open;
      if (!open) return fail('no nomination is open to vote on: do: nominate first');
      const voters: string[] = [];
      for (const raw of Array.isArray(step.targets) ? (step.targets as unknown[]) : []) {
        const voter = playerNamed(world, raw);
        if (typeof voter === 'string') return fail('targets: ' + voter);
        voters.push(voter.id);
      }
      return { ok: true, mutation: { type: 'vote', voters } };
    }
    case 'execute': {
      if (world.clock.phase !== 'day') return fail("the day's execution happens by day: move the clock first");
      if (step.player === undefined) {
        const today = dayOf(world);
        // An open nomination is closed by the step itself, with no more votes; the block is read after that.
        if (!today.block && !today.open) return fail('nobody is on the block: name the player, or have the vote first');
        return { ok: true, mutation: { type: 'execute' } };
      }
      const p = who();
      if (typeof p === 'string') return fail(p);
      return { ok: true, mutation: { type: 'execute', player: p.id } };
    }
    case 'become': {
      const p = who(),
        character = characterNamed(pack, step.character);
      if (typeof p === 'string') return fail(p);
      if (typeof character === 'string') return fail(character);
      return { ok: true, mutation: { type: 'setCharacter', player: p.id, character: character.id } };
    }
    case 'align': {
      const p = who(),
        alignment = str(step.alignment);
      if (typeof p === 'string') return fail(p);
      if (!alignment) return fail('align needs an alignment');
      return { ok: true, mutation: { type: 'setAlignment', player: p.id, alignment } };
    }
    case 'droison': {
      const p = who();
      if (typeof p === 'string') return fail(p);
      const until = str(step.until) ?? 'ended';
      if (!(until in UNTIL)) return fail('until is dusk, night or ended');
      let source: string | null = null;
      if (step.source_player !== undefined) {
        const from = playerNamed(world, step.source_player);
        if (typeof from === 'string') return fail(from);
        const ability = step.character === undefined ? from.character : characterNamed(pack, step.character);
        if (ability && typeof ability === 'string' && step.character !== undefined) return fail(ability);
        const id = typeof ability === 'object' && ability ? ability.id : (ability as string | null);
        source = world.instances.find((x) => x.holder === from.id && x.ability === id && !x.gone)?.id ?? null;
        if (!source) return fail(from.name + ' has no such ability to be the source');
      }
      return { ok: true, mutation: { type: 'droison', target: p.id, source, until: UNTIL[until] ?? null } };
    }
    case 'end': {
      // A field is named by whom it lies on (a player, or whoever is a character) and, where that
      // leaves more than one, by whose ability it comes from.
      const r = reading(world);
      const sourceOf = (id: string | null) => world.instances.find((x) => x.id === id);
      const says = (f: World['fields'][number]) => fieldSays(world, pack, f);
      let fields = world.fields.filter((f) => r.live(f));
      if (fields.length === 0) return fail('there is no droison field to end');
      const listed = () =>
        'the fields are: ' +
        world.fields
          .filter((f) => r.live(f))
          .map(says)
          .join('; ');
      if (step.player !== undefined) {
        const p = who();
        if (typeof p === 'string') return fail(p);
        fields = fields.filter((f) => f.target.kind === 'player' && f.target.id === p.id);
      } else if (step.target_character !== undefined) {
        const on = characterNamed(pack, step.target_character);
        if (typeof on === 'string') return fail(on);
        fields = fields.filter((f) => f.target.kind === 'character' && f.target.character === on.id);
      } else if (step.source_player === undefined)
        return fail('end needs player or target_character (whom the field is on); ' + listed());
      if (step.source_player !== undefined) {
        if (plain(String(step.source_player)) === 'outside') fields = fields.filter((f) => f.source === null);
        else {
          const from = playerNamed(world, step.source_player);
          if (typeof from === 'string') return fail('source_player: ' + from);
          const ability = step.character === undefined ? null : characterNamed(pack, step.character);
          if (typeof ability === 'string') return fail(ability);
          fields = fields.filter((f) => {
            const source = sourceOf(f.source);
            return source?.holder === from.id && (!ability || source.ability === ability.id);
          });
        }
      }
      if (fields.length === 0) return fail('no field fits that; ' + listed());
      if (fields.length > 1)
        return fail(
          'more than one field fits (' +
            fields.map(says).join('; ') +
            '): name its source with source_player, or "outside"',
        );
      return { ok: true, mutation: { type: 'endField', field: fields[0]!.id } };
    }
    case 'act': {
      // "Storyteller" is whoever holds what no player does (A14): a Fabled, a Loric.
      const p =
        plain(str(step.player) ?? '') === 'storyteller'
          ? { id: STORYTELLER, name: 'The Storyteller', character: null }
          : who();
      if (typeof p === 'string') return fail(p);
      const ability =
        step.character === undefined ? characterOf(pack, p.character) : characterNamed(pack, step.character);
      if (!ability) return fail(p.name + ' has no character');
      if (typeof ability === 'string') return fail(ability);
      const held = world.instances.filter((x) => x.holder === p.id && x.ability === ability.id && !x.gone);
      // The ability, or the delegate of it that has what is asked for (A13).
      const real = held.filter((x) => x.phantom === 'no'),
        every = pack.characters.map((c) => c.id),
        asked = str(step.action),
        offering = (x: Instance) => offersOf(world, pack, x, every),
        instance =
          (asked
            ? real.find((x) =>
                offering(x).some((o) => plain(o.part.id) === plain(asked) || plain(o.label) === plain(asked)),
              )
            : real.find((x) => offering(x).length > 0)) ??
          real.find((x) => x.delegate === undefined) ??
          real[0] ??
          held[0];
      if (!instance) return fail(p.name + ' does not have the ' + ability.name + ' ability');
      const offers = offering(instance),
        actions = legacyOf(pack, ability.id),
        names = [...offers.map((o) => o.part.id), ...actions.map((a) => a.id)];
      if (names.length === 0)
        return fail(
          'nothing the ' +
            ability.name +
            ' does is run by hand in the model: record it as a note, and say the model does not cover what it causes',
        );
      const wanted = str(step.action),
        fits = (id: string, label: string) => plain(id) === plain(wanted ?? '') || plain(label) === plain(wanted ?? '');
      // With no action named: the only one there is, else the only one whose occasion this is.
      const open = offers.filter((o) => o.barred === null && !o.spent);
      const offer = wanted
        ? offers.find((o) => fits(o.part.id, o.label))
        : names.length === 1
          ? offers[0]
          : open.length === 1
            ? open[0]
            : undefined;
      if (offer) {
        // Not its occasion, or a choice its words do not allow: said here, so the model can put it right.
        if (offer.barred !== null) return fail(offer.barred);
        const choices = chosenFor(world, pack, step, offer.slots, offer.part.id);
        if (typeof choices === 'string') return fail(choices);
        const wrong = misChosen(world, pack, instance, offer.part, takings(offer.part, choices));
        if (wrong) return fail(wrong);
        const answers: Answers = {};
        if (offer.options.length > 0) {
          const option = typeof step.option === 'number' ? step.option : Number.NaN;
          if (!Number.isInteger(option) || option < 1 || option > offer.options.length)
            return fail(
              offer.part.id +
                " ends in a choice of the Storyteller's; give option: " +
                offer.options.map((words, n) => n + 1 + ') ' + words).join('; '),
            );
          answers[instance.id + '/' + offer.part.id + '/either'] = option - 1;
        }
        // The abilities that share its place tonight are one tick (S1): each is given with this step,
        // in `with`; one that asks nothing is called without being named.
        const others: { instance: string; part: string; choices?: Answer[] }[] = [];
        if (!nested) {
          const given: Mutation[] = [];
          for (const one of Array.isArray(step.with) ? (step.with as Step[]) : []) {
            const also = resolveBare(world, pack, { ...one, do: 'act' }, hatches, true);
            if (!also.ok) return fail('with: ' + also.error);
            given.push(also.mutation);
          }
          for (const other of sharersOf(world, pack, offer, every)) {
            const mine = given.find(
              (m) => m.type === 'run' && m.instance === other.instance && m.part === other.part.id,
            );
            if (mine?.type === 'run') {
              others.push({ instance: mine.instance, part: mine.part, choices: mine.choices ?? [] });
              Object.assign(answers, mine.answers ?? {});
            } else if (other.slots.length === 0 && other.options.length === 0)
              others.push({ instance: other.instance, part: other.part.id, choices: [] });
            else {
              const sharer = world.instances.find((x) => x.id === other.instance),
                holder =
                  sharer?.holder === STORYTELLER ? 'Storyteller' : world.players.find((q) => q.id === sharer?.holder);
              return fail(
                (typeof holder === 'string' ? holder : (holder?.name ?? '?')) +
                  "'s " +
                  (characterOf(pack, sharer?.ability ?? null)?.name ?? '?') +
                  ' ability shares this place on the sheet, and the two are one tick (S1): give it in the same step, as with: [{player, character, action: ' +
                  other.part.id +
                  ', target_player or targets, target_character}]',
              );
            }
          }
          for (const m of given)
            if (m.type === 'run' && !others.some((o) => o.instance === m.instance && o.part === m.part))
              return fail(
                'with: only abilities that share this place on the sheet tonight are called in one step (S1)',
              );
        }
        return {
          ok: true,
          mutation: {
            type: 'run',
            instance: instance.id,
            part: offer.part.id,
            choices,
            ...(others.length > 0 ? { with: others } : {}),
            ...(Object.keys(answers).length > 0 ? { answers } : {}),
          },
        };
      }
      const action = wanted ? actions.find((a) => fits(a.id, a.label)) : names.length === 1 ? actions[0] : undefined;
      if (!action)
        return fail(
          'the ' +
            ability.name +
            ' has these actions: ' +
            [...new Set([...real.flatMap((x) => offering(x).map((o) => o.part.id)), ...names])].join(', '),
        );
      if (action.choose === 'player') {
        const target = playerNamed(world, step.target_player);
        if (typeof target === 'string') return fail('target_player: ' + target);
        return {
          ok: true,
          mutation: { type: 'act', instance: instance.id, action: action.id, choice: { player: target.id } },
        };
      }
      if (action.choose === 'character') {
        const target = characterNamed(pack, step.target_character);
        if (typeof target === 'string') return fail('target_character: ' + target);
        return {
          ok: true,
          mutation: { type: 'act', instance: instance.id, action: action.id, choice: { character: target.id } },
        };
      }
      return { ok: true, mutation: { type: 'act', instance: instance.id, action: action.id, choice: {} } };
    }
    case 'swap': {
      const a = who(),
        b = playerNamed(world, step.target_player);
      if (typeof a === 'string') return fail(a);
      if (typeof b === 'string') return fail('target_player: ' + b);
      if (a.id === b.id) return fail('swap needs two different players');
      return { ok: true, mutation: { type: 'swapSeats', a: a.id, b: b.id } };
    }
    case 'table': {
      // The whole table at once: the world is brought to agree with it, whatever was there.
      if (!Array.isArray(step.seats) || step.seats.length === 0) return fail('table needs seats, in seat order');
      // Once the game has begun that is a change by hand of everything at once: the user's, not the assistant's.
      if (!hatches && world.clock.phase !== 'setup')
        return fail(
          'table lays the table, before the first night. The game here has begun, and what changes now changes by play (do: act, nominate, vote, execute); for an example of your own, begin from: "start"',
        );
      const seats: CheckpointSeat[] = [];
      for (const [n, raw] of (step.seats as unknown[]).entries()) {
        const seat = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>,
          name = str(seat['name']);
        if (!name) return fail('seat ' + (n + 1) + ' needs a name');
        if (seats.some((s) => plain(s.name) === plain(name))) return fail('two seats are called ' + name);
        const character =
          seat['character'] === undefined || seat['character'] === null
            ? null
            : characterNamed(pack, seat['character']);
        if (typeof character === 'string') return fail('seat ' + (n + 1) + ': ' + character);
        const side = str(seat['alignment']),
          own = character ? (typeOf(pack, character.id)?.alignment ?? null) : null;
        // Nobody begins a game dead, or on a side that is not their character's own.
        if (!hatches && seat['dead'] === true)
          return fail(
            'seat ' +
              (n + 1) +
              ': nobody is seated dead. Seat ' +
              name +
              ' alive, and have them die in play (an execution, an ability)',
          );
        if (!hatches && side && plain(side) !== plain(own ?? ''))
          return fail(
            'seat ' +
              (n + 1) +
              ': a player is seated on their own side' +
              (own ? ' (' + own + ')' : '') +
              '. A change of side comes from an ability acting (do: act)',
          );
        seats.push({
          name,
          character: character?.id ?? null,
          alignment: side,
          alive: seat['dead'] !== true,
          droisoned: hatches && seat['droisoned'] === true,
        });
      }
      return { ok: true, mutation: { type: 'checkpoint', label: str(step.text) ?? 'table', seats } };
    }
    case 'pick': {
      const options = world.alternatives;
      if (options.length === 0)
        return fail('only one arrangement of fields is consistent here: there is nothing to pick');
      const n = typeof step.option === 'number' ? step.option : Number.NaN;
      if (!Number.isInteger(n) || n < 1 || n > options.length)
        return fail(
          'option is a number from 1 to ' +
            options.length +
            ': ' +
            options.map((o, k) => k + 1 + ') ' + arrangementSays(world, pack, o)).join('; '),
        );
      return { ok: true, mutation: { type: 'pick', active: options[n - 1]! } };
    }
    default:
      return fail('do is one of: ' + STEP_KINDS.join(', '));
  }
};

/**
 * Where a proposal begins: the user's cursor, the empty table, after a numbered step of their line,
 * or the end of the branch this turn has built. Pure.
 */
export const startOf = (
  tree: Tree,
  cursor: string,
  built: string | null,
  from: unknown,
): string | { error: string } => {
  if (from === undefined || from === null || from === '') return built ?? cursor;
  if (from === 'branch') return built ?? cursor;
  if (from === 'cursor') return cursor;
  if (from === 'start') return tree.root;
  const n =
    typeof from === 'number' ? from : typeof from === 'string' && /^\d+$/.test(from.trim()) ? Number(from) : Number.NaN;
  const path: string[] = [];
  for (let node = tree.nodes[cursor]; node; node = node.parent ? tree.nodes[node.parent] : undefined)
    path.unshift(node.id);
  if (!Number.isInteger(n) || n < 0 || n >= path.length)
    return {
      error:
        'from is "cursor", "start", "branch" or a step number from 0 to ' +
        (path.length - 1) +
        " (the steps of the user's line). Nothing in this call was applied.",
    };
  return path[n]!;
};
