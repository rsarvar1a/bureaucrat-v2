import type { Client } from 'discord.js';
import { renderInPlace } from '../../../engine/discord/views/events/render';
import { notifyContexts } from '../../../engine/discord/views/notify';
import { listViews } from '../../../engine/discord/views/query';
import type { ViewRow } from '../../../engine/discord/views/types';

/**
 * Raises concrete labels from outside any view. The registry is imported
 * lazily, as `end.ts` does, because it imports every view and the views
 * import this tree.
 */
export const publish = async (client: Client, labels: string[]): Promise<void> => {
  if (labels.length === 0) return;
  const { viewDefinitions } = await import('../registry/views');
  await notifyContexts(client, viewDefinitions, labels);
};

/**
 * Re-renders the views of one route on one entity and nothing else, for a
 * change only they show (a job's progress), where a `Changed` would redraw
 * every window of the game. A failed edit is thrown, and the view kept.
 */
export const repaint = async (client: Client, route: string, entityId: string): Promise<void> => {
  const { viewDefinitions } = await import('../registry/views');
  const def = viewDefinitions.get(route);
  if (!def) return;
  for (const view of await listViews({ route, entityId })) {
    await renderInPlace(view as unknown as ViewRow, def, client);
  }
};
