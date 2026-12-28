import { expect } from 'bun:test';
import { offersOf, roomAt } from '../src/engine/offer';
import { sheetOf } from '../src/engine/sheet';
import { CLOCKTOWER, Table } from './clocktower';
import { props } from './kernel';

const test = props('lawful', 'Propositions', 'Lawful play');

// P15 and P16 (R72, R73): an ability is used on its occasion and no other, and what it chooses is what
// its words allow, the players chosen at one call being different players. Each case shows the engine
// refuse the step that is not lawful, with nothing of it done, and take the lawful one. Every other
// table in the suite is held to the same: a refused step fails its test (tests/clocktower.ts).

const town = (...first: [string, string][]) =>
  new Table([
    ...first,
    ['Poi', 'poisoner'],
    ['Emp', 'empath'],
    ['Was', 'washerwoman'],
    ['Che', 'chef'],
    ['Sag', 'sage'],
  ]).usually('Poi', 'poison', ['Che']);
const nextNight = (t: Table) => t.clock('day', 'dusk', 'night');
const second = (t: Table) => t.clock('night', 'day', 'dusk', 'night');
const offer = (t: Table, name: string, part: string) =>
  offersOf(t.world, CLOCKTOWER, t.instance(t.ability(name)), []).find((one) => one.part.id === part)!;
const dead = (t: Table) => t.world.players.filter((p) => !p.alive).map((p) => p.name);

test('P15: nothing is used while the table is laid, but a choice an ability owes on being made is made there', () => {
  const t = town(['Lle', 'lleech']);
  expect(t.refusal(() => t.run('Poi', 'poison', ['Emp']))).toContain('while the table is being laid');
  expect([t.droisoned('Emp'), t.recorded('called'), t.recorded('chose')]).toEqual([false, [], []]);
  expect(offer(t, 'Poi', 'poison').barred).toContain('while the table is being laid');
  // The Lleech starts by choosing a host: that is done as the table is laid (R67).
  t.run('Lle', 'host', ['Was']);
  expect(t.droisoned('Was')).toBe(true);
  t.clock('night').run('Poi', 'poison', ['Emp']);
  expect(t.droisoned('Emp')).toBe(true);
});

test('P15: "each night*" is every night but the first: the Imp does not kill on the first night', () => {
  const t = town(['Imp', 'imp']).clock('night');
  expect(t.refusal(() => t.run('Imp', 'kill', ['Emp']))).toContain('each night but the first');
  expect([t.alive('Emp'), t.recorded('called')]).toEqual([true, []]);
  // Its place on the first night's sheet has nothing to come up, and the offer is not to be run.
  expect(sheetOf(t.world, CLOCKTOWER, ['imp']).map((entry) => entry.parts)).toEqual([[]]);
  expect(offer(t, 'Imp', 'kill').barred).toContain('each night but the first');
  nextNight(t).run('Poi', 'poison', ['Che']);
  expect(sheetOf(t.world, CLOCKTOWER, ['imp']).map((entry) => entry.parts)).toEqual([['kill']]);
  expect(offer(t, 'Imp', 'kill').barred).toBeNull();
  t.run('Imp', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
});

test('P15: an ability used at night is not used by day, nor one used by day at night', () => {
  const t = town(['Imp', 'imp'], ['Sla', 'slayer']).clock('night');
  expect(t.refusal(() => t.run('Sla', 'shoot', ['Imp']))).toContain('by day');
  expect(t.alive('Imp')).toBe(true);
  t.clock('day');
  expect(t.refusal(() => t.run('Poi', 'poison', ['Emp']))).toContain('at night: it is day');
  expect(t.droisoned('Emp')).toBe(false);
  t.run('Sla', 'shoot', ['Imp']);
  expect(t.alive('Imp')).toBe(false);
});

test('P15: an ability is called once a night: the Poisoner poisons one player, and another the night after', () => {
  const t = town().clock('night').run('Poi', 'poison', ['Emp']);
  expect(t.refusal(() => t.run('Poi', 'poison', ['Was']))).toContain('tonight already');
  expect([t.droisoned('Emp'), t.droisoned('Was')]).toEqual([true, false]);
  nextNight(t).run('Poi', 'poison', ['Was']);
  expect([t.droisoned('Emp'), t.droisoned('Was')]).toEqual([false, true]);
});

test('P15: "on your 1st night" is the first night the ability has: a Widow made on the second night poisons then, and never after', () => {
  // A Widow at the table from the start chooses on the first night, and has had her night.
  let t = town(['Wid', 'widow']).clock('night').run('Wid', 'poison', ['Emp']);
  nextNight(t);
  expect(t.refusal(() => t.run('Wid', 'poison', ['Was']))).toContain('first night only');
  // One the Pit-Hag makes on the second night chooses on the second, and not on the third.
  t = second(town(['Pit', 'pithag']))
    .run('Pit', 'change', ['Was', { character: 'widow' }])
    .run('Was', 'poison', ['Che']);
  expect(t.droisoned('Che')).toBe(true);
  nextNight(t);
  expect(t.refusal(() => t.run('Was', 'poison', ['Che']))).toContain('first night only');
});

test('P16: "choose 3 players" is three different players: the Al-Hadikhia cannot choose one player three times', () => {
  const t = second(town(['Alh', 'alhadikhia']));
  expect(t.refusal(() => t.run('Alh', 'choose', ['Emp', 'Emp', 'Emp'], { 'Alh/choose/either': 7 }))).toContain(
    'chooses different players: Emp is chosen twice',
  );
  expect(t.refusal(() => t.run('Alh', 'choose', ['Emp', 'Was', 'Emp'], { 'Alh/choose/either': 7 }))).toContain(
    'Emp is chosen twice',
  );
  const mine = (e: { by: string }) => e.by === t.id('Alh');
  expect([dead(t), t.recorded('called').filter(mine), t.recorded('chose').filter(mine)]).toEqual([[], [], []]);
  // What is offered at the second place leaves out who stands at the first.
  const places = offer(t, 'Alh', 'choose'),
    room = roomAt(t.world, CLOCKTOWER, places, [t.id('Emp'), '', ''], 1);
  expect([room.includes(t.id('Emp')), room.includes(t.id('Was'))]).toEqual([false, true]);
  // Three of them: the Empath and the Chef choose to die, the Washerwoman to live.
  t.run('Alh', 'choose', ['Emp', 'Was', 'Che'], { 'Alh/choose/either': 5 });
  expect(dead(t)).toEqual(['Emp', 'Che']);
  // If all three choose to live, all three die.
  const all = second(town(['Alh', 'alhadikhia'])).run('Alh', 'choose', ['Emp', 'Was', 'Che'], {
    'Alh/choose/either': 0,
  });
  expect(dead(all)).toEqual(['Emp', 'Was', 'Che']);
});

test("P16: an ability taken twice at one call chooses different players too: the Shabaloth's two", () => {
  const t = second(town(['Sha', 'shabaloth']));
  expect(t.refusal(() => t.run('Sha', 'kill', ['Emp', 'Emp']))).toContain('Emp is chosen twice');
  expect(dead(t)).toEqual([]);
  t.run('Sha', 'kill', ['Emp', 'Was']);
  expect(dead(t)).toEqual(['Emp', 'Was']);
});

test('P16: a choice is of whom the words allow: not yourself, an alive player, a dead one', () => {
  // The Sailor drinks with the Chef every night, and it is the Sailor who is drunk.
  const t = second(
    town(['Imp', 'imp'], ['Mon', 'monk'], ['Pro', 'professor'], ['Sai', 'sailor']).usually('Sai', 'drink', ['Che'], {
      'Sai/drink/either': 0,
    }),
  );
  expect(t.refusal(() => t.run('Mon', 'protect', ['Mon']))).toContain('Mon is not one');
  t.run('Mon', 'protect', ['Was']).run('Imp', 'kill', ['Emp']);
  // The Professor chooses a dead player: the Washerwoman is alive.
  expect(t.refusal(() => t.run('Pro', 'revive', ['Was']))).toContain('Was is not one');
  nextNight(t);
  // The Sailor chooses an alive player: the Empath is dead.
  expect(t.refusal(() => t.run('Sai', 'drink', ['Emp']))).toContain('Emp is not one');
  t.run('Mon', 'protect', ['Was']).run('Imp', 'kill', ['Was']).run('Pro', 'revive', ['Emp']);
  expect([t.alive('Emp'), t.alive('Was')]).toEqual([true, true]);
});

test('P16: a choice that has to be made is not left out, and one that may be declined is', () => {
  const t = second(town(['Imp', 'imp'], ['Ass', 'assassin']));
  expect(t.refusal(() => t.run('Imp', 'kill', []))).toContain('has a player to choose');
  // Once per game, declined: it is not used up.
  t.run('Imp', 'kill', ['Was']).run('Ass', 'kill', [null]);
  expect([t.log, t.instance(t.ability('Ass')).spentParts ?? []]).toEqual(['Ass declines.', []]);
  nextNight(t).run('Imp', 'kill', ['Che']).run('Ass', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
});

test("P16: a choice of the Storyteller's inside a step is held to the same words, and is left open if it is not one", () => {
  const t = second(town(['Imp', 'imp']));
  // The Imp kills itself: a living Minion becomes the Imp. The Empath is no Minion.
  expect(t.refusal(() => t.run('Imp', 'kill', ['Imp'], { 'Imp/pass': ['Emp'] }))).toContain('Emp is not one');
  expect([t.alive('Imp'), t.character('Emp'), t.world.asked.filter((ask) => ask.open).map((ask) => ask.part)]).toEqual([
    false,
    'empath',
    ['pass'],
  ]);
});

test('the Po may choose no-one, and chooses three the night after: three different players', () => {
  const t = second(town(['Po', 'po']));
  // Its last choice was not no-one: it is not woken to choose three (P2).
  expect(t.refusal(() => t.run('Po', 'three', ['Emp', 'Was', 'Che']))).toContain('is not called tonight');
  expect(dead(t)).toEqual([]);
  t.run('Po', 'kill', [null]);
  expect(t.log).toContain('declines');
  // Choosing no-one is the night's call.
  expect(t.refusal(() => t.run('Po', 'kill', ['Emp']))).toContain('tonight already');
  nextNight(t);
  expect(t.refusal(() => t.run('Po', 'kill', ['Emp']))).toContain('is not called tonight');
  expect(t.refusal(() => t.run('Po', 'three', ['Emp', 'Emp', 'Was']))).toContain('Emp is chosen twice');
  t.run('Po', 'three', ['Emp', 'Was', 'Che']);
  expect(dead(t)).toEqual(['Emp', 'Was', 'Che']);
  // And one again the night after that.
  nextNight(t).run('Po', 'kill', ['Sag']);
  expect(t.alive('Sag')).toBe(false);
});

test('Legion kills on no first night, and whoever calls with the Doomsayer may call for their own death', () => {
  const t = new Table([
    ['L1', 'legion'],
    ['L2', 'legion'],
    ['L3', 'legion'],
    ['Emp', 'empath'],
    ['Was', 'washerwoman'],
  ]).clock('night');
  expect(t.refusal(() => t.run('L1', 'kill', ['Emp']))).toContain('each night but the first');
  nextNight(t).run('L1', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
  const d = town(['Imp', 'imp'])
    .clock('night')
    .hold('doomsayer')
    .clock('day')
    .run('Storyteller', 'doom', ['Was', 'Was']);
  expect(d.alive('Was')).toBe(false);
});

// S5 (R74, R77 to R81): the night is stepped in the order of its sheet, place by place, and none is
// passed over. An ability that is called is called at its place, whether it works or not; the
// abilities that share a place are one tick; what a trigger does it does in the tick of its event.

const places = (t: Table) =>
  sheetOf(t.world, CLOCKTOWER).map(
    (e) => e.character + (e.done ? ' done' : e.passed ? ' passed' : e.next ? ' next' : ''),
  );
const plain = (...first: [string, string][]) =>
  new Table([...first, ['Poi', 'poisoner'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef']]);

test('S5: no place of the night is passed over: the Imp does not attack before the Monk has chosen, and the night does not end before the Imp has', () => {
  const t = second(town(['Mon', 'monk'], ['Imp', 'imp']));
  expect(places(t)).toEqual(['poisoner next', 'monk', 'imp', 'sage', 'empath']);
  t.run('Poi', 'poison', ['Che']);
  expect(places(t)).toEqual(['poisoner done', 'monk next', 'imp', 'sage', 'empath']);
  // The Monk comes before the Demon, and has to choose: nothing after it is called until it has.
  expect(t.refusal(() => t.run('Imp', 'kill', ['Was']))).toContain("Mon's Monk ability comes first tonight");
  expect(offer(t, 'Imp', 'kill').barred).toContain('comes first tonight');
  expect(t.refusal(() => t.clock('day'))).toContain("The night is not over: Mon's Monk ability has not been used");
  expect([t.alive('Was'), t.world.clock.phase]).toEqual([true, 'night']);
  t.run('Mon', 'protect', ['Emp']);
  // Nor is the Imp: every night but the first it chooses a player.
  expect(t.refusal(() => t.clock('day'))).toContain("Imp's Imp ability has not been used");
  t.run('Imp', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(true);
  // The Empath is called and chooses nothing: that is a step of the night too, and then it is over.
  expect(places(t)).toEqual(['poisoner done', 'monk done', 'imp done', 'sage', 'empath next']);
  t.run('Emp', 'learn').clock('day');
  expect(t.world.clock.phase).toBe('day');
});

test('S5: the first night has its own order: the Empath is not called before the Poisoner has chosen', () => {
  const t = plain(['Phi', 'philosopher']).clock('night');
  expect(places(t)).toEqual(['philosopher next', 'poisoner', 'washerwoman', 'chef', 'empath']);
  expect(t.refusal(() => t.only('Poi', 'poison', ['Emp']))).toContain("Phi's Philosopher ability comes first");
  // The Philosopher may decline, and declining is their place stepped.
  t.run('Phi', 'choose', [null]);
  expect(t.refusal(() => t.only('Emp', 'learn'))).toContain("Poi's Poisoner ability comes first");
  t.run('Poi', 'poison', ['Emp']).run('Emp', 'learn');
  // Their place has passed: the Philosopher does not choose tonight after all.
  expect(t.refusal(() => t.run('Phi', 'choose', [{ character: 'monk' }]))).toContain('tonight already');
  expect([t.droisoned('Emp'), t.holds('Phi')]).toEqual([true, ['philosopher']]);
});

test('S5: an ability that does not work is called all the same: a drunk Empath has their place, and a dead one has none', () => {
  const t = plain(['Imp', 'imp']).clock('night').run('Poi', 'poison', ['Emp']);
  // Poisoned, the Empath is still woken (P1): the night is not over without it.
  expect(t.refusal(() => t.run('Poi', 'poison', ['Was']))).toContain('tonight already');
  t.run('Emp', 'learn');
  expect(t.log).toContain('not functional');
  nextNight(t).run('Poi', 'poison', ['Che']).run('Imp', 'kill', ['Emp']);
  // Dead, the Empath is not called (A6): the night is over.
  expect(places(t).at(-1)).toBe('empath');
  expect(offer(t, 'Emp', 'learn').barred).toContain('not called');
  t.clock('day');
});

test('P2: an ability whose condition does not hold is not woken: the Zombuul after a death today', () => {
  const t = plain(['Zom', 'zombuul'], ['Sag', 'sage']).usually('Poi', 'poison', ['Che']);
  second(t).run('Zom', 'kill', ['Sag']);
  // The Sage died tonight, and that is not today: the night after, nobody has died by day, and it kills again.
  nextNight(t).run('Zom', 'kill', ['Was']);
  t.clock('day').nominate('Emp', 'Che').vote('Emp', 'Poi', 'Zom').execute();
  expect(t.alive('Che')).toBe(false);
  // The Chef died today: the Zombuul is not woken tonight, and the night is over without it.
  t.clock('dusk', 'night');
  expect(t.refusal(() => t.run('Zom', 'kill', ['Emp']))).toContain(
    'is not called tonight: its condition does not hold',
  );
  expect(offer(t, 'Zom', 'kill').barred).toContain('is not called tonight');
  t.clock('day');
  expect(t.alive('Emp')).toBe(true);
});

test("S1: two of one ability share a place and are one tick: a Poisoner and an Alchemist's Poisoner ability choose together", () => {
  const table = () =>
    new Table([
      ['Poi', 'poisoner'],
      ['Alc', 'alchemist'],
      ['Emp', 'empath'],
      ['Imp', 'imp'],
      ['Was', 'washerwoman'],
    ])
      .run('Alc', 'grant', [{ character: 'poisoner' }])
      .clock('night');
  const t = table();
  // Neither is a step of its own.
  expect(t.refusal(() => t.run('Poi', 'poison', ['Emp']))).toContain(
    "Alc's Poisoner ability shares this place, and is called in the same step",
  );
  expect(t.refusal(() => t.run('Alc', 'poison', ['Emp'], {}, 'poisoner'))).toContain("Poi's Poisoner ability shares");
  expect(t.forces()).toEqual([]);
  t.together([
    ['Poi', 'poison', ['Emp']],
    ['Alc', 'poison', ['Was'], 'poisoner'],
  ]);
  expect(t.forces()).toEqual(['poisoner>Emp', 'poisoner>Was']);
  // Each choosing the other: both were working when they chose, so both poisons are made, and each
  // holds the other's source down (Proposition 12's ring of two, reached).
  const ring = table().together([
    ['Poi', 'poison', ['Alc']],
    ['Alc', 'poison', ['Poi'], 'poisoner'],
  ]);
  expect([ring.forces(), ring.droisoned('Poi'), ring.droisoned('Alc')]).toEqual([
    ['poisoner>Alc', 'poisoner>Poi'],
    true,
    true,
  ]);
  // One choosing the other, who chooses a third: both are made, and the second is not in force (A9).
  const chain = table().together([
    ['Poi', 'poison', ['Alc']],
    ['Alc', 'poison', ['Emp'], 'poisoner'],
  ]);
  expect([chain.forces(), chain.droisoned('Emp')]).toEqual([['poisoner>Alc'], false]);
});

test('P9: a trigger is resolved in the tick of its event: the Barber, and the Demon who swaps two players there', () => {
  const table = () => second(town(['Bar', 'barber'], ['Imp', 'imp']));
  // The swap comes with the step that kills the Barber.
  const t = table().run('Imp', 'kill', ['Bar'], { 'Bar/death': ['Was', 'Che'] });
  expect([t.alive('Bar'), t.character('Was'), t.character('Che'), t.world.asked.filter((ask) => ask.halts)]).toEqual([
    false,
    'chef',
    'washerwoman',
    [],
  ]);
  // The Demon may choose nobody, and that is said with the step too.
  const none = table().run('Imp', 'kill', ['Bar'], { 'Bar/death': [] });
  expect([none.character('Was'), none.world.asked.some((ask) => ask.open)]).toEqual(['washerwoman', false]);
  // Left unsaid, the step is not finished: nothing is built on it until it is given again with the choice.
  const open = table().run('Imp', 'kill', ['Bar']);
  expect(open.world.asked.filter((ask) => ask.halts).map((ask) => ask.part)).toEqual(['death']);
  expect(open.refusal(() => open.run('Emp', 'learn'))).toContain("still open (Bar's Barber ability)");
  expect(open.refusal(() => open.play({ type: 'clock', to: 'day' }))).toContain('still open');
});

test("S4: a delegate's reminders are set at its ability's place on the first night, not while the table is laid", () => {
  const t = plain(['For', 'fortuneteller']);
  // While the table is laid there is no Red Herring to place: the delegate is made as the game begins (A13).
  expect(t.refusal(() => t.run('For', 'herring', ['Was']))).toContain('No such part here');
  t.clock('night');
  // The Poisoner comes before the Fortune Teller, and the Red Herring before the Fortune Teller is called.
  expect(t.refusal(() => t.only('For', 'herring', ['Was']))).toContain("Poi's Poisoner ability comes first");
  t.run('Poi', 'poison', ['Che']);
  // The Washerwoman, the Chef and the Empath are told at their places; then it is the Fortune Teller's.
  t.run('Emp', 'learn');
  expect(t.refusal(() => t.play({ type: 'clock', to: 'day' }))).toContain(
    "For's Fortuneteller ability has not been used",
  );
  t.run('For', 'herring', ['Was']);
  expect(t.forces('mark')).toEqual(['fortuneteller>Was']);
});

test('the phases follow one another, and nothing moves while an ability made owes the choice of its making', () => {
  const t = plain(['Lle', 'lleech']);
  expect(t.refusal(() => t.clock('day'))).toContain('what comes next is the first night, not day');
  expect(t.refusal(() => t.clock('night'))).toContain("Lle's Lleech ability owes a choice of its making");
  t.run('Lle', 'host', ['Was']).clock('night').run('Poi', 'poison', ['Che']);
  expect(t.refusal(() => t.clock('dusk'))).toContain('what comes next is day, not dusk');
  t.clock('day');
  expect(t.refusal(() => t.clock('night'))).toContain('what comes next is dusk, not night');
});

// D2 (R75): a vote that may not be cast is no vote. Nothing of the tally is taken and nothing recorded.

test('D2: a dead player with no vote left does not vote: the step is refused, and nothing is there for the Flowergirl to learn', () => {
  const t = town(['Zom', 'zombuul'], ['Flo', 'flowergirl']).clock('night', 'day');
  t.nominate('Emp', 'Zom').vote('Emp', 'Was', 'Che', 'Sag').execute();
  // The Zombuul lives and registers as dead: it has one vote left.
  expect([t.alive('Zom'), t.reads('Zom', { is: { alive: true } })]).toEqual([true, false]);
  // It "died" today, so it is not woken tonight (P2).
  t.clock('dusk', 'night', 'day').nominate('Emp', 'Poi').vote('Zom', 'Emp');
  const votes = () =>
    t.world.record.filter((e) => e.event === 'voted' && e.clock.n === t.world.clock.n).map((e) => e.clock.n);
  expect([t.world.players.find((p) => p.name === 'Zom')?.voteSpent, votes().length]).toEqual([true, 2]);
  // The day after it has none. A second vote is not a vote that counts for nothing: it is not cast.
  t.clock('dusk', 'night').run('Zom', 'kill', ['Emp']).clock('day').nominate('Was', 'Che');
  const before = t.world.record.length;
  expect(t.refusal(() => t.vote('Zom', 'Was'))).toContain('Zom is dead and has no vote left');
  expect([t.world.record.length, t.recorded('closed').length, votes()]).toEqual([before, 2, []]);
  // The nomination is still open, and closes on the votes that may be cast.
  t.vote('Was');
  expect([t.recorded('closed').at(-1)?.tally, votes().length]).toEqual([1, 1]);
  // No Demon voted today: that is what the Flowergirl learns tonight.
  expect(t.world.record.some((e) => e.event === 'voted' && e.clock.n === 3 && e.by === t.id('Zom'))).toBe(false);
  t.clock('dusk', 'night').run('Zom', 'kill', ['Was']).run('Flo', 'learn');
});
