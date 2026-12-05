import { eq } from 'drizzle-orm';
import type { Client, TextBasedChannel } from 'discord.js';
import { db } from '../../../utilities/db';
import { View, Subscription } from '../../../schema/abc/views.sql';
import { resolveAncestry } from './ancestry';
import { injectCustomId } from './custom-id';
import { deleteViewMessage } from './lifecycle';
import { resolveEventTemplate } from './notify';
import { listDescendants, type StoredView } from './query';
import { writable } from './threads';
import type { LifecycleAction, ViewDefinition, ViewRow } from './types';

/**
 * Moving a view that already exists: to another message, another parent, or
 * another route altogether. A spawn resolves a view's subscriptions once,
 * against the ancestry it had then, so every move here ends by resolving them
 * again.
 */

type Binding = Partial<Pick<StoredView, 'channel' | 'message' | 'parent' | 'state'>>;

/** Points a view's row somewhere else. The messages are the caller's to have arranged. */
export const rebindView = async (viewId: string, patch: Binding): Promise<StoredView | undefined> => {
  const [row] = await db.update(View).set(patch).where(eq(View.id, viewId)).returning();
  return row;
};

/** A view's subscriptions as a spawn would write them today, replacing whatever it holds. */
export const resubscribe = async (view: Pick<StoredView, 'id'>, def: ViewDefinition): Promise<void> => {
  const { ids } = await resolveAncestry(view.id);

  const rows: { view: string; contextLabel: string; action: LifecycleAction }[] = [];
  for (const [action, templates] of Object.entries(def.subscribesTo) as [LifecycleAction, string[]][]) {
    for (const template of templates) {
      rows.push({ view: view.id, contextLabel: resolveEventTemplate(template, ids), action });
    }
  }

  await db.transaction(async (tx) => {
    await tx.delete(Subscription).where(eq(Subscription.view, view.id));
    if (rows.length > 0) await tx.insert(Subscription).values(rows).onConflictDoNothing();
  });
};

/** The same for a view and everything beneath it, after its place in the tree changed. */
export const resubscribeTree = async (
  root: Pick<StoredView, 'id' | 'route'>,
  definitions: Map<string, ViewDefinition>,
): Promise<void> => {
  for (const view of [root, ...(await listDescendants(root.id))]) {
    const def = definitions.get(view.route);
    if (def) await resubscribe(view, def);
  }
};

/**
 * Posts a public view again in `channel` and takes its old message down; the
 * row follows the new one. Sent before anything is deleted, so a failure
 * leaves the card where it was.
 */
export const moveViewMessage = async (
  client: Client,
  def: ViewDefinition,
  view: StoredView,
  channel: TextBasedChannel,
): Promise<StoredView> => {
  if (view.visibility !== 'public') throw new Error(`Only a public view ("${view.route}") has a message to move.`);
  if (!('send' in channel)) throw new Error(`Channel ${channel.id} cannot be sent to.`);

  await writable(channel);

  const payload = await def.render(injectCustomId({ ...view, channel: BigInt(channel.id) }) as ViewRow, db, client);
  const sent = await channel.send(payload as never);

  const moved = await rebindView(view.id, { channel: BigInt(sent.channelId), message: BigInt(sent.id) });
  await deleteViewMessage(injectCustomId(view) as ViewRow, client);

  return moved ?? view;
};
