import { expect } from 'bun:test';
import { DELEGATES } from '../scripts/clocktower-abilities';
import { stateText } from '../src/assistant/context';
import { resolveStep } from '../src/assistant/steps';
import { stepCommands } from '../src/commands';
import { reading } from '../src/engine/derive';
import { offersOf } from '../src/engine/offer';
import { sheetOf } from '../src/engine/sheet';
import { reviveDelegates, reviveParts } from '../src/pack/ability';
import { revivePack } from '../src/pack/types';
import { CLOCKTOWER, Table } from './clocktower';
import { props } from './kernel';

const test = props('delegates', 'Propositions', 'Reminders and delegates');

// Compound abilities (theory A13). An ability that leaves a reminder for a later clause to read has a
// delegate, its shadow: held by the same player, made only if the ability works when it is made,
// lasting as long as the ability does and not stopped by its holder's droison. The shadow places the
// reminder at the ability's place on the sheet; what the holder is told there is the ability's own
// telling, and is true only if the ability works then.

const EVERY = CLOCKTOWER.characters.map((c) => c.id);
const seats = (first: [string, string]): [string, string][] => [
  first,
  ['Emp', 'empath'],
  ['Poi', 'poisoner'],
  ['Imp', 'imp'],
  ['Was', 'washerwoman'],
];
// Where a test does not say, the Poisoner chooses themself.
const laid = (at: [string, string][]) => new Table(at).usually('Poi', 'poison', ['Poi']);
const nextNight = (t: Table) => t.clock('day', 'dusk', 'night');
const drunk = (t: Table, name: string, source: string | null = null) =>
  t.play({ type: 'droison', target: t.id(name), source, until: null });
const works = (t: Table, id: string) => reading(t.world).functional(id);
const open = (t: Table) => t.world.asked.filter((ask) => ask.open).map((ask) => ask.part);
const told = (t: Table) => t.world.fields.find((f) => f.name === 'told' && !f.expired)?.notes ?? null;
const may = (t: Table, name: string, part: string) =>
  offersOf(t.world, CLOCKTOWER, t.shadow(name)!, EVERY)
    .find((offer) => offer.part.id === part)!
    .slots[0]!.players.map((id) => t.world.players.find((p) => p.id === id)!.name);

// The Grandmother

test('a Grandmother sober when made and poisoned at her place still has her grandchild marked, and dies with them', () => {
  const t = laid(seats(['Gran', 'grandmother']));
  // While the table is being laid nothing is judged.
  expect(t.shadow('Gran')).toBeUndefined();
  t.clock('night');
  const shadow = t.shadow('Gran')!;
  expect([shadow.delegate, shadow.binding, shadow.ignoresOwnDroison]).toEqual(['shadow', 'semi', true]);
  // The Poisoner's place is before hers. Her ability does not work; its shadow does.
  t.run('Poi', 'poison', ['Gran']);
  expect([t.functional('Gran'), works(t, shadow.id)]).toEqual([false, true]);
  t.run('Gran', 'grandchild', ['Emp']);
  expect(t.forces('mark')).toEqual(['grandmother>Emp']);
  // Sober again the next night, the Demon kills her grandchild.
  nextNight(t);
  expect(t.droisoned('Gran')).toBe(false);
  t.run('Imp', 'kill', ['Emp']);
  expect([t.alive('Emp'), t.alive('Gran')]).toEqual([false, false]);
});

test('a drunk player made a Grandmother has no reminder placed, then or once sober, and no death is hers', () => {
  // Puz stands for the Puzzlemaster: the drunkenness is theirs, and ends when they are something else.
  const t = new Table([
    ['Dru', 'washerwoman'],
    ['Emp', 'empath'],
    ['Pit', 'pithag'],
    ['Imp', 'imp'],
    ['Puz', 'sage'],
    ['Che', 'chef'],
  ]);
  drunk(t, 'Dru', t.ability('Puz'));
  nextNight(t.clock('night'));
  t.run('Pit', 'change', ['Dru', { character: 'grandmother' }]);
  expect(t.character('Dru')).toBe('grandmother');
  expect(t.log).toContain('not working as it is made');
  expect(t.shadow('Dru')).toBeUndefined();
  expect(open(t)).not.toContain('grandchild');
  t.run('Imp', 'kill', ['Che']);
  // The Puzzlemaster is made the Recluse: she is sober, and still has no shadow.
  nextNight(t).run('Pit', 'change', ['Puz', { character: 'recluse' }]);
  expect([t.droisoned('Dru'), t.functional('Dru')]).toEqual([false, true]);
  expect(t.shadow('Dru')).toBeUndefined();
  expect(t.refusal(() => t.run('Dru', 'grandchild', ['Emp']))).toContain('No such part');
  expect(t.forces('mark')).toEqual([]);
  t.run('Imp', 'kill', ['Emp']);
  expect([t.alive('Emp'), t.alive('Dru')]).toEqual([false, true]);
});

// The Pixie

const pixie = () => laid(seats(['Pix', 'pixie'])).clock('night');
const MAD = { 'Pix/gain/either': 0 },
  NOT_MAD = { 'Pix/gain/either': 1 };

test('a sober Pixie is told the character of the player marked, and gains it when they die, if mad', () => {
  // Sober, there is nothing else she could be told: a character given is not taken.
  const made = () => pixie().run('Pix', 'tokens', ['Emp', { character: 'minstrel' }]);
  let t = made();
  expect(t.forces('mark')).toEqual(['pixie>Emp', 'pixie>Pix']);
  expect(told(t)).toBe('empath');
  // The death comes: whether she was mad about it is the Storyteller's to say, and open until said.
  nextNight(t).run('Imp', 'kill', ['Emp']);
  expect(open(t)).toContain('gain');
  expect(t.holds('Pix')).toEqual(['pixie']);
  t = nextNight(made()).run('Imp', 'kill', ['Emp'], MAD);
  expect(t.holds('Pix')).toEqual(['pixie', 'empath']);
  // "Gain" is semi-bound (R4): it lasts while the Pixie's ability does.
  expect([t.state('Pix', 'empath'), t.instance(t.ability('Pix', 'empath')).binding]).toEqual(['functional', 'semi']);
  t = nextNight(made()).run('Imp', 'kill', ['Emp'], NOT_MAD);
  expect(t.holds('Pix')).toEqual(['pixie']);
});

test('a Pixie poisoned at her place may be told a character not in play, and gains that one', () => {
  const made = () =>
    pixie()
      .run('Poi', 'poison', ['Pix'])
      .run('Pix', 'tokens', ['Emp', { character: 'minstrel' }]);
  let t = made();
  // The reminder is on a Townsfolk in play all the same; what is noted is what she was told.
  expect(t.forces('mark')).toEqual(['pixie>Emp', 'pixie>Pix']);
  expect(told(t)).toBe('minstrel');
  t = nextNight(t).run('Imp', 'kill', ['Emp'], MAD);
  expect(t.holds('Pix')).toEqual(['pixie', 'minstrel']);
  expect(t.state('Pix', 'minstrel')).toBe('functional');
  // Poisoned again when the marked player dies, her ability does not come up working: nothing is gained.
  t = nextNight(made()).run('Poi', 'poison', ['Pix']).run('Imp', 'kill', ['Emp'], MAD);
  expect(t.holds('Pix')).toEqual(['pixie']);
  // Poisoned and told nothing in particular, what is noted is the marked player's own character.
  t = pixie().run('Poi', 'poison', ['Pix']).run('Pix', 'tokens', ['Emp']);
  expect(told(t)).toBe('empath');
});

test('a Pixie drunk when made has no shadow: nothing is marked, and nothing is gained once sober', () => {
  // Seated first and made drunk after: the order the table is laid in does not matter.
  const t = laid(seats(['Pix', 'pixie']));
  drunk(t, 'Pix');
  t.clock('night');
  expect(t.log).toContain('not working as it is made');
  expect(t.shadow('Pix')).toBeUndefined();
  expect(t.refusal(() => t.run('Pix', 'tokens', ['Emp']))).toContain('No such part');
  expect(t.forces('mark')).toEqual([]);
  t.play({ type: 'endField', field: t.world.fields.find((f) => f.source === null)!.id });
  nextNight(t).run('Imp', 'kill', ['Emp'], MAD);
  expect([t.functional('Pix'), t.holds('Pix')]).toEqual([true, ['pixie']]);
});

test('a shadow goes with its ability, and its reminders with it', () => {
  const t = laid([...seats(['Pix', 'pixie']), ['Pit', 'pithag']]).clock('night');
  t.run('Pix', 'tokens', ['Emp']);
  const shadow = t.shadow('Pix')!.id;
  nextNight(t).run('Pit', 'change', ['Pix', { character: 'sage' }]);
  expect(t.stateOf(shadow)).toBe('gone');
  expect(t.forces('mark')).toEqual([]);
});

test('an ability gained later has its shadow from then, and one only believed has none', () => {
  const t = new Table([
    ['Phi', 'philosopher'],
    ['Dru', 'drunk'],
    ['Emp', 'empath'],
    ['Imp', 'imp'],
  ]);
  t.run('Dru', 'believe', [{ character: 'grandmother' }]).clock('night');
  expect(t.shown('Dru')).toBe('grandmother');
  expect(t.world.instances.filter((x) => x.delegate !== undefined)).toEqual([]);
  // The Philosopher chooses the Pixie's ability on the second night: it works as it is made.
  nextNight(t).run('Phi', 'choose', [{ character: 'pixie' }]);
  const gained = t.ability('Phi', 'pixie'),
    shadow = t.world.instances.find((x) => x.source === gained && x.delegate !== undefined);
  expect([shadow?.delegate, shadow && works(t, shadow.id)]).toEqual(['shadow', true]);
  t.run('Phi', 'tokens', ['Emp'], {}, 'pixie');
  expect(t.forces('mark')).toEqual(['pixie>Emp', 'pixie>Phi']);
});

// The Bounty Hunter

// (The Imp kills the Washerwoman, where a test does not say.)
const hunter = () =>
  laid(seats(['Bou', 'bountyhunter']))
    .usually('Imp', 'kill', ['Was'])
    .clock('night');

test('a sober Bounty Hunter has an evil player marked, and another when that one has died', () => {
  const t = hunter();
  expect(may(t, 'Bou', 'known')).toEqual(['Poi', 'Imp']);
  t.run('Bou', 'known', ['Poi']);
  expect(t.forces('mark')).toEqual(['bountyhunter>Poi']);
  // While the player known lives there is nobody new to learn.
  nextNight(t);
  expect(t.refusal(() => t.run('Bou', 'next', ['Imp']))).toContain('is not called tonight');
  expect(t.forces('mark')).toEqual(['bountyhunter>Poi']);
  t.clock('day').execute('Poi').clock('dusk', 'night');
  expect(may(t, 'Bou', 'next')).toEqual(['Imp']);
  t.run('Bou', 'next', ['Imp']);
  expect(t.forces('mark')).toEqual(['bountyhunter>Imp']);
});

test('a Bounty Hunter poisoned at their place has the player they were told marked, and it is that death that counts', () => {
  const t = hunter().run('Poi', 'poison', ['Bou']);
  expect(may(t, 'Bou', 'known')).toEqual(['Emp', 'Poi', 'Imp', 'Was']);
  t.run('Bou', 'known', ['Emp']);
  expect(t.forces('mark')).toEqual(['bountyhunter>Emp']);
  nextNight(t).run('Imp', 'kill', ['Emp']);
  // Sober now, the next one told is evil.
  expect(may(t, 'Bou', 'next')).toEqual(['Poi', 'Imp']);
  t.run('Bou', 'next', ['Poi']);
  expect(t.forces('mark')).toEqual(['bountyhunter>Poi']);
});

// Where a shadow shows

test("a shadow has a place on the sheet beside its ability's while it has something to place", () => {
  const t = new Table([
    ['Gran', 'grandmother'],
    ['Emp', 'empath'],
    ['Imp', 'imp'],
  ]).clock('night');
  const sheet = () =>
    sheetOf(t.world, CLOCKTOWER, ['grandmother', 'empath']).map((e) => [
      e.character,
      e.delegate ?? null,
      e.kind,
      e.parts,
      e.done,
    ]);
  expect(sheet()).toEqual([
    ['grandmother', null, 'call', ['learn'], false],
    ['grandmother', 'shadow', 'call', ['grandchild'], false],
    ['empath', null, 'call', ['learn'], false],
  ]);
  t.run('Gran', 'grandchild', ['Emp']);
  expect(sheet()[1]).toEqual(['grandmother', 'shadow', 'call', ['grandchild'], true]);
  nextNight(t);
  expect(sheet()).toEqual([
    ['grandmother', null, 'reminder', [], false],
    ['empath', null, 'call', ['learn'], false],
  ]);
});

test('what a shadow places is offered, proposed by name and in the palette as one step', () => {
  const t = laid(seats(['Gran', 'grandmother']))
      .clock('night')
      .before('Gran', 'grandchild'),
    shadow = t.shadow('Gran')!,
    step = { type: 'run' as const, instance: shadow.id, part: 'grandchild', choices: [{ player: t.id('Emp') }] };
  expect(offersOf(t.world, CLOCKTOWER, shadow, EVERY).map((o) => [o.part.id, o.owed])).toEqual([['grandchild', true]]);
  // The Grandmother's own call, what she is told, waits for the shadow's reminder to be set (S4).
  expect(offersOf(t.world, CLOCKTOWER, t.instance(t.ability('Gran')), EVERY).map((o) => [o.part.id, o.barred])).toEqual(
    [['learn', "Gran's Grandmother (shadow) ability comes first tonight, and has not been used (S5)."]],
  );
  expect(
    resolveStep(t.world, CLOCKTOWER, { do: 'act', player: 'Gran', action: 'grandchild', targets: ['Emp'] }),
  ).toEqual({ ok: true, mutation: step });
  expect(stepCommands(t.world, CLOCKTOWER, EVERY).map((command) => command.mutation)).toContainEqual(step);
  const text = stateText(t.world, CLOCKTOWER);
  expect(text).toContain('ability Grandmother (shadow): functional');
  expect(text).toContain('grandchild(player)');
});

// In a file

test('delegates are read back whole from a pack, and a part outside the vocabulary is dropped from one', () => {
  const asFile = (value: unknown): unknown => JSON.parse(JSON.stringify(value));
  for (const [id, delegates] of Object.entries(DELEGATES))
    expect([id, reviveDelegates(asFile(delegates))]).toEqual([id, asFile(delegates) as typeof delegates]);
  const back = revivePack(asFile(CLOCKTOWER));
  expect(back.ok && back.pack.characters.find((c) => c.id === 'pixie')?.delegates).toEqual(DELEGATES['pixie']!);
  expect(reviveDelegates([{ id: 'shadow', parts: [{ id: 'p', when: { kind: 'sometimes' } }] }])).toEqual([
    { id: 'shadow', parts: [] },
  ]);
  expect(reviveDelegates([{ parts: [] }, 'shadow'])).toEqual([]);
  // The words a shadow's reminder is written in: a character noted, the first of several, one on a condition.
  const mark = (notes: unknown) => ({
    id: 'p',
    when: { kind: 'creation' },
    effects: [{ do: 'field', kind: 'mark', name: 'told', on: 'holder', notes }],
  });
  expect(reviveParts([mark({ noted: 'told' }), mark({ first: ['chosen', { of: 'chosen' }] })])).toHaveLength(2);
  expect(reviveParts([mark({ if: { droisoned: 'holder' }, what: 'chosen' })])).toHaveLength(1);
  expect(reviveParts([mark({ if: { droisoned: 'nobody' }, what: 'chosen' })])).toHaveLength(0);
  expect(reviveParts([mark({ first: ['whichever'] })])).toHaveLength(0);
  expect(reviveParts([mark({ noted: 3 })])).toHaveLength(0);
});

// More compounds: a reminder the Storyteller places, whose life begins when the ability is made (R66).

const madeDrunk = (character: string) => {
  // Poi poisons Dru on the second night, and the Pit-Hag then makes them the character.
  const t = nextNight(
    laid(seats(['Dru', 'chef']))
      .play({ type: 'addPlayer', name: 'Pit', character: 'pithag' })
      // (The Imp kills the Washerwoman, where a test does not say.)
      .usually('Imp', 'kill', ['Was'])
      .clock('night'),
  );
  return t.run('Poi', 'poison', ['Dru']).run('Pit', 'change', ['Dru', { character }]);
};

test("the Fortune Teller's Red Herring is marked at her place whatever her state there, and never for one made poisoned", () => {
  const t = laid(seats(['For', 'fortuneteller'])).clock('night');
  // Any good player, herself included.
  expect(may(t, 'For', 'herring')).toEqual(['For', 'Emp', 'Was']);
  t.run('Poi', 'poison', ['For']).run('For', 'herring', ['Was']);
  expect(t.forces('mark')).toEqual(['fortuneteller>Was']);
  const u = madeDrunk('fortuneteller');
  expect([u.character('Dru'), u.shadow('Dru')]).toEqual(['fortuneteller', undefined]);
  expect(open(u)).not.toContain('herring');
  nextNight(u);
  expect([u.functional('Dru'), u.shadow('Dru')]).toEqual([true, undefined]);
});

test('the Faux Paw registers as evil while the Lycanthrope works, and is not killed by her', () => {
  const made = () =>
    laid(seats(['Lyc', 'lycanthrope']))
      .clock('night')
      .run('Lyc', 'fauxpaw', ['Was']);
  const evil = (t: Table) => t.reads('Lyc', { registers: { alignment: 'evil' }, of: { marked: 'fauxpaw' } }, true);
  let t = made();
  expect([t.forces('mayRegister'), evil(t)]).toEqual([['lycanthrope>Was'], true]);
  // Poisoned, her ability sustains nothing: the reminder stays where it is.
  t.run('Poi', 'poison', ['Lyc']);
  expect([t.forces('mayRegister'), evil(t), t.forces('mark')]).toEqual([[], false, ['lycanthrope>Was']]);
  // She chooses the Faux Paw: nobody dies, and the Demon may kill.
  t = nextNight(made()).run('Lyc', 'kill', ['Was']);
  expect([t.alive('Was'), open(t)]).toEqual([true, []]);
  t.run('Imp', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
  // She chooses a good player: they die, and the Demon kills nobody tonight.
  t = nextNight(made()).run('Lyc', 'kill', ['Emp']).run('Imp', 'kill', ['Was']);
  expect([t.alive('Emp'), t.alive('Was')]).toEqual([false, true]);
});

test("the Puzzlemaster's drunk is marked by its shadow: sober while the Puzzlemaster is not working, drunk once they are dead", () => {
  const t = laid(seats(['Puz', 'puzzlemaster'])).clock('night');
  expect(open(t)).toContain('puzzle');
  t.run('Puz', 'puzzle', ['Emp']);
  expect([t.droisoned('Emp'), t.forces()]).toEqual([true, ['puzzlemaster>Emp']]);
  t.run('Poi', 'poison', ['Puz']);
  expect(t.droisoned('Emp')).toBe(false);
  nextNight(t);
  expect(t.droisoned('Emp')).toBe(true);
  t.run('Imp', 'kill', ['Puz']);
  expect([t.alive('Puz'), t.droisoned('Emp')]).toEqual([false, true]);
});

test('a Puzzlemaster made while not working makes nobody drunk, then or once healthy', () => {
  const t = madeDrunk('puzzlemaster');
  expect([t.character('Dru'), t.shadow('Dru')]).toEqual(['puzzlemaster', undefined]);
  nextNight(t);
  expect([t.functional('Dru'), t.shadow('Dru'), open(t)]).toEqual([true, undefined, []]);
  expect(t.forces().filter((f) => f.startsWith('puzzlemaster'))).toEqual([]);
});

test('the good twin executed gives evil the game while the Evil Twin works, and a new twin is marked if the two share a side', () => {
  const made = () => laid(seats(['Twi', 'eviltwin'])).clock('night');
  let t = made();
  expect(may(t, 'Twi', 'twin')).toEqual(['Emp', 'Was']);
  t.run('Twi', 'twin', ['Emp']).clock('day').execute('Emp');
  expect([t.alive('Emp'), t.world.over]).toEqual([false, 'evil']);
  // Poisoned when the good twin is executed, the Evil Twin wins nothing by it.
  t = made().run('Poi', 'poison', ['Twi']).run('Twi', 'twin', ['Emp']).clock('day').execute('Emp');
  expect([t.alive('Emp'), t.world.over]).toEqual([false, null]);
  // A new twin is the Storyteller's to mark only once the two share a side.
  t = made().run('Twi', 'twin', ['Emp']).run('Twi', 'again', ['Was']);
  expect([t.log.includes('Its condition does not hold'), t.forces('mark')]).toEqual([true, ['eviltwin>Emp']]);
  t.play({ type: 'setAlignment', player: t.id('Emp'), alignment: 'evil' }).run('Twi', 'again', ['Was']);
  expect(t.forces('mark')).toEqual(['eviltwin>Was']);
});

test('the Gnome may kill whoever nominates the player its shadow marks', () => {
  const made = () => {
    const t = laid(seats(['Gno', 'gnome']));
    return t.play({ type: 'setAlignment', player: t.id('Gno'), alignment: 'good' }).clock('night');
  };
  let t = made();
  expect(may(t, 'Gno', 'amigo')).toEqual(['Emp', 'Was']);
  t.run('Gno', 'amigo', ['Emp']).clock('day').nominate('Poi', 'Emp', { 'Gno/defend/either': 0 });
  expect(t.alive('Poi')).toBe(false);
  t = made().run('Gno', 'amigo', ['Emp']).clock('day').nominate('Poi', 'Emp', { 'Gno/defend/either': 1 });
  expect(t.alive('Poi')).toBe(true);
  // A nomination of anyone else is not the Gnome's to answer.
  t = made().run('Gno', 'amigo', ['Emp']).clock('day').nominate('Poi', 'Was');
  expect([t.alive('Poi'), open(t)]).toEqual([true, []]);
});

// Not compounds (R66, R67): a choice the holder makes is judged where it is made.

test('a Widow poisoned at her place chooses to no effect, then and once healthy', () => {
  const t = laid(seats(['Wid', 'widow'])).clock('night');
  expect(t.shadow('Wid')).toBeUndefined();
  t.run('Poi', 'poison', ['Wid']).run('Wid', 'poison', ['Emp']);
  expect(t.droisoned('Emp')).toBe(false);
  nextNight(t);
  expect([t.droisoned('Wid'), t.droisoned('Emp')]).toEqual([false, false]);
});

test('a Lleech at the table from the start chooses its host in setup, and one made later as it is made', () => {
  const t = new Table([
    ['Sai', 'sailor'],
    ['Lle', 'lleech'],
    ['Emp', 'empath'],
    ['Pit', 'pithag'],
    ['Che', 'chef'],
  ]);
  // The choice is owed while the table is laid, and takes hold there: the host is poisoned before the first night.
  expect([t.world.clock.phase, open(t)]).toEqual(['setup', ['host']]);
  t.run('Lle', 'host', ['Emp']);
  expect([t.droisoned('Emp'), t.shadow('Lle')]).toEqual([true, undefined]);
  t.clock('night');
  expect(t.droisoned('Emp')).toBe(true);
  const entry = sheetOf(t.world, CLOCKTOWER, ['sailor', 'lleech']).find((e) => e.character === 'lleech');
  expect(entry?.parts ?? []).not.toContain('host');
  // Drunk for the night, the Lleech keeps its host: the poison is back when it is sober.
  t.run('Sai', 'drink', ['Lle'], { 'Sai/drink/either': 1 });
  expect([t.droisoned('Lle'), t.droisoned('Emp')]).toEqual([true, false]);
  nextNight(t);
  expect([t.droisoned('Lle'), t.droisoned('Emp')]).toEqual([false, true]);
  // A Lleech made mid-game owes the choice in the step that made it.
  const u = nextNight(
    laid(seats(['Pit', 'pithag']))
      // Where the test does not say, the Pit-Hag chooses the Empath to be the Empath: nothing changes.
      .usually('Pit', 'change', ['Emp', { character: 'empath' }])
      .clock('night'),
  );
  u.run('Imp', 'kill', ['Imp'], { 'Imp/pass': ['Poi'] });
  expect(u.alive('Imp')).toBe(false);
  nextNight(u).run('Pit', 'change', ['Was', { character: 'lleech' }]);
  // While the choice is owed the Lleech is not yet one without a host.
  expect([u.character('Was'), open(u), u.alive('Was')]).toEqual(['lleech', ['host'], true]);
  u.run('Was', 'host', ['Emp']);
  expect(u.droisoned('Emp')).toBe(true);
});

test('a Lleech not working as it is made has no host, and dies of it once it works', () => {
  // Poisoned on the second night and then made the Lleech: it chooses, and nothing comes of the choice.
  // (Its place that night is still to come: it attacks, poisoned, and nobody dies of it.)
  const t = madeDrunk('lleech').run('Dru', 'host', ['Emp']).usually('Dru', 'kill', ['Emp']);
  expect([t.character('Dru'), t.droisoned('Dru'), t.droisoned('Emp'), t.forces()]).toEqual([
    'lleech',
    true,
    false,
    ['poisoner>Dru'],
  ]);
  // Droisoned, it neither dies of having no host nor is kept alive by one.
  expect(t.alive('Dru')).toBe(true);
  // The poison ends at dusk: "you die if and only if you have no host or your host is dead" (R68).
  t.clock('day');
  expect(t.alive('Dru')).toBe(true);
  t.clock('dusk');
  expect([t.droisoned('Dru'), t.alive('Dru')]).toEqual([false, false]);
  expect(t.log).toContain('Dru');
});
