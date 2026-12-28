import { expect } from 'bun:test';
import { ABILITIES } from '../scripts/clocktower-abilities';
import { offersOf } from '../src/engine/offer';
import { comesUp, owing, partsOf, placed, spotOf } from '../src/engine/step';
import { carry, place } from './carry';
import { CLOCKTOWER, Table } from './clocktower';
import { props } from './kernel';

const test = props('every', 'Microprops', 'Every character');

// Every ability the pack gives in parts, carried through three nights and two days at a small table:
// each part is run on its occasion and no other (what is not to be run now is passed over), with the
// first choices it may take, every one of them a player or a character its words allow and no player
// chosen twice at one call; its holder is nominated, voted on and executed, and whatever is left for
// the sheet is carried out. The table refuses a step that is not lawful play, so each of these is a
// game that could be played. Nothing is claimed of the outcome but that the engine takes each step
// and comes to rest.

const EVERY = CLOCKTOWER.characters.map((c) => c.id);
/**
 * Runs everything offered of everyone's abilities, once each. By night that is the night's sheet in
 * its order: a place that is owed is stepped as the one tick it is, with everyone who shares it (S1),
 * what may be used there is used, and whatever is still owed at the end is carried out (S5).
 */
const everything = (t: Table) => {
  const order = (t.world.clock.n <= 1 ? CLOCKTOWER.night?.first : CLOCKTOWER.night?.other) ?? [],
    spot = (x: { ability: string; delegate?: string }) =>
      t.world.clock.phase === 'night' ? order.indexOf(x.ability) + (x.delegate === undefined ? 0.5 : 0) : -1;
  for (const x of [...t.world.instances].sort((a, b) => spot(a) - spot(b))) {
    const parts = offersOf(t.world, CLOCKTOWER, x, EVERY).map((offer) => offer.part.id);
    for (const part of parts) {
      const now = t.world.instances.find((i) => i.id === x.id);
      if (!now || now.gone) break;
      const offer = offersOf(t.world, CLOCKTOWER, now, EVERY).find((one) => one.part.id === part);
      if (!offer || offer.spent || offer.barred !== null) continue;
      const owed = owing(t.world, CLOCKTOWER),
        mine = owed.find((one) => one.x.id === x.id && one.part.id === part);
      if (mine) place(t, mine.at < 0 ? [mine] : owed.filter((one) => one.at === mine.at));
      else {
        // What may be used at a place is used in the tick of whatever is owed there (S1).
        const of = partsOf(CLOCKTOWER, now).find((one) => one.id === part),
          at = of && (comesUp(t.world, now, of) || placed(of)) ? spotOf(t.world, CLOCKTOWER, now) : -1;
        if (of) place(t, [{ x: now, part: of }, ...(at < 0 ? [] : owed.filter((one) => one.at === at))]);
      }
      expect(t.log).not.toContain('did not come to rest');
    }
  }
  carry(t);
};

test('every character of the test pack is one the pack gives in parts, and the other way round', () => {
  expect(EVERY.filter((id) => !(id in ABILITIES))).toEqual([]);
  expect(Object.keys(ABILITIES).filter((id) => !EVERY.includes(id))).toEqual([]);
});

const typeOf = (id: string): string => {
  const type = CLOCKTOWER.characters.find((c) => c.id === id)?.type;
  const label = CLOCKTOWER.types.find((t) => t.id === type)?.label ?? 'Other';
  return /^(Townsfolk|Fabled|Loric)$/.test(label) ? label : label + 's';
};
for (const id of Object.keys(ABILITIES)) {
  test.section(typeOf(id));
  test('the ' + id + ' is carried through three nights and two days', () => {
    const others = ['imp', 'poisoner', 'washerwoman', 'empath', 'chef', 'sage'].filter((other) => other !== id),
      t = new Table([['X', id], ...others.map((other, n): [string, string] => ['P' + n, other])]);
    everything(t);
    t.clock('night');
    everything(t);
    t.clock('day');
    everything(t);
    // The table's first living neighbour nominates X; everyone votes; the block is executed.
    const living = () => t.world.players.filter((p) => p.alive);
    const by = living().find((p) => p.name !== 'X');
    if (by && t.world.over === null) {
      t.nominate(by.name, 'X').vote(...living().map((p) => p.name));
      t.execute();
    }
    t.clock('dusk', 'night');
    everything(t);
    t.clock('day', 'dusk', 'night');
    everything(t);
    expect(t.log).not.toContain('did not come to rest');
    // The state is one that can be kept: it survives being written out and read back.
    expect(JSON.parse(JSON.stringify(t.world))).toEqual(t.world);
    // Nothing is in force that is not live, and nobody holds an ability that is gone and still functional.
    const live = new Set(t.world.fields.filter((f) => !f.expired).map((f) => f.id));
    expect(t.world.active.filter((field) => !live.has(field))).toEqual([]);
  });
}
