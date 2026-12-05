import { eq } from 'drizzle-orm';
import { injectCustomId } from './custom-id';
import { notifyContexts, resolveEventTemplate } from './notify';
import { mergeState, spawnView as spawnViewFn } from './lifecycle';
import { renderHandler } from './events/render';
import { resubscribe } from './relocate';
import type { ViewContext, ViewDefinition, ViewInteraction, ViewRow } from './types';
import { db } from '../../../utilities/db';
import { View } from '../../../schema/abc/views.sql';

export const createViewContext = (params: {
  viewRow: ViewRow;
  ids: Record<string, string>;
  action: string;
  interaction: ViewInteraction;
  definitions: Map<string, ViewDefinition>;
}): ViewContext<unknown> => {
  const { viewRow, ids, action, interaction, definitions } = params;

  const resolve = (...templates: string[]): string[] => templates.map((t) => resolveEventTemplate(t, ids));

  const ctx: ViewContext<unknown> = {
    view: injectCustomId(viewRow),
    action,
    ids,
    async updateState(patch) {
      const currentState = (viewRow.state ?? {}) as Record<string, unknown>;
      const newState = { ...currentState, ...patch };
      await db.update(View).set({ state: newState }).where(eq(View.id, viewRow.id));
      (viewRow as ViewRow).state = newState;
      ctx.view = injectCustomId({ ...viewRow, state: newState });
    },
    async notify(...templates) {
      await notifyContexts(interaction.client, definitions, resolve(...templates), { excludeViewId: viewRow.id });
    },
    async notifyAll(...templates) {
      await notifyContexts(interaction.client, definitions, resolve(...templates));
    },
    async mutateAndNotify(patch, ...templates) {
      await ctx.updateState(patch);
      await ctx.notify(...templates);
    },
    async spawnView(viewId, target, options) {
      const def = definitions.get(viewId);
      if (!def) throw new Error(`Unknown view "${viewId}"`);
      return spawnViewFn(def, target, { parent: viewRow.id, ...options });
    },
    async become(viewId, options = {}) {
      const def = definitions.get(viewId);
      if (!def) throw new Error(`Unknown view "${viewId}"`);

      const [row] = await db
        .update(View)
        .set({
          route: def.id,
          entityId: options.entityId ?? null,
          ids: options.ids && Object.keys(options.ids).length > 0 ? options.ids : null,
          state: mergeState(def.defaultState, options.state) ?? null,
        })
        .where(eq(View.id, viewRow.id))
        .returning();
      if (!row) return;

      await resubscribe(row, def);
      await renderHandler.execute({ view: row as ViewRow, def, client: interaction.client, interaction });
    },
  };

  return ctx;
};
