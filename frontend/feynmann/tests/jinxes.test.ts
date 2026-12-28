import { expect } from 'bun:test';
import { reviveJinxes } from '../src/pack/ability';
import { revivePack } from '../src/pack/types';
import { apply } from '../src/engine/mutate';
import { owing, partsOf } from '../src/engine/step';
import { onScript } from '../src/pack/script';
import { CLOCKTOWER, Table } from './clocktower';
import { props } from './kernel';

const test = props('jinxes', 'Microprops', 'Jinxes');

// Jinxes (theory J). A jinx is the Storyteller's rule about two characters: what it does is held by
// the Storyteller, so it is in force whether or not either ability works, and it needs no Djinn on
// the table. What it changes in somebody's ability is laid over that ability's parts.

// Where a test does not say, a Poisoner at the table chooses themself.
// In a script with the Banshee and the Farmer, the Leviathan and Riot choose a good player each night but the first.
const table = (...seats: [string, string][]) =>
  new Table(seats)
    .usually('Poi', 'poison', ['Poi'])
    .usually('Lev', 'choose', 'first')
    .usually('Rio', 'choose', 'first');
const nextNight = (t: Table) => t.clock('day', 'dusk', 'night');
/** Day n of a game that has had n nights. */
const toDay = (t: Table, n: number) => {
  t.clock('night', 'day');
  for (let day = 2; day <= n; day += 1) t.clock('dusk', 'night', 'day');
  return t;
};

test.at('Propositions', 'The Storyteller and jinxes');

test('a jinx is held once both its characters have been in play, with no Djinn, and by nobody at the table', () => {
  const t = table(['Lev', 'leviathan'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef']);
  expect(t.jinx('leviathan/soldier')).toBeUndefined();
  t.play({ type: 'setCharacter', player: t.id('Che'), character: 'soldier' });
  const held = t.jinx('leviathan/soldier')!;
  expect([held.holder, t.stateOf(held.id), t.world.players.length]).toEqual(['storyteller', 'functional', 4]);
  // One that only changes somebody's ability holds nothing.
  expect(table(['Sum', 'summoner'], ['Puk', 'pukka']).jinx('summoner/pukka')).toBeUndefined();
});

test.section('Others');

test('Spy and Damsel: the Damsel is poisoned once a Spy has been in play, whatever becomes of the Spy', () => {
  const t = table(['Dam', 'damsel'], ['Emp', 'empath'], ['Imp', 'imp'], ['Was', 'washerwoman']);
  expect(t.droisoned('Dam')).toBe(false);
  t.play({ type: 'setCharacter', player: t.id('Was'), character: 'spy' });
  expect([t.droisoned('Dam'), t.forces()]).toEqual([true, ['djinn>Dam']]);
  // The Spy poisoned, dead, or no longer a Spy: the rule is the Storyteller's, not the Spy's.
  t.clock('night').play({ type: 'droison', target: t.id('Was'), source: null, until: null });
  expect(t.droisoned('Dam')).toBe(true);
  t.play({ type: 'kill', player: t.id('Was') });
  expect(t.droisoned('Dam')).toBe(true);
  t.play({ type: 'setCharacter', player: t.id('Was'), character: 'chef' });
  expect(t.droisoned('Dam')).toBe(true);
  // A Damsel made later is poisoned too.
  t.play({ type: 'setCharacter', player: t.id('Emp'), character: 'damsel' });
  expect(t.droisoned('Emp')).toBe(true);
});

const leviathan = (...more: [string, string][]) =>
  table(['Lev', 'leviathan'], ['Poi', 'poisoner'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef'], ...more);

test.at('Propositions', 'The Storyteller and jinxes');

test('Leviathan and Soldier: the Soldier executed on the Leviathan’s nomination ends it for good, poisoned or not', () => {
  let t = leviathan(['Sol', 'soldier']).clock('night').run('Poi', 'poison', ['Sol']).clock('day');
  expect(t.droisoned('Sol')).toBe(true);
  t.nominate('Lev', 'Sol').vote('Lev', 'Poi', 'Emp').execute();
  expect([t.alive('Sol'), t.world.over]).toEqual([false, 'good']);
  // Nominated by anyone else, the Soldier only dies.
  t = toDay(leviathan(['Sol', 'soldier']), 1)
    .nominate('Emp', 'Sol')
    .vote('Lev', 'Poi', 'Emp')
    .execute();
  expect([t.alive('Sol'), t.world.over]).toEqual([false, null]);
});

test.section('Leviathan and Riot');

test('Leviathan and Monk: the player a working Monk chose last night, executed on the Leviathan’s nomination', () => {
  const made = () => nextNight(leviathan(['Mon', 'monk']).clock('night'));
  let t = made().run('Mon', 'protect', ['Was']).clock('day').nominate('Lev', 'Was').vote('Lev', 'Poi', 'Emp').execute();
  expect([t.alive('Was'), t.world.over]).toEqual([false, 'good']);
  // A poisoned Monk protected nobody.
  t = made().run('Poi', 'poison', ['Mon']).run('Mon', 'protect', ['Was']).clock('day');
  t.nominate('Lev', 'Was').vote('Lev', 'Poi', 'Emp').execute();
  expect([t.alive('Was'), t.world.over]).toEqual([false, null]);
  // The note of the choice is gone by the next dusk.
  t = made().run('Mon', 'protect', ['Was']);
  nextNight(t).run('Mon', 'protect', ['Emp']).clock('day').nominate('Lev', 'Was').vote('Lev', 'Poi', 'Emp').execute();
  expect([t.alive('Was'), t.world.over]).toEqual([false, null]);
});

test('Leviathan and Grandmother: the grandchild executed is a win for evil', () => {
  const t = leviathan(['Gra', 'grandmother']).clock('night').run('Gra', 'grandchild', ['Was']).clock('day');
  t.nominate('Emp', 'Was').vote('Lev', 'Poi', 'Emp').execute();
  expect([t.alive('Was'), t.world.over]).toEqual([false, 'evil']);
});

test('Leviathan and Mayor: day 5 ending with no execution and both alive is a win for good, not for evil', () => {
  const end = (t: Table) => toDay(t, 5).clock('dusk', 'night');
  expect(end(leviathan(['May', 'mayor'])).world.over).toBe('good');
  expect(end(leviathan()).world.over).toBe('evil');
  // With an execution that day, or the Mayor dead, it is the Leviathan's day 5.
  let t = toDay(leviathan(['May', 'mayor']), 5)
    .nominate('Emp', 'Was')
    .vote('Lev', 'Poi', 'Emp')
    .execute();
  expect(t.clock('dusk', 'night').world.over).toBe('evil');
  t = toDay(leviathan(['May', 'mayor']), 4);
  t.play({ type: 'kill', player: t.id('May') });
  expect(t.clock('dusk', 'night', 'day', 'dusk', 'night').world.over).toBe('evil');
});

test.section('Lleech');

test('Lleech and Slayer: the host the Slayer shoots dies, and the Lleech with them', () => {
  const made = () =>
    table(['Lle', 'lleech'], ['Sla', 'slayer'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Poi', 'poisoner'])
      .run('Lle', 'host', ['Emp'])
      .clock('night');
  let t = made().clock('day').run('Sla', 'shoot', ['Emp']);
  expect([t.alive('Emp'), t.alive('Lle')]).toEqual([false, false]);
  // Anyone else the Slayer shoots is only shot at; a poisoned Slayer slays nobody.
  t = made().clock('day').run('Sla', 'shoot', ['Was']);
  expect([t.alive('Was'), t.alive('Emp')]).toEqual([true, true]);
  t = made().run('Poi', 'poison', ['Sla']).clock('day').run('Sla', 'shoot', ['Emp']);
  expect([t.alive('Emp'), t.alive('Lle')]).toEqual([true, true]);
});

test.section('Vizier and Magician');

test('Magician and Vizier: the Magician has no ability, and the Vizier cannot execute the Magician', () => {
  const made = () =>
    table(['Viz', 'vizier'], ['Mag', 'magician'], ['Emp', 'empath'], ['Imp', 'imp'], ['Was', 'washerwoman']);
  let t = toDay(made(), 1);
  expect([t.state('Mag'), t.forces('noAbility')]).toEqual(['husk', ['djinn>Mag']]);
  t.nominate('Emp', 'Mag').vote('Emp', 'Was');
  t.run('Viz', 'execute');
  expect(t.alive('Mag')).toBe(true);
  t = toDay(made(), 1).nominate('Emp', 'Was').vote('Emp', 'Mag');
  t.run('Viz', 'execute');
  expect(t.alive('Was')).toBe(false);
  // With no Vizier the Magician has their ability.
  expect(toDay(table(['Mag', 'magician'], ['Imp', 'imp'], ['Emp', 'empath']), 1).state('Mag')).toBe('functional');
});

test.section('Legion');

test('Legion: the Engineer and the Hatter have no ability, and Legion keeps theirs from the Minstrel and the Preacher', () => {
  let t = table(['Leg', 'legion'], ['Eng', 'engineer'], ['Emp', 'empath'], ['Was', 'washerwoman']).clock('night');
  expect(t.state('Eng')).toBe('husk');
  t = table(['Leg', 'legion'], ['Min', 'minstrel'], ['Poi', 'poisoner'], ['Emp', 'empath'], ['Was', 'washerwoman']);
  toDay(t, 1).execute('Poi');
  expect([t.droisoned('Emp'), t.droisoned('Was'), t.droisoned('Leg')]).toEqual([true, true, false]);
  t = table(['Leg', 'legion'], ['Pre', 'preacher'], ['Poi', 'poisoner'], ['Emp', 'empath'], ['Was', 'washerwoman']);
  t.clock('night').run('Pre', 'preach', ['Leg'], { 'Pre/preach/registers/Leg': 1 });
  expect([t.state('Leg'), t.forces('noAbility')]).toEqual(['functional', []]);
  nextNight(t).run('Pre', 'preach', ['Poi']);
  expect(t.state('Poi')).toBe('husk');
});

test.section('Vizier and Magician');

test('Vizier and Courtier: a Vizier the Courtier made drunk still cannot die by day', () => {
  const made = () =>
    table(
      ['Viz', 'vizier'],
      ['Cou', 'courtier'],
      ['Poi', 'poisoner'],
      ['Emp', 'empath'],
      ['Imp', 'imp'],
      ['Was', 'washerwoman'],
    ).clock('night');
  let t = made()
    .run('Cou', 'drunk', [{ character: 'vizier' }, 'Viz'])
    .clock('day')
    .execute('Viz');
  expect([t.droisoned('Viz'), t.alive('Viz')]).toEqual([true, true]);
  // Poisoned by anyone else, the Vizier's own protection is off and the jinx says nothing.
  t = made().run('Poi', 'poison', ['Viz']).clock('day').execute('Viz');
  expect([t.droisoned('Viz'), t.alive('Viz')]).toEqual([true, false]);
});

test('Vizier and Preacher: a Vizier the Preacher chose has no ability, and still cannot die by day', () => {
  const t = table(
    ['Viz', 'vizier'],
    ['Pre', 'preacher'],
    ['Emp', 'empath'],
    ['Imp', 'imp'],
    ['Was', 'washerwoman'],
  ).clock('night');
  t.run('Pre', 'preach', ['Viz']).clock('day').execute('Viz');
  expect([t.state('Viz'), t.alive('Viz')]).toEqual(['husk', true]);
});

test.section('Legion');

test('Legion and Hatter: with Legion in play the Hatter has no ability', () => {
  const t = table(['Leg', 'legion'], ['Hat', 'hatter'], ['Emp', 'empath'], ['Was', 'washerwoman']).clock('night');
  expect([t.state('Hat'), t.forces('noAbility')]).toEqual(['husk', ['djinn>Hat']]);
});

test.section('Others');

test('Widow and Damsel: the Damsel is poisoned once a Widow has been in play', () => {
  const t = table(['Dam', 'damsel'], ['Wid', 'widow'], ['Imp', 'imp'], ['Was', 'washerwoman']).clock('night');
  expect(t.droisoned('Dam')).toBe(true);
  t.play({ type: 'kill', player: t.id('Wid') });
  expect(t.droisoned('Dam')).toBe(true);
});

test.section('Summoner');

test('Summoner and Preacher: a living Summoner the Preacher chose, the Storyteller has the Summoner ability', () => {
  const t = table(['Sum', 'summoner'], ['Pre', 'preacher'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef']);
  t.clock('night').run('Pre', 'preach', ['Sum']);
  expect([t.state('Sum'), t.holds('Storyteller'), t.world.over]).toEqual(['husk', ['summoner'], null]);
});

test('Summoner and Pukka: a Pukka may be summoned on the second night', () => {
  const t = table(['Sum', 'summoner'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef']).clock('night');
  expect(partsOf(CLOCKTOWER, t.instance(t.ability('Sum'))).map((part) => part.id)).toContain('pukka');
  expect(t.refusal(() => t.run('Sum', 'pukka', ['Emp']))).toContain('each night but the first');
  expect(t.character('Emp')).toBe('empath');
  nextNight(t).run('Sum', 'pukka', ['Emp']);
  expect([t.character('Emp'), t.alignment('Emp')]).toEqual(['pukka', 'evil']);
});

const hag = () =>
  nextNight(
    table(
      ['Pit', 'pithag'],
      ['Poi', 'poisoner'],
      ['Emp', 'empath'],
      ['Imp', 'imp'],
      ['Was', 'washerwoman'],
      ['Mon', 'monk'],
    )
      // Where a test does not say: the Monk protects the Empath, whom the Imp attacks, and the Pit-Hag
      // chooses the Empath to be the Empath. Nothing comes of any of it.
      .usually('Mon', 'protect', ['Emp'])
      .usually('Imp', 'kill', ['Emp'])
      .usually('Pit', 'change', ['Emp', { character: 'empath' }])
      .clock('night'),
  );

test.section('Pit-Hag and Boffin');

test('Pit-Hag and Cult Leader: an evil player made the Cult Leader does not turn good by it', () => {
  // The Cult Leader's place is later the same night.
  let t = hag().run('Pit', 'change', ['Poi', { character: 'cultleader' }]);
  t.run('Poi', 'follow', ['Emp']);
  expect(t.alignment('Poi')).toBe('evil');
  // A good player made the Cult Leader follows either way: it is how they were when the Pit-Hag chose them.
  t = hag().run('Pit', 'change', ['Was', { character: 'cultleader' }]);
  t.run('Was', 'follow', ['Imp']);
  expect(t.alignment('Was')).toBe('evil');
  nextNight(t).run('Was', 'follow', ['Mon']);
  expect(t.alignment('Was')).toBe('good');
});

test('Pit-Hag and Ogre, Pit-Hag and Goon: the same, and whoever chooses such a Goon is drunk all the same', () => {
  let t = hag()
    .run('Pit', 'change', ['Poi', { character: 'ogre' }])
    .run('Poi', 'follow', ['Emp']);
  expect(t.alignment('Poi')).toBe('evil');
  t = hag()
    .run('Pit', 'change', ['Was', { character: 'ogre' }])
    .run('Was', 'follow', ['Imp']);
  expect(t.alignment('Was')).toBe('evil');
  t = hag().run('Pit', 'change', ['Poi', { character: 'goon' }]);
  nextNight(t).run('Mon', 'protect', ['Poi']);
  expect([t.alignment('Poi'), t.droisoned('Mon')]).toEqual(['evil', true]);
  t = hag().run('Pit', 'change', ['Was', { character: 'goon' }]);
  nextNight(t).run('Poi', 'poison', ['Was']);
  expect([t.alignment('Was'), t.droisoned('Poi')]).toEqual(['evil', true]);
});

test('Boffin and Goon: a Demon with the Goon ability does not turn good by it', () => {
  const t = table(['Bof', 'boffin'], ['Imp', 'imp'], ['Mon', 'monk'], ['Emp', 'empath'], ['Was', 'washerwoman']);
  t.run('Bof', 'grant', [{ character: 'goon' }]);
  nextNight(t.clock('night')).run('Mon', 'protect', ['Imp']);
  expect([t.alignment('Imp'), t.droisoned('Mon')]).toEqual(['evil', true]);
  expect(partsOf(CLOCKTOWER, t.instance(t.ability('Imp', 'goon'))).map((p) => p.id)).toContain('chosen.boffin');
});

test.section('Others');

test('Yaggababble and Exorcist: chosen by a working Exorcist, the Yaggababble kills nobody that night', () => {
  const made = () =>
    nextNight(
      table(
        ['Yag', 'yaggababble'],
        ['Exo', 'exorcist'],
        ['Emp', 'empath'],
        ['Was', 'washerwoman'],
        ['Poi', 'poisoner'],
      ).clock('night'),
    );
  let t = made().run('Exo', 'exorcise', ['Yag']).run('Yag', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(true);
  // The night after, with the Exorcist's choice elsewhere, the phrase kills again.
  nextNight(t).run('Exo', 'exorcise', ['Was']).run('Yag', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
  // A poisoned Exorcist stops nothing.
  t = made().run('Poi', 'poison', ['Exo']).run('Exo', 'exorcise', ['Yag']).run('Yag', 'kill', ['Emp']);
  expect(t.alive('Emp')).toBe(false);
});

test.section('Lleech');

test('Lleech and Mastermind: the host executed with a Mastermind alive, the Lleech lives and has no ability', () => {
  const made = (minion: string) =>
    toDay(
      table(['Lle', 'lleech'], ['Min', minion], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef'])
        .usually('Min', 'poison', ['Min'])
        .run('Lle', 'host', ['Emp']),
      1,
    )
      .nominate('Was', 'Emp')
      .vote('Was', 'Che', 'Min')
      .execute();
  let t = made('mastermind');
  expect([t.alive('Emp'), t.alive('Lle'), t.state('Lle'), t.world.over]).toEqual([false, true, 'husk', null]);
  // With any other Minion the Lleech dies with its host.
  t = made('poisoner');
  expect([t.alive('Emp'), t.alive('Lle'), t.world.over]).toEqual([false, false, 'good']);
});

test.section('Leviathan and Riot');

test('Riot has the Leviathan’s jinxes: the Soldier executed on a Riot’s nomination ends it for good', () => {
  const t = toDay(
    table(['Rio', 'riot'], ['Sol', 'soldier'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef']),
    1,
  );
  t.nominate('Rio', 'Sol').vote('Rio', 'Emp', 'Was').execute();
  expect([t.alive('Sol'), t.world.over]).toEqual([false, 'good']);
});

test('Riot and Monk, Innkeeper, Exorcist, Grandmother: the Leviathan’s rules, of a Riot’s nomination', () => {
  const riot = (...more: [string, string][]) =>
      table(['Rio', 'riot'], ['Poi', 'poisoner'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef'], ...more),
    second = (...more: [string, string][]) => nextNight(riot(...more).clock('night')),
    executed = (t: Table) => t.clock('day').nominate('Rio', 'Was').vote('Rio', 'Poi', 'Emp').execute();
  expect(executed(second(['Mon', 'monk']).run('Mon', 'protect', ['Was'])).world.over).toBe('good');
  expect(
    executed(second(['Inn', 'innkeeper']).run('Inn', 'shelter', ['Was', 'Che'], { 'Inn/shelter/either': 1 })).world
      .over,
  ).toBe('good');
  expect(executed(second(['Exo', 'exorcist']).run('Exo', 'exorcise', ['Was'])).world.over).toBe('good');
  // Chosen by nobody, the same player is only executed.
  expect(executed(second(['Mon', 'monk']).run('Mon', 'protect', ['Che'])).world.over).toBe(null);
  const t = riot(['Gra', 'grandmother']).clock('night').run('Gra', 'grandchild', ['Was']).clock('day');
  expect(t.nominate('Emp', 'Was').vote('Rio', 'Poi', 'Emp').execute().world.over).toBe('evil');
});

test('Leviathan and Innkeeper, Exorcist: the player either chose, executed on the Leviathan’s nomination', () => {
  const second = (...more: [string, string][]) => nextNight(leviathan(...more).clock('night')),
    executed = (t: Table) => t.clock('day').nominate('Lev', 'Was').vote('Lev', 'Poi', 'Emp').execute();
  expect(
    executed(second(['Inn', 'innkeeper']).run('Inn', 'shelter', ['Was', 'Che'], { 'Inn/shelter/either': 1 })).world
      .over,
  ).toBe('good');
  expect(executed(second(['Exo', 'exorcist']).run('Exo', 'exorcise', ['Was'])).world.over).toBe('good');
  // A poisoned Exorcist chose to no effect.
  const t = second(['Exo', 'exorcist']).run('Poi', 'poison', ['Exo']).run('Exo', 'exorcise', ['Was']);
  expect(executed(t).world.over).toBe(null);
});

test('a jinx goes by the script: on one without the Banshee or the Farmer, the Leviathan is as its own words have it', () => {
  // A Leviathan with a Soldier, an Empath and a Washerwoman, on the second night.
  const t = nextNight(
      new Table([
        ['Lev', 'leviathan'],
        ['Sol', 'soldier'],
        ['Emp', 'empath'],
        ['Was', 'washerwoman'],
      ])
        .usually('Lev', 'choose', 'first')
        .clock('night'),
    ),
    lev = t.instance(t.ability('Lev')),
    ids = (pack: typeof CLOCKTOWER) => partsOf(pack, lev).map((part) => part.id);
  // With every character on the script, the Banshee's and the Farmer's jinxes give it a choice each night (J3).
  expect(ids(CLOCKTOWER)).toContain('choose');
  expect(onScript(CLOCKTOWER, null)).toBe(CLOCKTOWER);
  // On a script of these four, only the Soldier's jinx is in force (J2): nothing is chosen, and the night owes nothing of it.
  const four = onScript(CLOCKTOWER, { kind: 'custom', raw: ['leviathan', 'soldier', 'empath', 'washerwoman'] });
  expect(four.jinxes!.map((jinx) => jinx.id)).toEqual(['leviathan/soldier']);
  expect(ids(four)).not.toContain('choose');
  expect(owing(t.world, four).filter((one) => one.x.id === lev.id)).toEqual([]);
  // The same script chosen again is the same pack: what was worked out for it is kept.
  expect(onScript(CLOCKTOWER, { kind: 'custom', raw: ['leviathan', 'soldier', 'empath', 'washerwoman'] })).toBe(four);
  // With the Banshee on the script it is chosen, Banshee in play or not.
  const five = onScript(CLOCKTOWER, {
    kind: 'custom',
    raw: ['leviathan', 'soldier', 'empath', 'washerwoman', 'banshee'],
  });
  expect(ids(five)).toContain('choose');
});

test('Leviathan and Banshee, Farmer: the Leviathan chooses a good player each night, by one part however many jinxes give it', () => {
  const made = () => nextNight(leviathan(['Ban', 'banshee'], ['Far', 'farmer']).clock('night'));
  let t = made();
  expect(partsOf(CLOCKTOWER, t.instance(t.ability('Lev'))).filter((p) => p.id === 'choose').length).toBe(1);
  // A chosen Banshee dies and has her powers.
  t.run('Lev', 'choose', ['Ban']);
  expect([t.alive('Ban'), t.forces('voteWeight')]).toEqual([false, ['outside>Ban']]);
  // Poisoned, she dies all the same, the death being the rule's, and has no powers, those being her ability's.
  t = made().run('Poi', 'poison', ['Ban']).run('Lev', 'choose', ['Ban']);
  expect([t.alive('Ban'), t.forces('voteWeight')]).toEqual([false, []]);
  // A chosen Farmer does not die, and another good player becomes a Farmer.
  t = made().run('Lev', 'choose', ['Far'], { 'Far/chosen.leviathan': ['Emp'] });
  expect([t.alive('Far'), t.holds('Emp')]).toEqual([true, ['farmer']]);
});

test('Riot and Mayor: the Mayor may stop the riot, and it is good’s with one Riot left alive', () => {
  const made = () =>
    toDay(table(['Rio', 'riot'], ['Rit', 'riot'], ['May', 'mayor'], ['Emp', 'empath'], ['Was', 'washerwoman']), 1);
  expect(made().run('May', 'stop').world.over).toBe('evil');
  const t = made();
  t.play({ type: 'kill', player: t.id('Rit') });
  expect(t.run('May', 'stop').world.over).toBe('good');
});

test.section('Summoner');

test('Summoner and Courtier: a living Summoner made drunk, the Storyteller has the Summoner ability', () => {
  const t = table(['Sum', 'summoner'], ['Cou', 'courtier'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef']);
  t.clock('night').run('Cou', 'drunk', [{ character: 'summoner' }, 'Sum']);
  expect([t.droisoned('Sum'), t.holds('Storyteller'), t.world.over]).toEqual([true, ['summoner'], null]);
  // On the 3rd night the Storyteller summons, the Summoner being drunk still.
  // The two Summoner abilities share a place, and are one tick (S1): the drunk one summons nobody.
  nextNight(nextNight(t)).together([
    ['Sum', 'summon', ['Was', { character: 'imp' }]],
    ['Storyteller', 'summon', ['Emp', { character: 'imp' }]],
  ]);
  expect(t.holds('Was')).toEqual(['washerwoman']);
  expect([t.holds('Emp'), t.alignment('Emp'), t.world.over]).toEqual([['imp'], 'evil', null]);
});

test('Summoner and Engineer: the Summoner made another Minion, the game goes on and the Storyteller summons', () => {
  const t = table(['Sum', 'summoner'], ['Eng', 'engineer'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef']);
  t.clock('night').play({ type: 'setCharacter', player: t.id('Sum'), character: 'poisoner' });
  expect([t.holds('Storyteller'), t.world.over]).toEqual([['summoner'], null]);
});

test.section('Legion');

test('Legion and Summoner: Legion summoned, every evil player becomes Legion', () => {
  const t = table(['Sum', 'summoner'], ['Poi', 'poisoner'], ['Emp', 'empath'], ['Was', 'washerwoman'], ['Che', 'chef']);
  nextNight(nextNight(t.clock('night'))).run('Sum', 'summon', ['Emp', { character: 'legion' }]);
  expect(['Sum', 'Poi', 'Emp', 'Was'].map((name) => t.holds(name)[0])).toEqual([
    'legion',
    'legion',
    'legion',
    'washerwoman',
  ]);
  expect(t.alignment('Emp')).toBe('evil');
});

test.section('Plague Doctor');

test('Plague Doctor’s jinxes: what the Storyteller would gain goes to a Minion, or a player becomes it', () => {
  const made = () =>
    toDay(
      table(['Pla', 'plaguedoctor'], ['Poi', 'poisoner'], ['Imp', 'imp'], ['Emp', 'empath'], ['Was', 'washerwoman']),
      1,
    )
      .nominate('Emp', 'Pla')
      .vote('Emp', 'Was', 'Imp');
  let t = made().execute(undefined, { 'Pla/death': [{ character: 'scarletwoman' }, 'Poi'] });
  expect([t.holds('Storyteller'), t.holds('Poi')]).toEqual([[], ['poisoner', 'scarletwoman']]);
  t = made().execute(undefined, { 'Pla/death': [{ character: 'eviltwin' }, 'Was'] });
  expect([t.holds('Storyteller'), t.holds('Was')]).toEqual([[], ['eviltwin']]);
  // A Minion ability with no jinx is the Storyteller's.
  t = made().execute(undefined, { 'Pla/death': [{ character: 'witch' }] });
  expect(t.holds('Storyteller')).toEqual(['witch']);
});

test.section('The format');

test('what a jinx holds takes no name from the step that makes it, so a step makes the same things with it as without', () => {
  // The Grandmother's delegate is made at the rest of the step that begins the game, after the jinx is held.
  const seats: [string, string][] = [
      ['Lev', 'leviathan'],
      ['Gra', 'grandmother'],
      ['Emp', 'empath'],
      ['Was', 'washerwoman'],
    ],
    plain = { ...CLOCKTOWER, jinxes: [] },
    ids = (pack: typeof CLOCKTOWER) => {
      let world = new Table([]).world;
      for (const [name, character] of seats) world = apply(world, { type: 'addPlayer', name, character }, pack);
      world = apply(world, { type: 'clock', to: 'night' }, pack);
      return world.instances.filter((x) => x.jinx === undefined).map((x) => x.id);
    };
  expect(ids(CLOCKTOWER)).toEqual(ids(plain));
  expect(
    table(...seats)
      .clock('night')
      .jinx('leviathan/grandmother')!.id,
  ).toBe('xj.leviathan+grandmother');
});

test('a pack keeps a jinx whole or not at all', () => {
  const good = { id: 'a/b', characters: ['a', 'b'], alters: [{ character: 'a', part: 'x' }] },
    kept = reviveJinxes([
      good,
      { id: 'a/c', characters: ['a', 'c'], parts: [{ id: 'p', when: { kind: 'standing' }, effects: [{ do: 'fly' }] }] },
      { id: 'a/d', characters: ['a'] },
      { id: 'a/e', characters: ['a', 'e'], alters: [{ character: 'a' }] },
    ]);
  expect(kept).toEqual([good as never]);
  const read = revivePack(JSON.parse(JSON.stringify(CLOCKTOWER)));
  expect(read.ok && read.pack.jinxes?.length).toBe(CLOCKTOWER.jinxes!.length);
  expect(read.ok && read.pack.types.filter((type) => type.storyteller).map((type) => type.id)).toEqual([
    'fabled',
    'loric',
  ]);
});
