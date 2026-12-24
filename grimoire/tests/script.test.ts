import { describe, expect, test } from 'bun:test';
import { describe as describeCharacter } from '@clocktower/characters';
import { jinxesFor, jinxesOwnedBy } from '@clocktower/jinxes';
import { parseScript } from '@clocktower/parse';
import { setupCounts } from '@clocktower/setup';
import {
  alignmentOf,
  groupByTeam,
  iconsOf,
  lookupFor,
  npcChoices,
  scriptOf,
  otherTravellers,
} from '../src/game/script';

const tb = scriptOf({ kind: 'edition', edition: 'tb' });

describe('a base edition', () => {
  test('Trouble Brewing has its twenty-two characters and five Travellers', () => {
    const teams = Object.fromEntries(groupByTeam(tb.characters).map((g) => [g.team, g.characters.length]));
    expect(teams).toEqual({ townsfolk: 13, outsider: 4, minion: 4, demon: 1, traveler: 5 });
  });

  test('the same choice is parsed once', () => {
    expect(scriptOf({ kind: 'edition', edition: 'tb' })).toBe(tb);
    const raw = ['chef', 'imp'];
    expect(scriptOf({ kind: 'custom', raw, source: 'a' })).toBe(scriptOf({ kind: 'custom', raw, source: 'b' }));
  });

  test('a stored script that is not one reads as empty', () => {
    expect(scriptOf({ kind: 'custom', raw: [42], source: '' }).characters).toEqual([]);
  });
});

describe('looking a character up', () => {
  test('one not on the script falls back to the official data', () => {
    const lookup = lookupFor(tb);
    expect(lookup('imp')!.team).toBe('demon');
    expect(lookup('doomsayer')!.team).toBe('fabled');
    expect(lookup('nosuchthing')).toBeNull();
    expect(lookup(null)).toBeNull();
  });

  test('every official Fabled, Loric and Traveller can be brought in', () => {
    expect(npcChoices(tb).some((c) => c.team === 'fabled')).toBe(true);
    expect(npcChoices(tb).some((c) => c.team === 'loric')).toBe(true);
    // Trouble Brewing lists five Travellers of its own; the rest of the official ones are the others.
    const own = tb.characters.filter((c) => c.team === 'traveler').map((c) => c.id);
    const others = otherTravellers(tb);
    expect(own.sort()).toEqual(['beggar', 'bureaucrat', 'gunslinger', 'scapegoat', 'thief']);
    expect(others.length).toBeGreaterThan(5);
    expect(others.every((c) => c.team === 'traveler' && !own.includes(c.id))).toBe(true);
  });
});

describe('icons', () => {
  const lookup = lookupFor(tb);

  test('an aligned character shows the icon of its alignment', () => {
    expect(iconsOf(lookup('chef')!, alignmentOf(lookup('chef'), null))[0]).toBe('chef_g');
    expect(iconsOf(lookup('imp')!, alignmentOf(lookup('imp'), null))[0]).toBe('imp_e');
    expect(iconsOf(lookup('chef')!, 'evil')[0]).toBe('chef_e');
  });

  test('a Traveller is unaligned until told otherwise, and a Fabled always is', () => {
    expect(iconsOf(lookup('beggar')!, null)[0]).toBe('beggar');
    expect(iconsOf(lookup('beggar')!, 'evil')[0]).toBe('beggar_e');
    expect(iconsOf(lookup('doomsayer')!, null)).toEqual(['doomsayer', 'fabled']);
  });

  test('a homebrew character brings its own, flipped when its alignment is', () => {
    const brew = {
      id: 'brew',
      name: 'Brew',
      team: 'townsfolk' as const,
      image: ['https://x/a.png', 'https://x/b.png'],
    };
    expect(iconsOf(brew, 'good')[0]).toBe('https://x/a.png');
    expect(iconsOf(brew, 'evil')[0]).toBe('https://x/b.png');
    expect(iconsOf({ ...brew, image: ['https://x/a.png'] }, 'evil')[0]).toBe('https://x/a.png');
  });

  test("the last resort is the team's own glyph", () => {
    expect(iconsOf({ id: 'brew', name: 'Brew', team: 'minion' }, 'evil').at(-1)).toBe('minion');
    expect(iconsOf({ id: 'odd', name: 'Odd', team: 'unknown' }, null).at(-1)).toBe('custom');
  });
});

describe('the shared rules the grimoire leans on', () => {
  test('setup counts for the smallest and largest tables', () => {
    expect(setupCounts(5)).toEqual({ townsfolk: 3, outsider: 0, minion: 1, demon: 1 });
    expect(setupCounts(15)).toEqual({ townsfolk: 9, outsider: 2, minion: 3, demon: 1 });
    expect(setupCounts(20)).toEqual(setupCounts(15));
    expect(setupCounts(4)).toBeNull();
    for (let n = 5; n <= 15; n++) {
      const c = setupCounts(n)!;
      expect(c.townsfolk + c.outsider + c.minion + c.demon).toBe(n);
    }
  });

  test('an official character is described from the official data', () => {
    const teller = describeCharacter({ id: 'fortuneteller', name: 'Fortune Teller', team: 'townsfolk' });
    expect(teller.reminders).toEqual(['Red Herring']);
    expect(teller.ability).toContain('Demon');
    expect(describeCharacter({ id: 'baron', name: 'Baron', team: 'minion' }).setup).toBe(true);
  });

  test('a homebrew entry describes itself', () => {
    const parsed = parseScript([
      {
        id: 'brewer',
        name: 'Brewer',
        team: 'townsfolk',
        ability: 'You brew.',
        reminders: ['Brewed'],
        image: 'https://x/a.png',
      },
      { id: 'chef', jinxes: [{ id: 'brewer', reason: 'The soup is beer.' }] },
    ]);
    if (!parsed.ok) throw new Error(parsed.reason);
    const [brewer, chef] = parsed.script.characters;
    expect(describeCharacter(brewer!)).toEqual({
      ability: 'You brew.',
      reminders: ['Brewed'],
      remindersGlobal: [],
      setup: false,
    });
    expect(brewer!.image).toEqual(['https://x/a.png']);
    expect(describeCharacter(chef!).ability).toContain('evil');
    expect(jinxesFor(parsed.script.characters)).toEqual([{ a: 'chef', b: 'brewer', reason: 'The soup is beer.' }]);
  });

  test('a jinx belongs to the character that states it', () => {
    const parsed = parseScript(['alchemist', 'spy', 'widow', 'chef']);
    if (!parsed.ok) throw new Error('unparsed');
    const jinxes = jinxesFor(parsed.script.characters);
    expect(
      jinxesOwnedBy(jinxes, 'alchemist')
        .map((j) => j.b)
        .sort(),
    ).toEqual(['spy', 'widow']);
    expect(jinxesOwnedBy(jinxes, 'widow')).toEqual([]);
  });

  test("the Bootlegger's rules come from _meta, and are absent when it states none", () => {
    const ruled = parseScript([
      { id: '_meta', name: 'X', bootlegger: ['No Widow ability.', ' ', 'Second rule. '] },
      'chef',
    ]);
    const plain = parseScript(['chef']);
    if (!ruled.ok || !plain.ok) throw new Error('unparsed');
    expect(ruled.script.bootlegger).toEqual(['No Widow ability.', 'Second rule.']);
    expect(plain.script.bootlegger).toBeUndefined();
  });

  test('an official jinx shows only when both characters are on the script', () => {
    const both = parseScript(['alchemist', 'spy', 'chef']);
    const one = parseScript(['alchemist', 'chef']);
    if (!both.ok || !one.ok) throw new Error('unparsed');
    expect(jinxesFor(both.script.characters).map((j) => [j.a, j.b])).toEqual([['alchemist', 'spy']]);
    expect(jinxesFor(one.script.characters)).toEqual([]);
  });
});
