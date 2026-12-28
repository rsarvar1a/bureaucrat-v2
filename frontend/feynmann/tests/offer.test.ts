// What the panels, the palette and the assistant offer of an ability's parts, and how each of them
// reaches the same `run` step.
import { expect, test } from 'bun:test';
import { stateText } from '../src/assistant/context';
import { askKey, askName, resolveStep } from '../src/assistant/steps';
import { stepCommands } from '../src/commands';
import { legacyOf, nextOf, offersOf, questionsOf } from '../src/engine/offer';
import { answer, emptyTree, play, worlds } from '../src/engine/tree';
import type { Mutation } from '../src/engine/types';
import { CLOCKTOWER, Table } from './clocktower';

const EVERY = CLOCKTOWER.characters.map((c) => c.id);
const table = () =>
  new Table([
    ['Ada', 'washerwoman'],
    ['Poi', 'poisoner'],
    ['Imp', 'imp'],
    ['Swe', 'sweetheart'],
  ])
    // Where a test does not say, the Poisoner chooses themself.
    .usually('Poi', 'poison', ['Poi'])
    .clock('night');
const instanceOf = (t: Table, name: string) => t.world.instances.find((x) => x.id === t.ability(name))!;

test('a call is offered with whom it may choose, and run by hand it is the same step from every place', () => {
  const t = table(),
    [offer] = offersOf(t.world, CLOCKTOWER, instanceOf(t, 'Poi'), EVERY);
  expect(offer).toBeDefined();
  expect(offer!.slots).toHaveLength(1);
  expect(offer!.slots[0]!.players).toContain(t.id('Ada'));
  expect(offer!.spent).toBe(false);
  const step: Mutation = {
    type: 'run',
    instance: t.ability('Poi'),
    part: offer!.part.id,
    choices: [{ player: t.id('Ada') }],
  };
  // The palette has that very step among its commands...
  const commands = stepCommands(t.world, CLOCKTOWER, EVERY);
  expect(commands.map((command) => command.mutation)).toContainEqual(step);
  // ...and the assistant's words for it come to the same.
  const resolved = resolveStep(t.world, CLOCKTOWER, { do: 'act', player: 'Poi', targets: ['Ada'] });
  expect(resolved).toEqual({ ok: true, mutation: step });
  t.play(step);
  expect(t.droisoned('Ada')).toBe(true);
});

test('an ability whose parts are run is not offered its older action as well', () => {
  expect(legacyOf(CLOCKTOWER, 'poisoner')).toEqual([]);
  // One with nothing to run by hand has nothing offered at all.
  const t = table();
  expect(offersOf(t.world, CLOCKTOWER, instanceOf(t, 'Swe'), EVERY)).toEqual([]);
});

test('a choice of the Storyteller inside a step is a question, open until it is answered', () => {
  const t = table().clock('day').execute('Swe');
  const [question] = questionsOf(t.world, CLOCKTOWER, EVERY);
  expect(question).toBeDefined();
  expect(question!.ask.open).toBe(true);
  expect(question!.holder).toBe(t.id('Swe'));
  expect(question!.slots[0]!.players).toContain(t.id('Ada'));
  // Given with the step, it is made, and what follows from it has happened.
  const made = table()
    .clock('day')
    .execute('Swe', { 'Swe/death': ['Ada'] });
  const [after] = questionsOf(made.world, CLOCKTOWER, EVERY);
  expect(after!.ask.open).toBe(false);
  expect(made.droisoned('Ada')).toBe(true);
});

test('the assistant gives the choice with the step that sets the ability off', () => {
  const t = table().clock('day'),
    resolved = resolveStep(t.world, CLOCKTOWER, {
      do: 'execute',
      player: 'Swe',
      storyteller: [{ player: 'Swe', target_player: 'Ada' }],
    });
  expect(resolved).toEqual({
    ok: true,
    mutation: {
      type: 'execute',
      player: t.id('Swe'),
      answers: { [t.ability('Swe') + '/death']: [{ player: t.id('Ada') }] },
    },
  });
  // A death by execution put in by hand is the user's escape hatch, not the assistant's: where the
  // hatches are opened it is the day's execution by day, and a plain death by execution at night.
  const older = { do: 'kill', player: 'Swe', cause: 'execution' };
  expect(resolveStep(t.world, CLOCKTOWER, older)).toMatchObject({ ok: false });
  expect(resolveStep(t.world, CLOCKTOWER, older, true)).toMatchObject({ mutation: { type: 'execute' } });
  expect(resolveStep(table().world, CLOCKTOWER, older, true)).toMatchObject({
    mutation: { type: 'kill', cause: { by: 'execution' } },
  });
  // A choice for an ability that asks for none is said back, not dropped.
  const wrong = resolveStep(t.world, CLOCKTOWER, {
    do: 'execute',
    player: 'Swe',
    storyteller: [{ player: 'Ada', target_player: 'Imp' }],
  });
  expect(wrong.ok).toBe(false);
  expect(!wrong.ok && wrong.error).toContain('no ability of Ada asks for a choice inside a step');
});

test('the first answer amends the step; a different one later is a variation beside it', () => {
  const at = worlds(CLOCKTOWER);
  let tree = emptyTree();
  for (const [name, character] of [
    ['Swe', 'sweetheart'],
    ['Ada', 'washerwoman'],
    ['Imp', 'imp'],
  ] as const)
    tree = play(tree, { type: 'addPlayer', name, character });
  tree = play(play(tree, { type: 'clock', to: 'night' }), { type: 'clock', to: 'day' });
  const id = (name: string) => at(tree, tree.cursor).players.find((player) => player.name === name)!.id;
  tree = play(tree, { type: 'kill', player: id('Swe'), cause: { by: 'execution' } });
  const step = tree.cursor,
    key = at(tree, step).asked.find((ask) => ask.open)!.key,
    count = Object.keys(tree.nodes).length;
  const first = answer(tree, key, [{ player: id('Ada') }]);
  expect(first.cursor).toBe(step);
  expect(Object.keys(first.nodes)).toHaveLength(count);
  expect(at(first, step).fields.some((field) => field.target.kind === 'player' && field.target.id === id('Ada'))).toBe(
    true,
  );
  const second = answer(first, key, [{ player: id('Imp') }]);
  expect(second.cursor).not.toBe(step);
  expect(Object.keys(second.nodes)).toHaveLength(count + 1);
  expect(second.nodes[second.cursor]!.parent).toBe(first.nodes[step]!.parent);
  // The first line is as it was.
  expect(at(second, step)).toEqual(at(first, step));
  expect(
    at(second, second.cursor).fields.some((field) => field.target.kind === 'player' && field.target.id === id('Imp')),
  ).toBe(true);
});

test('the day is proposed by name: a nomination, the votes on it, the execution', () => {
  const t = table();
  const step = (raw: Parameters<typeof resolveStep>[2]) => resolveStep(t.world, CLOCKTOWER, raw);
  expect(step({ do: 'nominate', player: 'Ada', target_player: 'Imp' })).toMatchObject({
    ok: false,
    error: expect.stringContaining('by day'),
  });
  expect(step({ do: 'execute' })).toMatchObject({ ok: false, error: expect.stringContaining('by day') });
  t.clock('day');
  expect(step({ do: 'vote', targets: ['Ada'] })).toMatchObject({
    ok: false,
    error: expect.stringContaining('nominate'),
  });
  expect(step({ do: 'execute' })).toMatchObject({ ok: false, error: expect.stringContaining('on the block') });
  const nominate = step({ do: 'nominate', player: 'Ada', target_player: 'Imp' });
  expect(nominate).toEqual({ ok: true, mutation: { type: 'nominate', by: t.id('Ada'), whom: t.id('Imp') } });
  t.nominate('Ada', 'Imp');
  expect(stateText(t.world, CLOCKTOWER)).toContain(
    'The day: nominations: Ada -> Imp; the vote on Imp is open (do: vote, targets: who votes); 2 votes needed; nobody is on the block',
  );
  expect(step({ do: 'vote', targets: ['Ada', 'Swe'] })).toEqual({
    ok: true,
    mutation: { type: 'vote', voters: [t.id('Ada'), t.id('Swe')] },
  });
  expect(step({ do: 'vote' })).toEqual({ ok: true, mutation: { type: 'vote', voters: [] } });
  t.vote('Ada', 'Swe');
  expect(step({ do: 'execute' })).toEqual({ ok: true, mutation: { type: 'execute' } });
  // The palette has the same steps.
  const commands = stepCommands(t.world, CLOCKTOWER, EVERY).map((command) => command.mutation);
  expect(commands).toContainEqual({ type: 'execute' });
  expect(commands).toContainEqual({ type: 'nominate', by: t.id('Poi'), whom: t.id('Ada') });
  t.execute();
  const text = stateText(t.world, CLOCKTOWER);
  expect(text).toContain("Imp is on the block with 2; the day's execution has happened (Imp)");
  expect(text).toContain("- day 1: Imp was executed, nominated by Ada (the day's execution)");
  expect(text).toContain('- day 1: Imp died, by execution');
  expect(text).toContain('The good team has won as things stand.');
});

test('a numbered alternative is named so it can be given before the step has run', () => {
  const t = new Table([
    ['Spy', 'spy'],
    ['Vir', 'virgin'],
    ['Imp', 'imp'],
    ['Ada', 'washerwoman'],
  ]).clock('night', 'day');
  const key = t.ability('Vir') + '/nominated/registers/' + t.id('Spy');
  expect(askName(t.world, key)).toBe('Vir/nominated/registers/Spy');
  expect(askKey(t.world, CLOCKTOWER, 'Vir/nominated/registers/Spy')).toEqual({ ok: true, key });
  expect(askKey(t.world, CLOCKTOWER, 'Ada/answers')).toEqual({ ok: true, key: t.id('Ada') + '/answers' });
  expect(askKey(t.world, CLOCKTOWER, 'Zed/answers')).toMatchObject({ ok: false });
  const step = {
    do: 'nominate',
    player: 'Spy',
    target_player: 'Vir',
    storyteller: [{ ask: 'Vir/nominated/registers/Spy', option: 2 }],
  };
  const resolved = resolveStep(t.world, CLOCKTOWER, step);
  expect(resolved).toMatchObject({ ok: true, mutation: { type: 'nominate', answers: { [key]: 1 } } });
  // Left out, the first is taken and the state lists the alternatives by that name.
  const plain = new Table([
    ['Spy', 'spy'],
    ['Vir', 'virgin'],
    ['Imp', 'imp'],
    ['Ada', 'washerwoman'],
  ]).clock('night', 'day');
  plain.nominate('Spy', 'Vir');
  expect(stateText(plain.world, CLOCKTOWER)).toContain(
    '[ask: "Vir/nominated/registers/Spy"; 1) Spy registers as they are: not Townsfolk; 2) Spy registers otherwise: Townsfolk]',
  );
  if (!resolved.ok) throw new Error(resolved.error);
  t.play(resolved.mutation);
  expect(t.alive('Spy')).toBe(false);
});

test("a trigger's choice is given by name with the step that sets it off, and left open it halts the game", () => {
  const made = () =>
    new Table([
      ['Bar', 'barber'],
      ['Imp', 'imp'],
      ['Ada', 'washerwoman'],
      ['Eve', 'empath'],
    ]).clock('night', 'day');
  const t = made(),
    step = resolveStep(t.world, CLOCKTOWER, {
      do: 'execute',
      player: 'Bar',
      storyteller: [{ player: 'Bar', targets: ['Ada', 'Eve'] }],
    }),
    mutation: Mutation = {
      type: 'execute',
      player: t.id('Bar'),
      answers: { [t.ability('Bar') + '/death']: [{ player: t.id('Ada') }, { player: t.id('Eve') }] },
    };
  expect(step).toEqual({ ok: true, mutation });
  t.play(mutation);
  expect([t.character('Ada'), t.character('Eve')]).toEqual(['empath', 'washerwoman']);
  // Nobody named: the Demon swaps nobody, and that is said with the step too.
  const none = made();
  expect(
    resolveStep(none.world, CLOCKTOWER, { do: 'execute', player: 'Bar', storyteller: [{ player: 'Bar' }] }),
  ).toEqual({
    ok: true,
    mutation: { type: 'execute', player: none.id('Bar'), answers: { [none.ability('Bar') + '/death']: [] } },
  });
  // Left unsaid, the step is not finished: the state says so, and nothing else is offered until it is.
  const open = made().execute('Bar');
  expect(stateText(open.world, CLOCKTOWER)).toContain('still open');
  expect(stepCommands(open.world, CLOCKTOWER, EVERY)).toEqual([]);
  expect(resolveStep(open.world, CLOCKTOWER, { do: 'clock', to: 'dusk' })).toMatchObject({
    ok: false,
    error: expect.stringContaining('still open'),
  });
});

test('the night is offered in its order from every place: what is next, and the clock only where it may go', () => {
  const t = table(),
    clocks = () =>
      stepCommands(t.world, CLOCKTOWER, EVERY).flatMap((c) => (c.mutation.type === 'clock' ? [c.mutation.to] : []));
  // The Poisoner's place is the first owed, and the Washerwoman's is shut until it has been called.
  expect(nextOf(t.world, CLOCKTOWER, EVERY).map((o) => [o.instance, o.part.id])).toEqual([
    [t.ability('Poi'), 'poison'],
  ]);
  const [learn] = offersOf(t.world, CLOCKTOWER, instanceOf(t, 'Ada'), EVERY);
  expect([learn!.part.id, learn!.barred]).toEqual([
    'learn',
    "Poi's Poisoner ability comes first tonight, and has not been used (S5).",
  ]);
  expect(resolveStep(t.world, CLOCKTOWER, { do: 'act', player: 'Ada' })).toMatchObject({
    ok: false,
    error: expect.stringContaining('comes first tonight'),
  });
  // The night is not left while a place of it is owed: no clock in the palette, none from the assistant.
  expect(clocks()).toEqual([]);
  expect(resolveStep(t.world, CLOCKTOWER, { do: 'clock', to: 'day' })).toMatchObject({
    ok: false,
    error: expect.stringContaining('The night is not over'),
  });
  const text = stateText(t.world, CLOCKTOWER);
  expect(text).toContain(
    'Next on the night sheet, and the only call the night takes now (do: act): Poisoner (Poi) poison',
  );
  expect(text).toContain('Owed after it tonight, in order: Washerwoman (Ada) learn.');
  expect(text).toContain('The clock does not move yet: The night is not over');
  // What the Washerwoman starts knowing is a step at her place, with nothing chosen.
  t.only('Poi', 'poison', ['Ada']);
  const told: Mutation = { type: 'run', instance: t.ability('Ada'), part: 'learn', choices: [] };
  expect(nextOf(t.world, CLOCKTOWER, EVERY).map((o) => o.part.id)).toEqual(['learn']);
  expect(resolveStep(t.world, CLOCKTOWER, { do: 'act', player: 'Ada' })).toEqual({ ok: true, mutation: told });
  expect(stepCommands(t.world, CLOCKTOWER, EVERY).map((c) => c.mutation)).toContainEqual(told);
  t.play(told);
  // Nothing is owed: the clock goes to day, and nowhere else.
  expect(nextOf(t.world, CLOCKTOWER, EVERY)).toEqual([]);
  expect(clocks()).toEqual(['day']);
  expect(stateText(t.world, CLOCKTOWER)).toContain('The clock may move to day (do: clock).');
  expect(resolveStep(t.world, CLOCKTOWER, { do: 'clock', to: 'dusk' })).toMatchObject({
    ok: false,
    error: expect.stringContaining('what comes next is day, not dusk'),
  });
});

test('two abilities at one place are offered as the one step they are', () => {
  const t = new Table([
    ['Poi', 'poisoner'],
    ['Alc', 'alchemist'],
    ['Emp', 'empath'],
    ['Imp', 'imp'],
    ['Was', 'washerwoman'],
  ])
    .run('Alc', 'grant', [{ character: 'poisoner' }])
    .clock('night');
  const mine = t.ability('Poi'),
    theirs = t.world.instances.find((x) => x.holder === t.id('Alc') && x.ability === 'poisoner')!.id;
  // Both are what the night asks for next.
  expect(nextOf(t.world, CLOCKTOWER, EVERY).map((o) => o.instance)).toEqual([mine, theirs]);
  expect(stateText(t.world, CLOCKTOWER)).toContain('as one step: the first, with the others in with');
  // Alone, neither is a step: the assistant is told to give the other with it.
  expect(resolveStep(t.world, CLOCKTOWER, { do: 'act', player: 'Poi', targets: ['Emp'] })).toMatchObject({
    ok: false,
    error: expect.stringContaining("Alc's Poisoner ability shares this place on the sheet"),
  });
  const step = resolveStep(t.world, CLOCKTOWER, {
    do: 'act',
    player: 'Poi',
    targets: ['Alc'],
    with: [{ player: 'Alc', character: 'poisoner', target_player: 'Poi' }],
  });
  expect(step).toEqual({
    ok: true,
    mutation: {
      type: 'run',
      instance: mine,
      part: 'poison',
      choices: [{ player: t.id('Alc') }],
      with: [{ instance: theirs, part: 'poison', choices: [{ player: t.id('Poi') }] }],
    },
  });
  // The palette leaves a step of two choices to the actions window: neither half is there alone.
  expect(
    stepCommands(t.world, CLOCKTOWER, EVERY).filter((c) => c.mutation.type === 'run' && c.mutation.part === 'poison'),
  ).toEqual([]);
  if (step.ok) t.play(step.mutation);
  expect([t.droisoned('Poi'), t.droisoned('Alc')]).toEqual([true, true]);
  // An ability that shares no place is not called in with another.
  expect(resolveStep(t.world, CLOCKTOWER, { do: 'act', player: 'Emp', with: [{ player: 'Was' }] })).toMatchObject({
    ok: false,
  });
});

test('a step left for the sheet by an older scenario is refused: nothing waits for a place', () => {
  const t = table();
  expect(t.refusal(() => t.play({ type: 'followUp', instance: t.ability('Swe'), part: 'death' }))).toContain(
    'what a trigger does, it does in the tick of its event (P11)',
  );
});
