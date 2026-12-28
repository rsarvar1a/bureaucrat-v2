import { expect, test } from 'bun:test';
import { lookUp, nightText, stateText, systemPrompt } from '../src/assistant/context';
import { resolveStep, startOf, STEP_KINDS } from '../src/assistant/steps';
import { forget, remembered, seal, unseal, type Store } from '../src/assistant/vault';
import { apply } from '../src/engine/mutate';
import { emptyTree, graft, play, worlds } from '../src/engine/tree';
import { scriptOf } from '../src/pack/script';
import { MECHANISMS } from './mechanisms';
import { revivePack } from '../src/pack/types';

const memory = (): Store & { kept: Map<string, string> } => {
  const kept = new Map<string, string>();
  return {
    kept,
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => void kept.set(k, v),
    removeItem: (k) => void kept.delete(k),
  };
};
const seat = (name: string, character: string) => ({ name, character, alignment: null, alive: true, droisoned: false });
const table = () => {
  const at = worlds(MECHANISMS),
    tree = play(emptyTree(), {
      type: 'checkpoint',
      label: 'setup',
      seats: [seat('Ana', 'venomer'), seat('Basic Nerd', 'watcher'), seat('Cy', 'stalker')],
    });
  return { at, tree, world: at(tree, tree.cursor) };
};

test('a key is kept only encrypted, and only its passphrase opens it', async () => {
  const store = memory();
  expect(remembered(store)).toBe(false);
  await seal(store, 'sk-ant-secret-value', 'correct horse');
  expect(remembered(store)).toBe(true);
  expect([...store.kept.values()].join('')).not.toContain('secret-value');
  expect(await unseal(store, 'correct horse')).toBe('sk-ant-secret-value');
  expect(await unseal(store, 'wrong horse')).toBeNull();
  forget(store);
  expect(remembered(store)).toBe(false);
  expect(await unseal(store, 'correct horse')).toBeNull();
});

test('steps written by name become mutations against the state they land on', () => {
  const { world } = table(),
    id = (name: string) => world.players.find((p) => p.name === name)!.id;
  const act = resolveStep(world, MECHANISMS, { do: 'act', player: 'ana', target_player: 'Basic' });
  expect(act.ok && act.mutation).toMatchObject({ type: 'act', action: 'poison', choice: { player: id('Basic Nerd') } });
  expect(resolveStep(world, MECHANISMS, { do: 'leave', player: 'Cy' })).toEqual({
    ok: true,
    mutation: { type: 'leave', player: id('Cy') },
  });
  expect(resolveStep(world, MECHANISMS, { do: 'clock', to: 'night' })).toEqual({
    ok: true,
    mutation: { type: 'clock', to: 'night' },
  });
  const note = resolveStep(world, MECHANISMS, {
    do: 'note',
    text: 'Basic Nerd learns 1.',
    character: '<:watcher:1178138022345199636>',
  });
  expect(note).toEqual({ ok: true, mutation: { type: 'note', text: 'Basic Nerd learns 1.', character: 'watcher' } });
  const outside = resolveStep(world, MECHANISMS, { do: 'droison', player: 'Cy', until: 'dusk' }, true);
  expect(outside.ok && outside.mutation).toMatchObject({
    type: 'droison',
    source: null,
    until: { point: 'dusk', count: 1 },
  });
});

test('a step that names nobody, two players, or an unmodelled action says why', () => {
  const { world } = table();
  const fails = (step: Parameters<typeof resolveStep>[2]) => {
    const r = resolveStep(world, MECHANISMS, step);
    return r.ok ? '' : r.error;
  };
  expect(fails({ do: 'leave', player: 'Zed' })).toContain('Ana, Basic Nerd, Cy');
  expect(fails({ do: 'act', player: 'Basic Nerd' })).toContain('record it as a note');
  expect(fails({ do: 'act', player: 'Ana' })).toContain('target_player');
  expect(fails({ do: 'add', name: 'Dee', character: 'imp' })).toContain('no character');
  expect(fails({ do: 'dance' })).toContain('do is one of');
});

test('a grafted branch leaves the cursor where it was, and the main line too when there is one', () => {
  const { at, tree: start, world } = table(),
    cy = world.players.find((p) => p.name === 'Cy')!.id;
  // Nothing followed: the proposal is what redo would reach, but the cursor has not moved.
  const ahead = graft(start, start.cursor, { type: 'clock', to: 'night' });
  expect(ahead.tree.cursor).toBe(start.cursor);
  expect(ahead.tree.nodes[start.cursor]!.main).toBe(ahead.id);
  // Something followed: it stays the main line, and the proposal is a variation beside it.
  const beside = graft(ahead.tree, start.cursor, { type: 'kill', player: cy });
  expect(beside.tree.nodes[start.cursor]!.main).toBe(ahead.id);
  expect(beside.tree.nodes[start.cursor]!.children).toEqual([ahead.id, beside.id]);
  expect(at(beside.tree, beside.id).players.find((p) => p.id === cy)!.alive).toBe(false);
  expect(graft(beside.tree, start.cursor, { type: 'kill', player: cy }).id).toBe(beside.id);
  // A note changes nothing but is a step with its words.
  const noted = graft(start, start.cursor, { type: 'note', text: 'Ana claims Watcher.', character: 'watcher' });
  expect(at(noted.tree, noted.id).log).toEqual(['Ana claims Watcher.']);
  expect(at(noted.tree, noted.id).players).toEqual(world.players);
});

test('the state and the prompt say what the model needs to act', () => {
  const { at, tree, world } = table(),
    ana = world.instances.find((x) => x.ability === 'venomer')!,
    nerd = world.players.find((p) => p.name === 'Basic Nerd')!;
  const after = at(play(tree, { type: 'act', instance: ana.id, action: 'poison', choice: { player: nerd.id } }), 'n2');
  const text = stateText(after, MECHANISMS, ['checkpoint: setup', 'Ana: poison → Basic Nerd']);
  expect(text).toContain('- Basic Nerd: Watcher [Citizen], good, alive, droisoned by Venomer (Ana)');
  expect(text).toContain('ability Venomer: functional');
  expect(text).toContain('actions: poison(player)');
  expect(text).toContain('Venomer (Ana) -> Basic Nerd: in force, until dusk');
  expect(text).toContain('Steps so far: 1. checkpoint: setup; 2. Ana: poison → Basic Nerd');
  const prompt = systemPrompt(MECHANISMS, scriptOf(MECHANISMS, null));
  expect(prompt).toContain('- Venomer (venomer, Agent): Each night, choose a player');
  expect(prompt).toContain('{actions: poison(player)}');
  // The assistant gives the ruling: it is not told that rulings are the user's to make.
  expect(prompt).toContain('state the answer as the ruling');
  expect(prompt).not.toContain("Rulings are the Storyteller's");
});

test('a field is ended by whom it is on, and by its source when two lie on one player', () => {
  const { at, tree, world } = table(),
    id = (name: string) => world.players.find((p) => p.name === name)!.id,
    venomer = world.instances.find((x) => x.ability === 'venomer')!;
  expect(resolveStep(world, MECHANISMS, { do: 'end', player: 'Cy' }, true)).toMatchObject({
    ok: false,
    error: 'there is no droison field to end',
  });
  let next = play(tree, { type: 'act', instance: venomer.id, action: 'poison', choice: { player: id('Basic Nerd') } });
  const one = at(next, next.cursor),
    field = one.fields[0]!.id;
  expect(resolveStep(one, MECHANISMS, { do: 'end', player: 'Basic' }, true)).toEqual({
    ok: true,
    mutation: { type: 'endField', field },
  });
  expect(resolveStep(one, MECHANISMS, { do: 'end', player: 'Cy' }, true)).toMatchObject({
    ok: false,
    error: expect.stringContaining('Venomer (Ana) -> Basic Nerd'),
  });
  expect(resolveStep(one, MECHANISMS, { do: 'end' }, true)).toMatchObject({
    ok: false,
    error: expect.stringContaining('end needs player'),
  });
  next = play(next, { type: 'droison', target: id('Basic Nerd'), source: null, until: null });
  const two = at(next, next.cursor),
    outside = two.fields.find((f) => f.source === null)!.id;
  expect(resolveStep(two, MECHANISMS, { do: 'end', player: 'Basic Nerd' }, true)).toMatchObject({
    ok: false,
    error: expect.stringContaining('more than one field fits'),
  });
  expect(resolveStep(two, MECHANISMS, { do: 'end', player: 'Basic Nerd', source_player: 'outside' }, true)).toEqual({
    ok: true,
    mutation: { type: 'endField', field: outside },
  });
  expect(resolveStep(two, MECHANISMS, { do: 'end', player: 'Basic Nerd', source_player: 'Ana' }, true)).toEqual({
    ok: true,
    mutation: { type: 'endField', field },
  });
  // Ended, it is no longer there to end, and the player is no longer droisoned by it.
  next = play(next, { type: 'endField', field: outside });
  const ended = at(next, next.cursor);
  expect(resolveStep(ended, MECHANISMS, { do: 'end', player: 'Basic Nerd' }, true)).toEqual({
    ok: true,
    mutation: { type: 'endField', field },
  });
});

test('a proposal begins at the cursor, the empty table, an earlier step, or the branch being built', () => {
  const { tree } = table(),
    first = tree.cursor,
    next = play(tree, { type: 'clock', to: 'night' });
  expect(startOf(next, next.cursor, null, undefined)).toBe(next.cursor);
  expect(startOf(next, next.cursor, 'n9', undefined)).toBe('n9');
  expect(startOf(next, next.cursor, 'n9', 'branch')).toBe('n9');
  expect(startOf(next, next.cursor, 'n9', 'cursor')).toBe(next.cursor);
  expect(startOf(next, next.cursor, 'n9', 'start')).toBe(next.root);
  expect(startOf(next, next.cursor, null, 0)).toBe(next.root);
  expect(startOf(next, next.cursor, null, 1)).toBe(first);
  expect(startOf(next, next.cursor, null, '2')).toBe(next.cursor);
  expect(startOf(next, next.cursor, null, 3)).toMatchObject({ error: expect.stringContaining('from 0 to 2') });
  expect(startOf(next, next.cursor, null, 'yesterday')).toHaveProperty('error');
});

test('a whole table in one step, from nothing, and two players trading seats', () => {
  const at = worlds(MECHANISMS),
    empty = emptyTree(),
    nothing = at(empty, empty.root);
  const set = resolveStep(nothing, MECHANISMS, {
    do: 'table',
    text: 'example',
    seats: [{ name: 'Dee', character: 'Venomer' }, { name: 'Eli', character: 'watcher' }, { name: 'Fay' }],
  });
  if (!set.ok) throw new Error(set.error);
  expect(set.mutation).toMatchObject({ type: 'checkpoint', label: 'example' });
  const seated = graft(empty, empty.root, set.mutation),
    world = at(seated.tree, seated.id);
  expect(world.players.map((p) => p.name + ':' + p.character + ':' + p.alive)).toEqual([
    'Dee:venomer:true',
    'Eli:watcher:true',
    'Fay:null:true',
  ]);
  // the user's own line is where it was
  expect(seated.tree.cursor).toBe(empty.cursor);
  expect(resolveStep(nothing, MECHANISMS, { do: 'table', seats: [{ name: 'Dee' }, { name: 'dee' }] })).toMatchObject({
    ok: false,
  });
  expect(
    resolveStep(nothing, MECHANISMS, { do: 'table', seats: [{ name: 'Dee', character: 'nobody' }] }),
  ).toMatchObject({
    ok: false,
  });
  const swap = resolveStep(world, MECHANISMS, { do: 'swap', player: 'Dee', target_player: 'Fay' });
  if (!swap.ok) throw new Error(swap.error);
  const swapped = graft(seated.tree, seated.id, swap.mutation);
  expect(at(swapped.tree, swapped.id).players.map((p) => p.name)).toEqual(['Fay', 'Eli', 'Dee']);
  expect(resolveStep(world, MECHANISMS, { do: 'swap', player: 'Dee', target_player: 'Dee' })).toMatchObject({
    ok: false,
  });
  expect(resolveStep(world, MECHANISMS, { do: 'pick', option: 1 })).toMatchObject({
    ok: false,
    error: expect.stringContaining('nothing to pick'),
  });
});

test('the assistant has no step that puts a death, a revival or a change of character or side in by hand', () => {
  const { world } = table(),
    id = (name: string) => world.players.find((p) => p.name === name)!.id;
  // None is among what it may propose, and each asked for all the same is refused with how it comes about in play.
  for (const kind of ['kill', 'revive', 'become', 'align', 'droison', 'end'])
    expect(STEP_KINDS as readonly string[]).not.toContain(kind);
  const refused = (step: Parameters<typeof resolveStep>[2]) => {
    const r = resolveStep(world, MECHANISMS, step);
    return r.ok ? '' : r.error;
  };
  expect(refused({ do: 'kill', player: 'Cy' })).toContain(
    'kill is not something to do by hand: a death comes from an ability acting (do: act) or from an execution',
  );
  expect(refused({ do: 'kill', player: 'Cy', cause: 'execution' })).toContain('not something to do by hand');
  expect(refused({ do: 'revive', player: 'Cy' })).toContain('comes back to life only by an ability acting');
  expect(refused({ do: 'become', player: 'Cy', character: 'venomer' })).toContain(
    'changes character only by an ability',
  );
  expect(refused({ do: 'align', player: 'Cy', alignment: 'evil' })).toContain('changes side only by an ability');
  // They are the user's escape hatches, and still resolve where those are opened.
  expect(resolveStep(world, MECHANISMS, { do: 'kill', player: 'Cy' }, true)).toEqual({
    ok: true,
    mutation: { type: 'kill', player: id('Cy') },
  });
  expect(resolveStep(world, MECHANISMS, { do: 'become', player: 'Cy', character: 'venomer' }, true)).toMatchObject({
    ok: true,
    mutation: { type: 'setCharacter', character: 'venomer' },
  });
  expect(resolveStep(world, MECHANISMS, { do: 'align', player: 'Cy', alignment: 'evil' }, true)).toMatchObject({
    ok: true,
    mutation: { type: 'setAlignment', alignment: 'evil' },
  });
  // A table set whole is the same thing at once: it lays the table and no more.
  const at = worlds(MECHANISMS),
    empty = emptyTree(),
    nothing = at(empty, empty.root);
  expect(
    resolveStep(nothing, MECHANISMS, { do: 'table', seats: [{ name: 'Eli', character: 'watcher', dead: true }] }),
  ).toMatchObject({ ok: false, error: expect.stringContaining('nobody is seated dead') });
  expect(
    resolveStep(nothing, MECHANISMS, {
      do: 'table',
      seats: [{ name: 'Eli', character: 'watcher', alignment: 'evil' }],
    }),
  ).toMatchObject({ ok: false, error: expect.stringContaining('seated on their own side') });
  expect(
    resolveStep(nothing, MECHANISMS, { do: 'table', seats: [{ name: 'Eli', character: 'watcher', dead: true }] }, true),
  ).toMatchObject({ ok: true, mutation: { seats: [{ alive: false }] } });
  const begun = apply(world, { type: 'clock', to: 'night' }, MECHANISMS);
  expect(resolveStep(begun, MECHANISMS, { do: 'table', seats: [{ name: 'Eli', character: 'watcher' }] })).toMatchObject(
    {
      ok: false,
      error: expect.stringContaining('table lays the table, before the first night'),
    },
  );
  const prompt = systemPrompt(MECHANISMS, scriptOf(MECHANISMS, null));
  expect(prompt).toContain('You have no step that kills a player, brings one back, or changes a character or a side');
  expect(prompt).not.toContain('do: kill');
});

test('droison is not made or ended by hand unless the hatch is opened', () => {
  const { world } = table();
  for (const step of [
    { do: 'droison', player: 'Cy' },
    { do: 'end', player: 'Cy' },
  ])
    expect(resolveStep(world, MECHANISMS, step)).toMatchObject({
      ok: false,
      error: expect.stringContaining('not something to do by hand'),
    });
  expect(resolveStep(world, MECHANISMS, { do: 'droison', player: 'Cy' }, true)).toMatchObject({ ok: true });
  const seated = resolveStep(world, MECHANISMS, {
    do: 'table',
    seats: [{ name: 'Gil', character: 'watcher', droisoned: true }],
  });
  expect(seated).toMatchObject({ ok: true, mutation: { seats: [{ droisoned: false }] } });
  expect(systemPrompt(MECHANISMS, scriptOf(MECHANISMS, null))).toContain('Droison is never made or ended by hand');
});

test('a pack says which abilities are triggers, and the assistant is told', () => {
  // The Venomer, as if it fired on its holder's death and its place were a reminder.
  const pack = {
    ...MECHANISMS,
    characters: MECHANISMS.characters.map((c) =>
      c.id === 'venomer' ? { ...c, trigger: "its holder's death", nightEntry: 'reminder' as const } : c,
    ),
  };
  const read = revivePack(JSON.parse(JSON.stringify(pack)));
  if (!read.ok) throw new Error(read.reason);
  const venomer = read.pack.characters.find((c) => c.id === 'venomer')!;
  expect(venomer.trigger).toBe("its holder's death");
  expect(venomer.nightEntry).toBe('reminder');
  // An older pack's "follow-up" is a reminder too: nothing is left for a place on the sheet (P11).
  const older = revivePack(
    JSON.parse(JSON.stringify({ ...pack, characters: [{ ...venomer, nightEntry: 'follow-up' }] })),
  );
  expect(older.ok && older.pack.characters[0]!.nightEntry).toBe('reminder');
  // Anything else is dropped, and a character with no trigger has none.
  const odd = revivePack(JSON.parse(JSON.stringify({ ...pack, characters: [{ ...venomer, nightEntry: 'waking' }] })));
  expect(odd.ok && odd.pack.characters[0]!.nightEntry).toBeUndefined();
  expect(read.pack.characters.find((c) => c.id === 'watcher')!.trigger).toBeUndefined();

  expect(lookUp(read.pack, 'venomer')).toContain(
    "Trigger: acts on its holder's death, judged just before it and resolved inside the step where it happens, not at its place on the night sheet (that place is a reminder: nothing happens there).",
  );
  const night = nightText(read.pack, scriptOf(read.pack, null));
  expect(night).toContain('- First night: ');
  expect(night).toContain('Venomer (reminder)');
  expect(night).toContain('Watcher');
  expect(night).not.toContain('Watcher (');
  expect(nightText(MECHANISMS, scriptOf(MECHANISMS, null))).not.toContain('(reminder)');
});
test('a character is shown as the game words it, and the spelt-out wording goes to the assistant beside it', () => {
  const pack = {
    ...MECHANISMS,
    characters: MECHANISMS.characters.map((c) =>
      c.id === 'venomer' ? { ...c, formal: 'Each night, choose a player: they are droisoned until the next dusk.' } : c,
    ),
  };
  const read = revivePack(JSON.parse(JSON.stringify(pack)));
  if (!read.ok) throw new Error(read.reason);
  const venomer = read.pack.characters.find((c) => c.id === 'venomer')!,
    plain = MECHANISMS.characters.find((c) => c.id === 'venomer')!;
  expect([venomer.ability, venomer.formal]).toEqual([
    plain.ability,
    'Each night, choose a player: they are droisoned until the next dusk.',
  ]);
  const told = lookUp(read.pack, 'venomer');
  expect(told).toContain('Ability: ' + plain.ability);
  expect(told).toContain(
    'Spelt out for ruling (the same ability; quote the one above): Each night, choose a player: they are droisoned until the next dusk.',
  );
  // One with nothing spelt out, or spelt out the same, is given once.
  expect(lookUp(MECHANISMS, 'venomer')).not.toContain('Spelt out');
  expect(lookUp({ ...MECHANISMS, characters: [{ ...plain, formal: plain.ability }] }, 'venomer')).not.toContain(
    'Spelt out',
  );
});
test('the rules a pack carries end the prompt, and a pack without them says so', () => {
  const bare = systemPrompt(MECHANISMS, scriptOf(MECHANISMS, null));
  expect(bare).toContain('Night order of this script:');
  expect(bare).toContain('This rulepack carries no rules beyond the ability texts');
  const pack = {
    ...MECHANISMS,
    theory: [{ title: 'Rulings', text: '- **R1.** An ability that was working when used has been used.' }],
  };
  const read = revivePack(JSON.parse(JSON.stringify({ ...pack, theory: [...pack.theory, { title: 'No text' }, 7] })));
  if (!read.ok) throw new Error(read.reason);
  expect(read.pack.theory).toEqual(pack.theory);
  const prompt = systemPrompt(read.pack, scriptOf(read.pack, null));
  expect(prompt).toContain('They are the authority on how abilities resolve.');
  expect(prompt.endsWith('# Rulings\n\n- **R1.** An ability that was working when used has been used.')).toBe(true);
  expect(prompt).not.toContain('carries no rules beyond');
  // What the editor does not compute is the rules' to decide, and the assistant's to apply.
  expect(prompt).toContain('The editor keeps no account of what anyone is told');
  expect(prompt).toContain('The day is computed.');
});
