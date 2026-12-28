// Every step that can be taken from a state, as a flat list to search: what the command palette
// offers. Pure. The words of a command are the words its step is headed by on the timeline.

import { dayOf } from './engine/day';
import { reading } from './engine/derive';
import { describe, offClock } from './engine/mutate';
import { legacyOf, offersOf, runOf, sharersOf, type Offer, type Slot } from './engine/offer';
import { haltOf } from './engine/step';
import { STORYTELLER, type Answer, type Mutation, type World } from './engine/types';
import { characterOf, typeOf, type Rulepack } from './pack/types';

export type StepCommand = {
  id: string;
  group: string;
  label: string;
  art: string | null;
  /** The ids of the players, abilities and fields it concerns: a scope keeps those about one of them. */
  about: string[];
  /** What else it may be found by. */
  words: string;
  mutation: Mutation;
};

/** Every way of filling these slots, or none where there are more than the palette lists. */
const waysOf = (slots: Slot[], most = 400): Answer[][] => {
  const lists = slots.map((slot): Answer[] =>
    slot.choice.of === 'player'
      ? slot.players.map((player) => ({ player }))
      : slot.characters.map((character) => ({ character })),
  );
  if (lists.reduce((count, list) => count * Math.max(list.length, 1), 1) > most) return [];
  // The players chosen at one call are different players (P16).
  const again = (at: number) => slots[at]?.choice.again === true;
  return lists.reduce<Answer[][]>(
    (sofar, list, at) =>
      sofar.flatMap((way) =>
        list
          .filter(
            (one) => !one?.player || again(at) || !way.some((other, k) => other?.player === one.player && !again(k)),
          )
          .map((one) => [...way, one]),
      ),
    [[]],
  );
};

/** The steps open from this state. `characters` are the ones a choice or a change may name (the script's). */
export const stepCommands = (world: World, pack: Rulepack, characters: string[]): StepCommand[] => {
  const r = reading(world),
    out: StepCommand[] = [];
  // A choice of the step before is still open: nothing is built on it (E6).
  if (haltOf(world, pack) !== null) return out;
  const add = (
    group: string,
    about: string[],
    mutation: Mutation,
    words: string,
    art: string | null = null,
    more = '',
  ) =>
    out.push({
      id: JSON.stringify(mutation),
      group,
      label: describe(world, mutation, pack) + more,
      art,
      about,
      words,
      mutation,
    });
  // The phases follow one another, and a night is not left while a place of it is owed (S5).
  for (const to of ['night', 'day', 'dusk'] as const)
    if (offClock(world, pack, to) === null) add('Time', [], { type: 'clock', to }, 'clock time phase');
  const today = dayOf(world),
    day = world.clock.phase === 'day';
  if (today.open) {
    // Who votes is chosen in the actions window; here the vote closes with nobody, or with everyone who may.
    add('The day', [today.open.whom], { type: 'vote', voters: [] }, 'vote votes tally close nomination');
    add('The day', [today.open.whom], { type: 'vote', voters: today.voters }, 'vote votes tally close everyone all');
  }
  if (day && !today.executed && today.block)
    add('The day', [today.block.whom], { type: 'execute' }, 'execute executed execution block day');
  // What of someone's abilities is run by hand: a player's, or the Storyteller's (A14).
  const abilitiesOf = (p: { id: string; name: string }) => {
    for (const x of world.instances.filter((i) => i.holder === p.id && r.instantiated(i.id))) {
      const ability = characterOf(pack, x.ability);
      for (const offer of offersOf(world, pack, x, characters)) {
        if (offer.spent || offer.barred !== null || r.husk(x.id)) continue;
        // The abilities that share its place are called in the same step (S1). The palette gives the
        // step where the others ask nothing; where they choose too, it is left to the actions window.
        const sharers = sharersOf(world, pack, offer, characters);
        if (sharers.some((other: Offer) => other.slots.length > 0 || other.options.length > 0)) continue;
        const options = offer.options.length > 0 ? offer.options.map((_, at) => at) : [null];
        // A part with more ways to run than the palette lists is left to the actions window.
        for (const choices of waysOf(offer.slots, Math.floor(400 / options.length)))
          for (const option of options)
            add(
              p.name,
              [p.id, x.id, ...choices.flatMap((choice) => (choice?.player ? [choice.player] : []))],
              runOf([
                { offer, choices, ...(option === null ? {} : { either: option }) },
                ...sharers.map((other) => ({ offer: other, choices: [] })),
              ])!,
              'act use ability run ' + offer.part.id + ' ' + offer.label + ' ' + (ability?.name ?? ''),
              x.ability,
              option === null ? '' : ' (' + offer.options[option] + ')',
            );
      }
      for (const action of legacyOf(pack, x.ability)) {
        if ((action.once && x.spent) || r.husk(x.id)) continue;
        const about = [p.id, x.id],
          words = 'act use ability ' + action.id + ' ' + action.label + ' ' + (ability?.name ?? '');
        if (action.choose === 'player')
          for (const target of world.players)
            add(
              p.name,
              [...about, target.id],
              { type: 'act', instance: x.id, action: action.id, choice: { player: target.id } },
              words,
              x.ability,
            );
        else if (action.choose === 'character')
          for (const character of characters)
            add(
              p.name,
              about,
              { type: 'act', instance: x.id, action: action.id, choice: { character } },
              words,
              x.ability,
            );
        else add(p.name, about, { type: 'act', instance: x.id, action: action.id, choice: {} }, words, x.ability);
      }
    }
  };
  world.players.forEach((p, n) => {
    abilitiesOf(p);
    if (p.alive) add(p.name, [p.id], { type: 'kill', player: p.id }, 'kill dies death', p.character);
    else add(p.name, [p.id], { type: 'revive', player: p.id }, 'revive resurrect alive', p.character);
    // By day an execution is the day's, of anyone, dead or not (D4, D5); at any other time it is a death by one.
    if (day) {
      if (!today.executed)
        add(p.name, [p.id], { type: 'execute', player: p.id }, 'execute executed execution day', p.character);
      for (const whom of world.players)
        add(
          p.name,
          [p.id, whom.id],
          { type: 'nominate', by: p.id, whom: whom.id },
          'nominate nomination nominates vote day',
          p.character,
        );
    } else if (p.alive)
      add(
        p.name,
        [p.id],
        { type: 'kill', player: p.id, cause: { by: 'execution' } },
        'execute executed execution dies death',
        p.character,
      );
    add(
      p.name,
      [p.id],
      { type: 'setAlignment', player: p.id, alignment: p.alignment === 'evil' ? 'good' : 'evil' },
      'alignment turn align',
      p.character,
    );
    add(
      p.name,
      [p.id],
      { type: 'droison', target: p.id, source: null, until: { point: 'dusk', count: 1 } },
      'droison drunk poisoned outside',
      p.character,
      ' until dusk',
    );
    add(
      p.name,
      [p.id],
      { type: 'droison', target: p.id, source: null, until: null },
      'droison drunk poisoned outside until ended',
      p.character,
      ' until it is ended',
    );
    for (const other of world.players.slice(n + 1))
      add(p.name, [p.id, other.id], { type: 'swapSeats', a: p.id, b: other.id }, 'swap seats move');
    add(p.name, [p.id], { type: 'leave', player: p.id }, 'leave remove gone', p.character);
    for (const character of characters)
      if (character !== p.character)
        add(p.name, [p.id], { type: 'setCharacter', player: p.id, character }, 'become change character', character);
  });
  for (const f of world.fields.filter((field) => r.live(field))) {
    const source = world.instances.find((x) => x.id === f.source);
    add(
      'Fields',
      [f.id, ...(f.target.kind === 'player' ? [f.target.id] : []), ...(source ? [source.id, source.holder] : [])],
      { type: 'endField', field: f.id },
      'end field droison',
      source?.ability ?? null,
    );
  }
  abilitiesOf({ id: STORYTELLER, name: 'Storyteller' });
  for (const x of world.instances)
    if (x.holder === STORYTELLER && x.jinx === undefined && r.instantiated(x.id))
      add('Storyteller', [x.id], { type: 'release', instance: x.id }, 'put away remove release fabled', x.ability);
  for (const active of world.alternatives)
    add("Storyteller's choice", [], { type: 'pick', active }, 'pick arrangement fields choice');
  return out;
};

/** Steps that take words of their own: `note …` and `add <name> [as <character>]`. */
export const typedCommands = (world: World, pack: Rulepack, characters: string[], query: string): StepCommand[] => {
  const note = /^note\s+(\S.*)$/i.exec(query.trim()),
    seat = /^add\s+(\S.*?)(?:\s+as(?:\s+(.*))?)?$/i.exec(query.trim());
  if (note) {
    const mutation: Mutation = { type: 'note', text: note[1]!.trim() };
    return [
      { id: 'note', group: 'Note', label: 'Note: ' + note[1]!.trim(), art: null, about: [], words: '', mutation },
    ];
  }
  if (!seat) return [];
  const wanted = (seat[2] ?? '').toLowerCase().trim();
  return characters
    .filter(
      (id) => !wanted || id.includes(wanted) || (characterOf(pack, id)?.name.toLowerCase().includes(wanted) ?? false),
    )
    .map((character) => {
      // A character the Storyteller holds is put on the table as it is: nobody is seated.
      const mine = typeOf(pack, character)?.storyteller === true,
        mutation: Mutation = mine
          ? { type: 'hold', character }
          : { type: 'addPlayer', name: seat[1]!.trim(), character };
      return {
        id: 'add' + character,
        group: mine ? 'Storyteller' : 'Add a player',
        label: describe(world, mutation, pack),
        art: character,
        about: [],
        words: '',
        mutation,
      };
    });
};

/** Whether every word of a query is somewhere in a command. */
export const matches = (command: { label: string; group: string; words: string }, query: string): boolean => {
  const hay = (command.label + ' ' + command.group + ' ' + command.words).toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
};
