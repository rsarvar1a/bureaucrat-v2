import { expect, test } from 'bun:test';
import { added, changed, deleted, freshKept, picked, renamed, reviveKept } from '../../shared/theme/kept';
import { customFrom } from '../../shared/theme/theme';

test('a fresh browser has a theme of its own and the presets, the first one on', () => {
  const kept = freshKept();
  expect(kept.themes[0]!.name).toBe('My theme');
  expect(kept.themes.length).toBeGreaterThan(1);
  expect(kept.themeId).toBe(kept.themes[0]!.id);
});

test('a change to the theme that is on is kept in its entry, and no other', () => {
  let kept = freshKept();
  kept = { ...kept, ...added(kept, 'mine', 'Mine', customFrom('dark')) };
  expect(kept.themeId).toBe('mine');
  const painted = { ...kept.custom, colors: { bg: '#102030' } };
  kept = { ...kept, ...changed(kept, painted) };
  expect(kept.themes.find((t) => t.id === 'mine')!.theme.colors.bg).toBe('#102030');
  expect(kept.themes[0]!.theme.colors.bg).toBeUndefined();
  kept = { ...kept, ...renamed(kept, 'Night') };
  expect(kept.themes.find((t) => t.id === 'mine')!.name).toBe('Night');
  // picking another puts it on; picking one that is not there changes nothing
  kept = { ...kept, ...picked(kept, kept.themes[0]!.id) };
  expect(kept.custom.base).toBe('light');
  expect(picked(kept, 'nowhere')).toEqual({});
});

test('the one that is on is thrown away for its neighbour, but never the last', () => {
  let kept = freshKept();
  const second = kept.themes[1]!.id;
  kept = { ...kept, ...deleted(kept) };
  expect(kept.themeId).toBe(second);
  const alone = { ...kept, themes: [kept.themes[0]!], themeId: kept.themes[0]!.id };
  expect(deleted(alone)).toEqual({});
});

test('what was saved is made whole', () => {
  const current = freshKept();
  // nothing saved: one theme and the presets
  expect(reviveKept({}, current).themes.length).toBe(current.themes.length);
  // a theme saved from the other site, with junk beside it
  const saved = {
    themes: [{ id: 'a', name: 'A', theme: { base: 'dark', colors: { bg: '#000000', nope: 'x' } } }, { id: 'a' }, 7],
    themeId: 'gone',
    presets: 0,
  };
  const kept = reviveKept(saved, current);
  expect(kept.themeId).toBe('a');
  expect(kept.custom.colors).toEqual({ bg: '#000000' });
  expect(kept.themes.filter((t) => t.id === 'a').length).toBe(1);
  expect(kept.themes.length).toBeGreaterThan(1); // the presets were handed over once
});
