import { test, expect } from 'bun:test';
import { buildCustomId } from '../../../engine/discord/views/custom-id';
import { MAX_TABS } from '../../../engine/discord/components/tabs';
import { ACTIONS, TABS } from '../../../impl/discord/views/queue/admin/tabs';
import { BACK } from '../../../impl/discord/views/queue/admin/back';
import { ACTIONS as SETTINGS_ACTIONS } from '../../../impl/discord/views/queue/settings/tabs';

test('the strip fits on one row', () => {
  expect(TABS.length).toBeLessThanOrEqual(MAX_TABS);
});

test('tab keys and labels are distinct', () => {
  expect(new Set(TABS.map((t) => t.key)).size).toBe(TABS.length);
  expect(new Set(TABS.map((t) => t.label)).size).toBe(TABS.length);
});

test('every custom id stays under the 100-character cap', () => {
  const viewId = '0'.repeat(36);

  for (const action of [...ACTIONS, ...TABS.map((t) => `tab-${t.key}`), 'dismiss']) {
    expect(() => buildCustomId('view::qadmin', action, viewId), action).not.toThrow();
  }
});

test('the way back is an action of its own in the panes that are hosted', () => {
  // `qorder` already says `back` for the end of the queue.
  expect(BACK).not.toBe('back');
  expect(SETTINGS_ACTIONS as readonly string[]).toContain(BACK);
});
