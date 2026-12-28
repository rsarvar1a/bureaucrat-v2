import { expect, test } from 'bun:test';
import { matches, stepCommands, typedCommands } from '../src/commands';
import { emptyTree, play, worlds } from '../src/engine/tree';
import {
  PANELS,
  defaultLayout,
  dockOf,
  drawn,
  dropOn,
  groupsOf,
  isShown,
  place,
  press,
  reveal,
  reviveLayout,
  setGrouped,
  slide,
  squeezed,
  toggleHidden,
  type Layout,
  type Node,
} from '../src/layout/model';
import { MECHANISMS } from './mechanisms';

/** A dock's tree written out: tabs in brackets with the showing one starred, splits as row(...) or column(...). */
const shape = (node: Node | null): string =>
  !node
    ? '-'
    : node.kind === 'group'
      ? '[' + node.panels.map((p) => (p === node.active ? p + '*' : p)).join(' ') + ']'
      : node.dir + '(' + node.children.map(shape).join(' ') + ')';
const docks = (l: Layout) => [shape(l.docks.left.root), shape(l.docks.right.root), shape(l.docks.bottom.root)];

test('a tab shows its panel, and pressed again closes the dock', () => {
  let l = defaultLayout();
  expect(docks(l)).toEqual(['-', '[script* night assistant]', '[state* variations]']);
  expect(isShown(l, 'script')).toBe(true);
  l = press(l, 'assistant');
  expect([isShown(l, 'assistant'), isShown(l, 'script')]).toEqual([true, false]);
  l = press(l, 'assistant');
  expect(drawn(l, 'right')).toBeNull();
  expect(isShown(press(l, 'script'), 'script')).toBe(true);
});

test('a panel moves to another dock, in order, and what it leaves closes when empty', () => {
  let l = place(defaultLayout(), 'assistant', 'left');
  expect(docks(l)).toEqual(['[assistant*]', '[script* night]', '[state* variations]']);
  expect(l.docks.left.open).toBe(true);
  l = place(place(l, 'script', 'bottom', 'state'), 'night', 'bottom');
  expect(docks(l)).toEqual(['[assistant*]', '-', '[script state variations night*]']);
  expect(l.docks.right.open).toBe(false);
  // Within its own group a drop on another tab is a reorder.
  expect(shape(place(l, 'variations', 'bottom', 'script').docks.bottom.root)).toBe('[variations* script state night]');
  for (const panel of PANELS)
    expect(groupsOf(l.docks[dockOf(l, panel)].root).flatMap((g) => g.panels)).toContain(panel);
});

test('dropped on an edge a panel splits the pane there; in the middle it joins the tabs', () => {
  let l = dropOn(defaultLayout(), 'night', 'script', 'bottom');
  expect(shape(l.docks.right.root)).toBe('column([script* assistant] [night*])');
  expect([isShown(l, 'script'), isShown(l, 'night')]).toEqual([true, true]);
  // The same way again is one more pane of the same split, not a split inside it.
  l = dropOn(l, 'assistant', 'night', 'top');
  expect(shape(l.docks.right.root)).toBe('column([script*] [assistant*] [night*])');
  expect((l.docks.right.root as { sizes: number[] }).sizes.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  // The other way is a split within that pane, and from another dock.
  l = dropOn(l, 'variations', 'night', 'left');
  expect(shape(l.docks.right.root)).toBe('column([script*] [assistant*] row([variations*] [night*]))');
  expect(shape(l.docks.bottom.root)).toBe('[state*]');
  // The middle joins; a pane left empty goes, and the split with it.
  l = dropOn(l, 'variations', 'script', 'centre');
  expect(shape(l.docks.right.root)).toBe('column([script variations*] [assistant*] [night*])');
  // On its own pane's edge a panel is split out of it; alone there, or in its middle, nothing happens.
  expect(shape(dropOn(l, 'variations', 'variations', 'right').docks.right.root)).toBe(
    'column(row([script*] [variations*]) [assistant*] [night*])',
  );
  expect(dropOn(l, 'night', 'night', 'left')).toBe(l);
  expect(dropOn(l, 'script', 'variations', 'centre')).toBe(l);
});

test('the bar between two panes slides, within bounds, leaving the others be', () => {
  let l = dropOn(dropOn(defaultLayout(), 'night', 'script', 'bottom'), 'assistant', 'night', 'bottom');
  const sizes = () => (l.docks.right.root as { sizes: number[] }).sizes;
  const third = sizes()[2]!;
  l = slide(l, 'right', [], 0, 1, 0.75);
  expect(sizes()[0]! / (sizes()[0]! + sizes()[1]!)).toBeCloseTo(0.75);
  expect(sizes()[2]).toBeCloseTo(third);
  l = slide(l, 'right', [], 0, 1, 0.01);
  expect(sizes()[0]! / (sizes()[0]! + sizes()[1]!)).toBeCloseTo(0.12);
});

test('the hide group goes away and comes back together, and showing one of it ends the hiding', () => {
  let l = toggleHidden(defaultLayout());
  expect([drawn(l, 'bottom'), isShown(l, 'script')]).toEqual([null, true]);
  expect(isShown(toggleHidden(l), 'state')).toBe(true);
  l = reveal(l, 'variations');
  expect([l.hidden, isShown(l, 'variations')]).toEqual([false, true]);
  // In a split, only the panes showing a panel of the group go.
  const split = toggleHidden(setGrouped(dropOn(defaultLayout(), 'night', 'script', 'bottom'), 'night', true));
  expect(shape(drawn(split, 'right'))).toBe('[script* assistant]');
  expect(shape(split.docks.right.root)).toBe('column([script* assistant] [night*])');
});

test('a damaged or older save is made whole, and a panel that is no more is dropped', () => {
  // The form from before docks could be split, with a panel since removed and without one since added.
  const old = reviveLayout({
    docks: {
      left: { panels: ['actions', 'script', 'script', 'nonsense'], active: 'actions', open: true, size: 5 },
      right: { panels: ['script', 'assistant'], active: 'assistant', open: true },
    },
    hideGroup: ['actions', 'state'],
  });
  expect(docks(old)).toEqual(['[script*]', '[assistant* night]', '[state* variations]']);
  expect(old.docks.left).toMatchObject({ open: true, size: 220 });
  expect(old.docks.bottom.open).toBe(false);
  expect(old.hideGroup).toEqual(['state']);
  const split = dropOn(dropOn(defaultLayout(), 'night', 'script', 'bottom'), 'variations', 'night', 'left');
  expect(reviveLayout(JSON.parse(JSON.stringify(split)))).toEqual(split);
  expect(
    shape(
      reviveLayout({
        docks: {
          right: {
            root: {
              kind: 'split',
              dir: 'row',
              children: [{ panels: ['script'] }, { panels: ['bogus'] }],
              sizes: [1, 'x'],
            },
            open: true,
          },
        },
      }).docks.right.root,
    ),
  ).toBe('[script* night assistant]');
  expect(reviveLayout(null)).toEqual(defaultLayout());
});

test('pinned side docks float when the timeline would be squeezed, the right one first', () => {
  const l = place(defaultLayout(), 'assistant', 'left');
  expect(squeezed(l, 1600)).toEqual([]);
  expect(squeezed(l, 1100)).toEqual(['right']);
  expect(squeezed(l, 700)).toEqual(['right', 'left']);
  expect(squeezed(press(l, 'script'), 900)).toEqual([]);
});

test('the palette lists what the state allows, scoped by who it is about', () => {
  const at = worlds(MECHANISMS);
  let tree = emptyTree();
  for (const [name, character] of [
    ['Ana', 'venomer'],
    ['Bo', 'watcher'],
  ] as const)
    tree = play(tree, { type: 'addPlayer', name, character });
  const world = at(tree, tree.cursor),
    [ana, bo] = world.players,
    all = stepCommands(world, MECHANISMS, ['venomer', 'watcher', 'martyr']);
  const poison = all.filter((c) => c.mutation.type === 'act');
  expect(poison.map((c) => c.mutation)).toEqual(
    [ana, bo].map((p) => expect.objectContaining({ action: 'poison', choice: { player: p!.id } })),
  );
  expect(
    all
      .filter((c) => c.about.includes(bo!.id))
      .map((c) => c.mutation.type)
      .sort(),
  ).toEqual([
    'act',
    'droison',
    'droison',
    'kill',
    'kill',
    'leave',
    'setAlignment',
    'setCharacter',
    'setCharacter',
    'swapSeats',
  ]);
  expect(all.filter((c) => matches(c, 'bo kill')).map((c) => c.mutation)).toEqual([{ type: 'kill', player: bo!.id }]);
  // The dead are offered a revival, and their abilities nothing.
  const after = at(play(tree, { type: 'kill', player: ana!.id }), 'n3'),
    later = stepCommands(after, MECHANISMS, []);
  expect(later.some((c) => c.mutation.type === 'act')).toBe(false);
  expect(later.some((c) => c.mutation.type === 'revive')).toBe(true);
  expect(typedCommands(world, MECHANISMS, ['venomer', 'watcher'], 'note Bo learns 1.').map((c) => c.mutation)).toEqual([
    { type: 'note', text: 'Bo learns 1.' },
  ]);
  expect(typedCommands(world, MECHANISMS, ['venomer', 'watcher'], 'add Cy as watch').map((c) => c.mutation)).toEqual([
    { type: 'addPlayer', name: 'Cy', character: 'watcher' },
  ]);
  expect(typedCommands(world, MECHANISMS, ['venomer', 'watcher'], 'add Cy')).toHaveLength(2);
});
