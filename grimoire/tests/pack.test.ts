import { describe, expect, test } from 'bun:test';
import { hasOf } from '../src/hotkeys/has';
import { labelOf, offered } from '../src/hotkeys/actions';
import { scriptOf } from '../src/game/script';
import { infoOf, packKey, packTitle, readPack, revivePack } from '../src/pack/revive';
import { alignmentOf, nextAlignment, setupCounts, typeNamed, wearersOf } from '../src/pack/rules';
import { EXAMPLE } from '../scripts/example-pack';
import type { Rulepack } from '../src/pack/types';
import { ct, official } from './packs';

const bare = {
  format: 'grimoire.rulepack',
  version: 1,
  id: 'bare',
  name: 'Bare',
  types: [{ id: 'role', label: 'Role', plural: 'Roles', alignment: null, role: 'dealt' }],
  characters: [{ id: 'baker', name: 'Baker', type: 'role' }],
};

const revived = (raw: unknown): Rulepack => {
  const read = revivePack(raw);
  if (!read.ok) throw new Error(read.reason);
  return read.pack;
};

describe('reading a rulepack', () => {
  test('what is not one is refused, with a reason', () => {
    for (const raw of [
      null,
      [],
      { ...bare, format: 'grimoire.folder' },
      { ...bare, id: undefined },
      { ...bare, name: '' },
      { ...bare, types: [] },
      { ...bare, characters: [] },
    ]) {
      const read = revivePack(raw);
      expect(read.ok).toBe(false);
      if (!read.ok) expect(read.reason.length).toBeGreaterThan(0);
    }
    expect(readPack('not json').ok).toBe(false);
    expect(readPack(JSON.stringify(bare)).ok).toBe(true);
  });

  test('the least of one reads, and is given a script of everything in it', () => {
    const pack = revived(bare);
    expect(pack.alignments).toEqual([]);
    expect(pack.scripts.map((script) => script.characters)).toEqual([['baker']]);
    expect(scriptOf(pack, { kind: 'edition', edition: '' }).characters.map((c) => c.id)).toEqual(['baker']);
  });

  test('what does not hold together is dropped and the rest kept', () => {
    const pack = revived({
      ...bare,
      alignments: [{ id: 'good', label: 'Good' }, { label: 'Nameless' }, 7],
      characters: [
        ...bare.characters,
        { id: 'ghost', name: 'Ghost', type: 'nosuchtype' },
        {
          id: 'miller',
          name: 'Miller',
          type: 'role',
          icons: { base: 'mill' },
          jinxes: [{ id: 'nobody', reason: 'x' }],
        },
        'junk',
      ],
      scripts: [{ id: 'one', name: 'One', characters: ['baker', 'nobody', 'miller'] }],
      night: { first: ['baker', 'nobody'], other: [], markers: {} },
      images: { mill: 'data:image/png;base64,AAAA', bad: 'javascript:alert(1)', page: 'data:text/html;base64,AAAA' },
    });
    expect(pack.alignments.map((a) => a.id)).toEqual(['good']);
    expect(pack.characters.map((c) => c.id)).toEqual(['baker', 'miller']);
    expect(pack.scripts[0]!.characters).toEqual(['baker', 'miller']);
    expect(pack.night?.first).toEqual(['baker']);
    expect(Object.keys(pack.images)).toEqual(['mill']);
  });

  test('a pack reads back as itself', () => {
    for (const pack of [EXAMPLE, ct]) expect(revived(JSON.parse(JSON.stringify(pack)))).toEqual(pack);
  });

  test('a pack is listed without being held: its title, its size and the names of its scripts', () => {
    expect(packTitle(ct)).toBe('Blood on the Clocktower (no pictures)');
    expect(packTitle(revived(bare))).toBe('Bare');
    expect(infoOf(ct)).toMatchObject({ id: 'clocktower', characters: ct.characters.length });
    expect(infoOf(ct).scripts.map((script) => script.id)).toEqual(['tb', 'bmr', 'snv']);
  });
});

describe('printings of one pack', () => {
  test('are kept under their variants, so two of one id sit side by side and the same one replaces itself', () => {
    expect(packKey(ct)).toBe('clocktower~no-pictures');
    expect(packKey(official)).toBe('clocktower~official-art');
    expect(packKey({ id: 'bare' })).toBe('bare');
    expect(packKey({ id: 'bare', variant: '  Second   Printing! ' })).toBe('bare~second-printing');
    expect(packKey({ id: 'bare', variant: '!!' })).toBe('bare');
    expect(infoOf(official)).toMatchObject({ key: 'clocktower~official-art', id: 'clocktower' });
  });
});

describe('the two printings of Clocktower', () => {
  test('are one pack to a game, and differ only in their pictures', () => {
    expect(official.id).toBe(ct.id);
    const plain = (pack: Rulepack) => pack.characters.map((character) => ({ ...character, icons: undefined }));
    expect(plain(official)).toEqual(plain(ct));
    expect(official.night).toMatchObject({ first: ct.night!.first, other: ct.night!.other });
  });

  test('the one the site carries has no picture that was not drawn here', () => {
    expect(Object.values(ct.images).every((address) => address.startsWith('data:image/svg+xml,'))).toBe(true);
    expect(ct.characters.every((character) => character.icons === undefined)).toBe(true);
    expect(ct.life).toBeUndefined();
    expect(ct.notice).toContain('Community Created Content Policy');
  });
});

describe('alignments', () => {
  test("a press goes through the default and then each of the pack's, however many there are", () => {
    const cycle = (pack: Rulepack) => {
      const seen: (string | null)[] = [null];
      for (let next = nextAlignment(pack, null); next !== null; next = nextAlignment(pack, next)) seen.push(next);
      return seen;
    };
    expect(cycle(ct)).toEqual([null, 'good', 'evil']);
    expect(cycle(revived(bare))).toEqual([null]);
    const three = revived({ ...bare, alignments: ['sun', 'moon', 'stars'].map((id) => ({ id, label: id })) });
    expect(cycle(three)).toEqual([null, 'sun', 'moon', 'stars']);
  });

  test("a character is its type's side until told otherwise, and one the pack has not is no side", () => {
    const imp = { id: 'imp', name: 'Imp', team: 'demon' };
    expect(alignmentOf(ct, imp, null)).toBe('evil');
    expect(alignmentOf(ct, imp, 'good')).toBe('good');
    expect(alignmentOf(ct, imp, 'third-side')).toBe('evil');
    expect(alignmentOf(ct, { id: 'thief', name: 'Thief', team: 'traveler' }, null)).toBeNull();
  });
});

describe('what a pack has', () => {
  test('types are found by id, label, plural or alias', () => {
    expect(['townsfolk', 'Townsfolk', 'Minions', 'traveller', 'TRAVELER'].map((raw) => typeNamed(ct, raw))).toEqual([
      'townsfolk',
      'townsfolk',
      'minion',
      'traveler',
      'traveler',
    ]);
    expect(typeNamed(ct, 'keeper')).toBe('unknown');
    expect(typeNamed(EXAMPLE, 'Keepers')).toBe('keeper');
  });

  test('a setup table is held to its ends, and a pack without one has no counts', () => {
    expect(setupCounts(EXAMPLE, 4)).toBeNull();
    expect(setupCounts(EXAMPLE, 30)).toEqual(setupCounts(EXAMPLE, 10));
    expect(setupCounts(revived(bare), 7)).toBeNull();
  });

  test("the theme's colours are called by what wears them", () => {
    expect(wearersOf(ct, 'good')).toEqual(['Townsfolk']);
    expect(wearersOf(ct, 'accent')).toEqual(['Fabled', 'Loric']);
    expect(wearersOf(EXAMPLE, 'evil')).toEqual(['Wreckers']);
    expect(wearersOf(revived(bare), 'good')).toEqual([]);
  });

  test('what it has not is not offered, and its trays are called what it calls them', () => {
    const full = hasOf(ct, scriptOf(ct, { kind: 'edition', edition: 'tb' }));
    expect(
      ['pane.bluffs', 'pane.npcs', 'sheet.first', 'selection.shuffle'].every((id) => offered(id as never, full)),
    ).toBe(true);
    expect(labelOf('pane.bluffs', full)).toBe('Demon bluffs');
    expect(labelOf('pane.npcs', full)).toBe('Fabled & Loric');
    const pack = revived(bare);
    const none = hasOf(pack, scriptOf(pack, { kind: 'edition', edition: '' }));
    expect(
      [
        'pane.bluffs',
        'pane.npcs',
        'panel.left',
        'sheet.first',
        'sheet.other',
        'night.badges',
        'selection.shuffle',
      ].some((id) => offered(id as never, none)),
    ).toBe(false);
    expect(offered('pane.seats', none)).toBe(true);
  });
});
