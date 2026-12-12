import { dismissButton } from '../../../../engine/discord/components/dismiss';
import { pickedRoles, roleList, rolePickerRow } from '../../../../engine/discord/components/role-picker';
import { createView } from '../../../../engine/discord/views/create-view';
import { linear, separator, text, v2 } from '../../../../engine/discord/elements';
import { getOrCreateGuildSettings, updateGuildSettings } from '../../../../drizzle/guild-settings';
import { Permissions } from '../../../acl/permissions';
import { can, inGuild } from '../../guards';
import { S } from '../../../../strings';

type ConfigState = Record<string, never>;

const dismiss = dismissButton<ConfigState>()({ action: 'dismiss' });

/**
 * Who may take part in topics in this server, in an ephemeral pane: a list
 * of roles, empty for everyone. Gated on `server.manage` at the gate and on
 * the pick. The server is the view's entity.
 */
export default createView<ConfigState>()({
  id: 'topicsconfig',
  idParams: [],
  events: {},
  defaultState: {},
  subscribesTo: {},
  guards: { '*': [inGuild], roles: [can(Permissions.Server.Manage)] },

  render: async (view) => {
    const { annotatorRoles } = await getOrCreateGuildSettings(BigInt(view.entityId!));
    return {
      ...v2(
        linear(
          text(S.topics.manageTitle),
          text(S.topics.manageBody(roleList(annotatorRoles, S.topics.manageEveryone))),
          rolePickerRow(view.customId('roles'), S.topics.managePick, annotatorRoles),
          separator(),
          dismiss.row(view),
        ),
      ),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...dismiss.interactions,

    roles: async (interaction, ctx) => {
      if (!interaction.isRoleSelectMenu()) return;
      await interaction.deferUpdate();
      if (!interaction.guildId || ctx.view.entityId !== interaction.guildId) return { action: 'render' };
      await updateGuildSettings(BigInt(interaction.guildId), { annotatorRoles: pickedRoles(interaction.values) });
      return { action: 'render' };
    },
  },
});
