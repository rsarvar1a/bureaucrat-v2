import { describe, expect, test } from 'bun:test';
import { groupByTeam, lookupFor, npcChoices, otherSeated, scriptOf, scriptTitle } from '../src/game/script';
import { jinxesFor, jinxesOwnedBy } from '../src/pack/jinxes';
import { alignmentOf, describe as describeCharacter, iconsOf, setupCounts } from '../src/pack/rules';
import { parseScript } from '../src/pack/script';
import { art, ct, official } from './packs';

const tb = scriptOf(ct, { kind: 'edition', edition: 'tb' });

describe('a base edition', () => {
  test('Trouble Brewing has its twenty-two characters and five Travellers', () => {
    const teams = Object.fromEntries(groupByTeam(ct, tb.characters).map((g) => [g.team, g.characters.length]));
    expect(teams).toEqual({ townsfolk: 13, outsider: 4, minion: 4, demon: 1, traveler: 5 });
  });

  test('the same choice is parsed once', () => {
    expect(scriptOf(ct, { kind: 'edition', edition: 'tb' })).toBe(tb);
    const raw = ['chef', 'imp'];
    expect(scriptOf(ct, { kind: 'custom', raw, source: 'a' })).toBe(scriptOf(ct, { kind: 'custom', raw, source: 'b' }));
    // Another pack is another reading of the same choice.
    expect(scriptOf(official, { kind: 'edition', edition: 'tb' })).not.toBe(tb);
  });

  test('a stored script that is not one reads as empty', () => {
    expect(scriptOf(ct, { kind: 'custom', raw: [42], source: '' }).characters).toEqual([]);
  });

  test('an edition the pack does not have reads as its first', () => {
    expect(scriptOf(ct, { kind: 'edition', edition: 'nosuch' })).toBe(tb);
  });

  test('a script is named without its pack at hand, from the list of packs', () => {
    const scripts = [
      { id: 'tb', name: 'Trouble Brewing' },
      { id: 'bmr', name: 'Bad Moon Rising' },
    ];
    expect(scriptTitle({ kind: 'edition', edition: 'bmr' }, scripts)).toBe('Bad Moon Rising');
    expect(scriptTitle({ kind: 'edition', edition: '' }, scripts)).toBe('Trouble Brewing');
    expect(scriptTitle({ kind: 'edition', edition: 'bmr' })).toBe('bmr');
    expect(scriptTitle({ kind: 'custom', raw: [{ id: '_meta', name: 'Mine' }, 'chef'], source: '' })).toBe('Mine');
    expect(scriptTitle({ kind: 'custom', raw: ['chef'], source: '' })).toBe('Custom script');
  });
});

describe('looking a character up', () => {
  test('one not on the script falls back to the pack', () => {
    const lookup = lookupFor(ct, tb);
    expect(lookup('imp')!.team).toBe('demon');
    expect(lookup('doomsayer')!.team).toBe('fabled');
    expect(lookup('nosuchthing')).toBeNull();
    expect(lookup(null)).toBeNull();
  });

  test('every Fabled, Loric and Traveller of the pack can be brought in', () => {
    expect(npcChoices(ct, tb).some((c) => c.team === 'fabled')).toBe(true);
    expect(npcChoices(ct, tb).some((c) => c.team === 'loric')).toBe(true);
    // Trouble Brewing lists five Travellers of its own; the rest of the official ones are the others.
    const own = tb.characters.filter((c) => c.team === 'traveler').map((c) => c.id);
    const others = otherSeated(ct, tb);
    expect(own.sort()).toEqual(['beggar', 'bureaucrat', 'gunslinger', 'scapegoat', 'thief']);
    expect(others.length).toBeGreaterThan(5);
    expect(others.every((c) => c.team === 'traveler' && !own.includes(c.id))).toBe(true);
  });
});

describe('icons', () => {
  const lookup = lookupFor(official, scriptOf(official, { kind: 'edition', edition: 'tb' }));

  test('an aligned character shows the icon of its alignment', () => {
    expect(iconsOf(official, lookup('chef')!, alignmentOf(official, lookup('chef'), null))[0]).toBe(art('chef_g'));
    expect(iconsOf(official, lookup('imp')!, alignmentOf(official, lookup('imp'), null))[0]).toBe(art('imp_e'));
    expect(iconsOf(official, lookup('chef')!, 'evil')[0]).toBe(art('chef_e'));
  });

  test('a Traveller is unaligned until told otherwise, and a Fabled always is', () => {
    expect(iconsOf(official, lookup('beggar')!, null)[0]).toBe(art('beggar'));
    expect(iconsOf(official, lookup('beggar')!, 'evil')[0]).toBe(art('beggar_e'));
    expect(iconsOf(official, lookup('doomsayer')!, null)).toEqual([art('doomsayer'), art('fabled')]);
  });

  test('the printing without the art draws every character as its type, in its alignment', () => {
    const chef = iconsOf(ct, lookup('chef')!, 'good');
    // Good is what a Townsfolk is, so its plain glyph and its good one are the same picture, given once.
    expect(chef).toEqual([ct.images['townsfolk_g']!]);
    expect(iconsOf(ct, lookup('chef')!, 'evil')[0]).toBe(ct.images['townsfolk_e']!);
    expect(iconsOf(ct, lookup('washerwoman')!, 'good')).toEqual(chef);
    expect(iconsOf(ct, lookup('doomsayer')!, null)).toEqual([ct.images['fabled']!]);
  });

  test('a homebrew character brings its own, flipped when its alignment is', () => {
    const brew = {
      id: 'brew',
      name: 'Brew',
      team: 'townsfolk',
      image: ['https://x/a.png', 'https://x/b.png'],
    };
    expect(iconsOf(official, brew, 'good')[0]).toBe('https://x/a.png');
    expect(iconsOf(official, brew, 'evil')[0]).toBe('https://x/b.png');
    expect(iconsOf(official, { ...brew, image: ['https://x/a.png'] }, 'evil')[0]).toBe('https://x/a.png');
    // A Traveller's are the unaligned one, then one for each alignment in the pack's order.
    const guest = {
      id: 'guest',
      name: 'Guest',
      team: 'traveler',
      image: ['https://x/n.png', 'https://x/g.png', 'https://x/e.png'],
    };
    expect(['good', 'evil', null].map((side) => iconsOf(official, guest, side)[0])).toEqual([
      'https://x/g.png',
      'https://x/e.png',
      'https://x/n.png',
    ]);
  });

  test("the last resort is the type's own glyph, or the pack's for a type it does not know", () => {
    expect(iconsOf(official, { id: 'brew', name: 'Brew', team: 'minion' }, 'evil')).toEqual([
      art('minion_e'),
      art('minion'),
    ]);
    expect(iconsOf(official, { id: 'odd', name: 'Odd', team: 'unknown' }, null)).toEqual([art('custom')]);
  });
});

describe('the shared rules the grimoire leans on', () => {
  test('setup counts for the smallest and largest tables', () => {
    expect(setupCounts(ct, 5)).toEqual({ townsfolk: 3, outsider: 0, minion: 1, demon: 1 });
    expect(setupCounts(ct, 15)).toEqual({ townsfolk: 9, outsider: 2, minion: 3, demon: 1 });
    expect(setupCounts(ct, 20)).toEqual(setupCounts(ct, 15));
    expect(setupCounts(ct, 4)).toBeNull();
    for (let n = 5; n <= 15; n++) {
      const c = setupCounts(ct, n)!;
      expect(Object.values(c).reduce((sum, count) => sum + count, 0)).toBe(n);
    }
  });

  test("a character of the pack is described in the pack's words", () => {
    const teller = describeCharacter(ct, { id: 'fortuneteller', name: 'Fortune Teller', team: 'townsfolk' });
    expect(teller.reminders).toEqual(['Red Herring']);
    expect(teller.ability).toContain('Demon');
    expect(describeCharacter(ct, { id: 'baron', name: 'Baron', team: 'minion' }).setup).toBe(true);
  });

  test('a homebrew entry describes itself', () => {
    const parsed = parseScript(
      [
        {
          id: 'brewer',
          name: 'Brewer',
          team: 'townsfolk',
          ability: 'You brew.',
          reminders: ['Brewed'],
          image: 'https://x/a.png',
        },
        { id: 'chef', jinxes: [{ id: 'brewer', reason: 'The soup is beer.' }] },
      ],
      ct,
    );
    if (!parsed.ok) throw new Error(parsed.reason);
    const [brewer, chef] = parsed.script.characters;
    expect(describeCharacter(ct, brewer!)).toEqual({
      ability: 'You brew.',
      reminders: ['Brewed'],
      remindersGlobal: [],
      setup: false,
    });
    expect(brewer!.image).toEqual(['https://x/a.png']);
    expect(describeCharacter(ct, chef!).ability).toContain('evil');
    expect(jinxesFor(ct, parsed.script.characters)).toEqual([{ a: 'chef', b: 'brewer', reason: 'The soup is beer.' }]);
  });

  test('a jinx belongs to the character that states it', () => {
    const parsed = parseScript(['alchemist', 'spy', 'widow', 'chef'], ct);
    if (!parsed.ok) throw new Error('unparsed');
    const jinxes = jinxesFor(ct, parsed.script.characters);
    expect(
      jinxesOwnedBy(jinxes, 'alchemist')
        .map((j) => j.b)
        .sort(),
    ).toEqual(['spy', 'widow']);
    expect(jinxesOwnedBy(jinxes, 'widow')).toEqual([]);
  });

  test("a script's own rules come from _meta, under either name, and are absent when it states none", () => {
    const ruled = parseScript(
      [{ id: '_meta', name: 'X', bootlegger: ['No Widow ability.', ' ', 'Second rule. '] }, 'chef'],
      ct,
    );
    const plain = parseScript(['chef'], ct);
    const named = parseScript([{ id: '_meta', rules: ['A rule.'] }, 'chef'], ct);
    if (!ruled.ok || !plain.ok || !named.ok) throw new Error('unparsed');
    expect(ruled.script.rules).toEqual(['No Widow ability.', 'Second rule.']);
    expect(plain.script.rules).toBeUndefined();
    expect(named.script.rules).toEqual(['A rule.']);
  });

  test("a script entry's team is one of the pack's types, however the file spells it", () => {
    const parsed = parseScript(
      [
        { id: 'a', name: 'A', team: 'traveller' },
        { id: 'b', name: 'B', team: 'Townsfolk' },
        { id: 'c', name: 'C', team: 'Minions' },
        { id: 'd', name: 'D', team: 'keeper' },
        'nosuchcharacter',
      ],
      ct,
    );
    if (!parsed.ok) throw new Error('unparsed');
    expect(parsed.script.characters.map((c) => c.team)).toEqual([
      'traveler',
      'townsfolk',
      'minion',
      'unknown',
      'unknown',
    ]);
  });

  test('an official jinx shows only when both characters are on the script', () => {
    const both = parseScript(['alchemist', 'spy', 'chef'], ct);
    const one = parseScript(['alchemist', 'chef'], ct);
    if (!both.ok || !one.ok) throw new Error('unparsed');
    expect(jinxesFor(ct, both.script.characters).map((j) => [j.a, j.b])).toEqual([['alchemist', 'spy']]);
    expect(jinxesFor(ct, one.script.characters)).toEqual([]);
  });
});
