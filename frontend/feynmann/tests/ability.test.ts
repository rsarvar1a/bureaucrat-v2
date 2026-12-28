import { expect, test } from 'bun:test';
import { ABILITIES, DELEGATES, WINS } from '../scripts/clocktower-abilities';
import { reviveParts, reviveWins, type Part } from '../src/pack/ability';
import { MECHANISMS } from './mechanisms';
import { revivePack } from '../src/pack/types';

const asFile = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

test('every Clocktower ability written in the vocabulary is read back whole', () => {
  for (const [id, parts] of Object.entries(ABILITIES))
    expect([id, reviveParts(asFile(parts))]).toEqual([id, asFile(parts) as Part[]]);
  expect(reviveWins(asFile(WINS))).toEqual(WINS);
});

test('part ids are unique within an ability, and marks that are read are made', () => {
  for (const [id, parts] of Object.entries(ABILITIES)) {
    expect([id, new Set(parts.map((p) => p.id)).size]).toEqual([id, parts.length]);
    // A compound ability and its delegates read one another's marks (A13).
    const delegates = DELEGATES[id] ?? [];
    for (const delegate of delegates)
      expect([id, delegate.id, new Set(delegate.parts.map((p) => p.id)).size]).toEqual([
        id,
        delegate.id,
        delegate.parts.length,
      ]);
    const words = JSON.stringify([parts, delegates]),
      read = [...words.matchAll(/"(?:marked|noted)":"([^"]+)"/g)].map((m) => m[1]),
      made = [...words.matchAll(/"name":"([^"]+)"/g)].map((m) => m[1]);
    expect([id, read.filter((name) => !made.includes(name!))]).toEqual([id, []]);
  }
});

test('a part that says something outside the vocabulary is dropped whole', () => {
  const good = {
    id: 'poison',
    when: { kind: 'night' },
    choose: [{ by: 'holder', of: 'player' }],
    effects: [{ do: 'field', kind: 'droison', on: 'chosen' }],
  };
  expect(reviveParts([good])).toHaveLength(1);
  expect(reviveParts([{ ...good, effects: [{ do: 'explode', on: 'chosen' }] }])).toHaveLength(0);
  expect(
    reviveParts([{ ...good, effects: [{ do: 'field', kind: 'droison', on: 'chosen', forever: true }] }]),
  ).toHaveLength(0);
  expect(reviveParts([{ ...good, when: { kind: 'sometimes' } }])).toHaveLength(0);
  expect(reviveParts([{ ...good, if: { registers: { type: 'agent' }, of: 'whoever' } }])).toHaveLength(0);
  expect(reviveParts([{ ...good, id: 7 }])).toHaveLength(0);
  expect(reviveParts('poison')).toEqual([]);
});

test('nested effects and tests are checked all the way down', () => {
  const part = (effects: unknown) => ({ id: 'p', when: { kind: 'standing' }, effects });
  expect(
    reviveParts([part([{ do: 'either', options: [[{ do: 'kill', on: 'holder' }], [{ do: 'lose' }]] }])]),
  ).toHaveLength(1);
  expect(reviveParts([part([{ do: 'either', options: [[{ do: 'kill', on: 'nobody' }]] }])])).toHaveLength(0);
  // Nothing is left for a place on the sheet (P11): an older pack's part that says so is dropped whole.
  expect(reviveParts([part([{ do: 'later', effects: [{ do: 'lose' }] }])])).toHaveLength(0);
  const rest = (test: unknown) => ({ id: 'p', when: { kind: 'rest', while: test }, effects: [{ do: 'lose' }] });
  expect(reviveParts([rest({ count: { is: { alive: true } }, min: 3, max: 3 })])).toHaveLength(1);
  expect(reviveParts([rest({ count: { is: { alive: 'yes' } } })])).toHaveLength(0);
  expect(reviveParts([rest({ same: ['it'] })])).toHaveLength(0);
});

test('a pack keeps its parts and its win conditions through a save and a load', () => {
  const pack = {
    ...MECHANISMS,
    wins: WINS,
    characters: MECHANISMS.characters.map((c, at) => (at === 0 ? { ...c, parts: ABILITIES['poisoner'] } : c)),
  };
  const back = revivePack(asFile(pack));
  expect(back.ok).toBe(true);
  if (!back.ok) return;
  expect(back.pack.characters[0]!.parts).toEqual(ABILITIES['poisoner']!);
  expect(back.pack.characters[1]!.parts).toEqual([]);
  expect(back.pack.wins).toEqual(WINS);
});
