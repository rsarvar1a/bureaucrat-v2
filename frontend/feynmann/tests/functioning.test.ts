import { expect } from 'bun:test';
import { ABILITIES } from '../scripts/clocktower-abilities';
import { owing } from '../src/engine/step';
import { carry } from './carry';
import { CLOCKTOWER, Table } from './clocktower';
import { props } from './kernel';

// Every character, held to the instance axioms one at a time (theory A4 to A6): its ability works as
// the game begins; a Poisoner's choice holds it down until dusk and no longer; its holder's death
// makes it a husk unless it works when dead. What the Storyteller holds is none of these things'
// to touch (A14).

const test = props('functioning', 'Microprops', 'Functioning');
const typeOf = (id: string) =>
  CLOCKTOWER.types.find((t) => t.id === CLOCKTOWER.characters.find((c) => c.id === id)?.type);
const folderOf = (id: string): string => {
  const label = typeOf(id)?.label ?? 'Other';
  return /^(Townsfolk|Fabled|Loric)$/.test(label) ? label : label + 's';
};
const others = (): [string, string][] => [
  ['Poi', 'poisoner'],
  ['Imp', 'imp'],
  ['Emp', 'empath'],
  ['Was', 'washerwoman'],
  ['Che', 'chef'],
];

const QUIET = { prefer: ['Che', 'Was', 'Emp'], decline: true };

for (const id of Object.keys(ABILITIES)) {
  test.section(folderOf(id));
  if (typeOf(id)?.storyteller) {
    test('the ' + id + ' is the Storyteller’s: nobody to poison, nobody to kill', () => {
      const t = new Table(others()).hold(id);
      carry(t, QUIET).clock('night');
      expect(t.state('Storyteller', id)).toBe('functional');
      t.run('Poi', 'poison', ['Emp']);
      carry(t, QUIET).clock('day');
      for (const name of ['Emp', 'Was'])
        t.play({
          type: 'kill',
          player: t.id(name),
          // The Hindu's reincarnation is the Storyteller's choice, in the step of the death.
          answers: id === 'hindu' ? t.answers({ 'Storyteller/reborn': [{ character: 'gnome' }] }) : {},
        });
      expect(t.state('Storyteller', id)).toBe('functional');
      expect(t.world.players.some((p) => p.character === id)).toBe(false);
    });
    continue;
  }
  test('the ' + id + ': working, poisoned until dusk, and dead', () => {
    // What the table owes besides is played out with it (S5): each ability makes the choice of its
    // making, and is called at its place, choosing a bystander and declining where it may.
    const t = carry(new Table([['X', id], ...others()]), QUIET).clock('night'),
      mine = t.ability('X', id),
      x = t.instance(mine);
    expect(t.stateOf(mine)).toBe('functional');
    // A5: the holder's droison suspends it, unless it is one that ignores its holder's droison.
    carry(t, { ...QUIET, before: t.spot('Poi', 'poison') });
    // Two Poisoners share the place, and are one tick (S1).
    const at = t.spot('Poi', 'poison'),
      shares = owing(t.world, CLOCKTOWER).filter((one) => one.at === at && one.x.holder === t.id('X'));
    t.together([
      ['Poi', 'poison', ['X']],
      ...shares.map((one): [string, string, string[], string] => ['X', one.part.id, ['Che'], one.x.ability]),
    ]);
    if (id === 'goon') {
      // The one a Poisoner cannot poison: whoever chooses the Goon first is drunk, and the Goon turns to their side.
      expect([t.droisoned('X'), t.droisoned('Poi'), t.alignment('X'), t.stateOf(mine)]).toEqual([
        false,
        true,
        'evil',
        'functional',
      ]);
    } else expect([t.droisoned('X'), t.stateOf(mine)]).toEqual([true, x.ignoresOwnDroison ? 'functional' : 'dormant']);
    // The poison ends at dusk, and the ability is the same one after it.
    carry(t, QUIET).clock('day', 'dusk');
    expect([t.droisoned('X'), t.stateOf(mine), t.ability('X', id)]).toEqual([false, 'functional', mine]);
    // A4: dead, it is a husk, unless it works when dead.
    t.clock('night').play({ type: 'kill', player: t.id('X') });
    expect([t.alive('X'), t.stateOf(mine)]).toEqual([false, x.worksWhenDead ? 'functional' : 'husk']);
  });
}
