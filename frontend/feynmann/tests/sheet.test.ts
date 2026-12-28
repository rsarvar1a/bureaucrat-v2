import { expect, test } from 'bun:test';
import { nightSheet } from '@shared/sheet/night';
import { lookupFor } from '@shared/sheet/rules';
import { MECHANISMS } from './mechanisms';
import { revivePack } from '../src/pack/types';
import { scriptOf } from '../src/pack/script';

test('a Feynmann rulepack is read by the shared sheet as it is', () => {
  const script = scriptOf(MECHANISMS, { kind: 'edition', edition: 'mechanisms' });
  expect(script.name).toBe('Mechanisms');
  const sheet = nightSheet(MECHANISMS, script, 'other', [], lookupFor(MECHANISMS, script));
  if (!sheet.ok) throw new Error(sheet.reason);
  expect(sheet.entries.map((entry) => entry.id)).toEqual([
    'dusk',
    'venomer',
    'reveller',
    'silencer',
    'mimic',
    'stalker',
    'watcher',
    'dawn',
  ]);
  expect(sheet.entries[0]!.marker).toBe(true);
});

test('with no script chosen it is every character, and a loaded file is parsed against the pack', () => {
  expect(scriptOf(MECHANISMS, null).characters.length).toBe(MECHANISMS.characters.length);
  const custom = scriptOf(MECHANISMS, {
    kind: 'custom',
    raw: [
      { id: '_meta', name: 'Pair' },
      'stalker',
      { id: 'ghoul', name: 'Ghoul', team: 'fiend', ability: 'Unknown here.' },
    ],
  });
  expect(custom.name).toBe('Pair');
  expect(custom.characters.map((c) => c.id + ':' + c.team)).toEqual(['stalker:fiend', 'ghoul:fiend']);
});

test('scripts and the night survive a rulepack being written out and read back', () => {
  const read = revivePack(JSON.parse(JSON.stringify(MECHANISMS)));
  if (!read.ok) throw new Error(read.reason);
  expect(read.pack.scripts).toEqual(MECHANISMS.scripts);
  expect(read.pack.night?.first).toEqual(MECHANISMS.night!.first);
  expect(read.pack.night?.markers['dawn']?.other).toBe('Wake the town, and say who died.');
  expect(read.pack.types[0]!.plural).toBe('Citizens');
});
