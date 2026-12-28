import { describe, expect, test } from 'bun:test';
import {
  DEFAULTS,
  folderCalled,
  keptOf,
  libraryState,
  owesScripts,
  reviveLibraryState,
  type LibraryState,
} from '@shared/library/kept';
import { EMPTY, filesIn, foldersIn, moveItems, type Kept } from '@shared/library/library';
import {
  copyOf,
  editionOf,
  editionRaw,
  fromOf,
  keptAs,
  keptScript,
  readScripts,
  reviveKeptScript,
  scriptAuthor,
  scriptFile,
  scriptSize,
  scriptsFile,
  type KeptScript,
} from '@shared/library/scripts';
import { emptyShelf, reviveShelf, shelfActs, type Shelf } from '@shared/library/shelf';
import { suggest } from '@shared/library/suggest';
import { bundleOf } from '@shared/library/library';
import { addedAll, freshKept, removed, renamedAt } from '@shared/theme/kept';
import { customFrom } from '@shared/theme/theme';

const counter = () => {
  let n = 0;
  return () => 'id' + ++n;
};
const note = (id: string, name: string): Kept => ({ id, name, createdAt: 1, updatedAt: 1 });
/** A shelf held in a variable, as a site holds one in a store. */
const held = <T extends Kept>(start: Shelf<T> = emptyShelf()) => {
  const box = { now: start };
  return {
    box,
    acts: shelfActs(
      () => box.now,
      (next) => (box.now = next),
      counter(),
    ),
  };
};
const TB = { id: 'tb', name: 'Trouble Brewing', author: 'TPI', characters: ['washerwoman', 'imp'] };
const RAW = [{ id: '_meta', name: 'Poison Pen', author: 'Tester' }, 'washerwoman', { id: 'imp' }];

describe('a shelf', () => {
  test('puts a file under a name no other there has', () => {
    const { box, acts } = held<Kept>();
    acts.put(note('a', 'Notes'));
    expect(acts.put(note('b', 'Notes')).name).toBe('Notes 2');
    const folder = acts.addFolder(null);
    expect(acts.put(note('c', 'Notes'), folder.id).name).toBe('Notes');
    expect(filesIn(box.now.library, box.now.files, folder.id).map((file) => file.id)).toEqual(['c']);
  });
  test('renames, copies and throws away', () => {
    const { box, acts } = held<Kept>();
    acts.put(note('a', 'One'));
    acts.rename('a', 'First');
    expect(box.now.files['a']?.name).toBe('First');
    const folder = acts.addFolder(null);
    acts.move([{ kind: 'file', id: 'a' }], folder.id);
    const copied = acts.copy([{ kind: 'folder', id: folder.id }], null);
    expect(copied).toHaveLength(1);
    expect(copied[0]?.kind).toBe('folder');
    expect(Object.keys(box.now.files)).toHaveLength(2);
    // A folder thrown away takes what is in it.
    acts.remove([{ kind: 'folder', id: folder.id }]);
    expect(Object.keys(box.now.files)).toHaveLength(1);
    expect(box.now.files['a']).toBeUndefined();
  });
  test('sets down what a file held, and counts it', () => {
    const { box, acts } = held<Kept>();
    const came = acts.place(
      { files: [note('x', 'X')], folders: [{ name: 'In', files: [note('y', 'Y')], folders: [] }] },
      null,
    );
    expect(came).toBe(2);
    expect(foldersIn(box.now.library, null).map((folder) => folder.name)).toEqual(['In']);
    expect(Object.keys(box.now.files)).toHaveLength(2);
  });
  test('is read back without what is no longer a file', () => {
    const shelf = reviveShelf(
      { files: { a: note('a', 'A'), b: 'nonsense' }, library: { folders: {}, places: { b: 'nowhere', a: 'gone' } } },
      (one) => (one && typeof one === 'object' ? (one as Kept) : null),
    );
    expect(Object.keys(shelf.files)).toEqual(['a']);
    expect(shelf.library.places).toEqual({});
    expect(reviveShelf(null, () => null)).toEqual(emptyShelf());
  });
});

describe('kept scripts', () => {
  test('a script is named by itself, then by what it is called', () => {
    expect(keptScript('a', RAW).name).toBe('Poison Pen');
    expect(keptScript('a', ['imp'], 'from-a-file').name).toBe('from-a-file');
    expect(keptScript('a', ['imp']).name).toBe('Script');
    expect(scriptAuthor(RAW)).toBe('Tester');
    expect(scriptSize(RAW)).toBe(2);
  });
  test('the same script is found again whatever it is called', () => {
    const files = { a: keptScript('a', RAW, 'Mine') };
    expect(keptAs(files, JSON.parse(JSON.stringify(RAW)) as unknown[])?.id).toBe('a');
    expect(keptAs(files, ['imp'])).toBeUndefined();
  });
  test('a script, a list of them and a folder of them are all read', () => {
    const newId = counter();
    expect(readScripts(RAW, newId)?.files.map((file) => file.name)).toEqual(['Poison Pen']);
    expect(readScripts(['imp'], newId, 'bare')?.files[0]?.name).toBe('bare');
    expect(readScripts({ nothing: true }, newId)).toBeNull();
    const shelf = held<KeptScript>();
    const folder = shelf.acts.addFolder(null);
    shelf.acts.put(keptScript('s', RAW), folder.id);
    const file = scriptsFile(bundleOf(shelf.box.now.library, shelf.box.now.files, null, 'All'));
    const back = readScripts(JSON.parse(JSON.stringify(file)), newId);
    // The file is a folder of its own name, holding what was exported.
    expect(back?.folders[0]?.name).toBe('All');
    expect(back?.folders[0]?.folders[0]?.files.map((one) => one.name)).toEqual(['Poison Pen']);
    // One script goes out as the script tool's own JSON.
    expect(scriptFile(keptScript('s', RAW))).toEqual(RAW);
  });
  test("a copy of a pack's own script knows what it is a copy of", () => {
    const copy: KeptScript = { ...keptScript('c', editionRaw(TB), TB.name), from: fromOf('clocktower', 'tb') };
    expect(reviveKeptScript(JSON.parse(JSON.stringify(copy)))?.from).toBe('clocktower/tb');
    expect(editionOf(copy, 'clocktower', [TB])?.id).toBe('tb');
    expect(copyOf({ c: copy }, 'clocktower', TB)?.id).toBe('c');
    // Of another pack, or a pack whose script has since changed, it is a script like any other.
    expect(editionOf(copy, 'other', [TB])).toBeUndefined();
    expect(editionOf(copy, 'clocktower', [{ ...TB, characters: ['imp'] }])).toBeUndefined();
    expect(editionOf(keptScript('k', editionRaw(TB)), 'clocktower', [TB])).toBeUndefined();
    expect(reviveKeptScript({ id: 'x', raw: 'no' })).toBeNull();
  });
});

describe('what a library keeps', () => {
  const made = () => {
    const box = {} as { now: LibraryState<'games'> };
    box.now = libraryState<'games'>(
      (patch) => (box.now = { ...box.now, ...patch }),
      () => box.now,
      'games',
      counter(),
    );
    return box;
  };
  test('a script is kept once', () => {
    const box = made();
    const first = box.now.keepScript(RAW);
    expect(box.now.keepScript(JSON.parse(JSON.stringify(RAW)) as unknown[], 'again').id).toBe(first.id);
    expect(Object.keys(box.now.scripts.files)).toHaveLength(1);
  });
  test("the site's themes and rulepacks are filed in their default folders, once", () => {
    const box = made();
    box.now.giveThemes(['preset:a', 'preset:b']);
    const folder = foldersIn(box.now.themes, null)[0]!;
    expect(folder.name).toBe(DEFAULTS.themes);
    expect(box.now.themes.places).toEqual({ 'preset:a': folder.id, 'preset:b': folder.id });
    // One moved out is not put back, and a later one joins the folder there is.
    box.now.setThemes(moveItems(box.now.themes, [{ kind: 'file', id: 'preset:a' }], null));
    box.now.giveThemes(['preset:a', 'preset:c']);
    expect(box.now.themes.places).toEqual({ 'preset:b': folder.id, 'preset:c': folder.id });
    expect(foldersIn(box.now.themes, null)).toHaveLength(1);
    box.now.givePacks(['clocktower']);
    expect(foldersIn(box.now.packs, null).map((one) => one.name)).toEqual([DEFAULTS.packs]);
    // Moved out it stays out; removed and added again, it is filed in the default folder again.
    const packs = foldersIn(box.now.packs, null)[0]!;
    box.now.setPacks(moveItems(box.now.packs, [{ kind: 'file', id: 'clocktower' }], null));
    box.now.givePacks(['clocktower']);
    expect(box.now.packs.places['clocktower']).toBeUndefined();
    box.now.givePacks([], ['clocktower']);
    expect(box.now.given).not.toContain('pack:clocktower');
    box.now.givePacks(['clocktower']);
    expect(box.now.packs.places['clocktower']).toBe(packs.id);
    // Nothing to give makes no folder.
    expect(foldersIn(made().now.themes, null)).toEqual([]);
  });
  test("a rulepack's scripts are copied into the default folder, once", () => {
    const box = made();
    expect(owesScripts(box.now.given, 'clocktower', ['tb'])).toBe(true);
    box.now.giveScripts('clocktower', [TB]);
    const folder = foldersIn(box.now.scripts.library, null)[0]!;
    expect(folder.name).toBe(DEFAULTS.scripts);
    const copies = filesIn(box.now.scripts.library, box.now.scripts.files, folder.id);
    expect(copies.map((copy) => [copy.name, copy.from])).toEqual([['Trouble Brewing', 'clocktower/tb']]);
    expect(owesScripts(box.now.given, 'clocktower', ['tb'])).toBe(false);
    expect(owesScripts(box.now.given, 'clocktower', ['tb', 'bmr'])).toBe(true);
    // Thrown away, it is not handed back when the pack is added again.
    box.now.setScripts(emptyShelf());
    box.now.giveScripts('clocktower', [TB]);
    expect(Object.keys(box.now.scripts.files)).toHaveLength(0);
  });
  test('is saved and read back', () => {
    const box = made();
    box.now.keepScript(RAW);
    box.now.giveScripts('clocktower', [TB]);
    box.now.givePacks(['clocktower']);
    box.now.setSort('scripts', { by: 'created', descending: true });
    const back = reviveLibraryState(JSON.parse(JSON.stringify(keptOf(box.now))), made().now);
    expect(Object.keys(back.scripts.files)).toHaveLength(2);
    expect(back.given).toEqual(box.now.given);
    expect(back.packs).toEqual(box.now.packs);
    expect(back.sorts.scripts).toEqual({ by: 'created', descending: true });
    expect(back.tab).toBe('games');
    // Nothing saved, or nonsense, is an empty library.
    const empty = reviveLibraryState({ scripts: 3, sorts: { packs: { by: 'sideways' } }, given: 'x' }, made().now);
    expect(empty.scripts).toEqual(emptyShelf());
    expect(empty.sorts.packs.by).toBe('name');
    expect(empty.given).toEqual([]);
  });
  test('a folder is found by its name before one is made', () => {
    const first = folderCalled(EMPTY, 'Default scripts', () => 'f1');
    expect(first.id).toBe('f1');
    expect(folderCalled(first.library, 'Default scripts', () => 'f2').id).toBe('f1');
  });
});

describe('what a typed word finds', () => {
  const items = [
    { id: '1', name: 'Rosé Pine', detail: 'on dark' },
    { id: '2', name: 'Solarized Dark' },
    { id: '3', name: 'Dracula', detail: 'on dark' },
    { id: '4', name: 'Gruvbox Dark', group: 'Presets' },
  ];
  const found = (query: string) => suggest(items, query).map((item) => item.id);
  test('nothing typed is everything, as listed', () => {
    expect(found('  ')).toEqual(['1', '2', '3', '4']);
  });
  test('a name that begins with it comes first, then a word that does, then what is said of it', () => {
    expect(found('d')).toEqual(['3', '2', '4', '1']);
    expect(found('dark')).toEqual(['2', '4', '1', '3']);
  });
  test('accents and case are nothing, and every word must be found', () => {
    expect(found('rose')).toEqual(['1']);
    expect(found('PINE dark')).toEqual(['1']);
    expect(found('presets gruv')).toEqual(['4']);
    expect(found('light')).toEqual([]);
  });
});

describe('themes changed from the library', () => {
  const kept = freshKept();
  test('one is renamed where it is, worn or not', () => {
    const other = kept.themes[1]!;
    expect(renamedAt(kept, other.id, 'Mine too').themes?.find((entry) => entry.id === other.id)?.name).toBe('Mine too');
  });
  test('those a file brings are added with nothing put on', () => {
    const patch = addedAll(kept, [{ id: 'n', name: 'New', theme: customFrom('dark') }]);
    expect(patch.themes).toHaveLength(kept.themes.length + 1);
    expect(patch.themeId).toBeUndefined();
  });
  test('the one worn thrown away puts on the first left, and one is always left', () => {
    const patch = removed(kept, [kept.themeId]);
    expect(patch.themes).toHaveLength(kept.themes.length - 1);
    expect(patch.themeId).toBe(kept.themes[1]!.id);
    expect(removed(kept, ['nobody'])).toEqual({});
    const all = removed(
      kept,
      kept.themes.map((entry) => entry.id),
    );
    expect(all.themes).toHaveLength(1);
  });
});
