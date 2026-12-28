import { expect, test } from 'bun:test';
import { drawn, laneKey, reach } from '../src/engine/arrows';

// The timeline draws the arrows of what is selected, and no others unless all are asked for.

const instances = [
  { id: 'poison', holder: 'Poi' },
  { id: 'philosopher', holder: 'Phi' },
  { id: 'gained', holder: 'Phi' },
  { id: 'empath', holder: 'Emp' },
];
const fields = [
  { id: 'poisoned', source: 'poison' },
  { id: 'drunk', source: 'gained' },
  { id: 'byHand', source: null },
];
const own = (kind: 'player' | 'instance' | 'field', id: string) => [...reach({ kind, id }, instances, fields)].sort();

test('nothing selected, nothing is its own, and no arrow is drawn unless all are', () => {
  const none = reach(null, instances, fields);
  expect(none.size).toBe(0);
  expect(drawn(none, 'instance:poison', 'field:poisoned')).toBe(false);
  expect(drawn(none, 'instance:poison', 'field:poisoned', true)).toBe(true);
});

test("a player's own are the player, their abilities and the fields those are the source of", () => {
  expect(own('player', 'Phi')).toEqual(['field:drunk', 'instance:gained', 'instance:philosopher', 'player:Phi']);
  expect(own('player', 'Emp')).toEqual(['instance:empath', 'player:Emp']);
});

test("an ability's own are itself and its fields, and a field's is itself", () => {
  expect(own('instance', 'poison')).toEqual(['field:poisoned', 'instance:poison']);
  expect(own('instance', 'philosopher')).toEqual(['instance:philosopher']);
  expect(own('field', 'byHand')).toEqual(['field:byHand']);
});

test("an arrow is drawn where either end is the selection's own", () => {
  // The Poisoner chosen: the poison is drawn from the ability to the field and on to the Empath.
  const poisoner = reach({ kind: 'player', id: 'Poi' }, instances, fields);
  expect(drawn(poisoner, laneKey('instance', 'poison'), laneKey('field', 'poisoned'))).toBe(true);
  expect(drawn(poisoner, laneKey('field', 'poisoned'), laneKey('player', 'Emp'))).toBe(true);
  expect(drawn(poisoner, laneKey('field', 'drunk'), laneKey('player', 'Emp'))).toBe(false);
  // The Empath chosen: what lands on them and what holds their ability down, and nothing of the Philosopher's own.
  const empath = reach({ kind: 'player', id: 'Emp' }, instances, fields);
  expect(drawn(empath, laneKey('field', 'poisoned'), laneKey('player', 'Emp'))).toBe(true);
  expect(drawn(empath, laneKey('player', 'Emp'), laneKey('instance', 'empath'))).toBe(true);
  expect(drawn(empath, laneKey('instance', 'gained'), laneKey('field', 'drunk'))).toBe(false);
});
