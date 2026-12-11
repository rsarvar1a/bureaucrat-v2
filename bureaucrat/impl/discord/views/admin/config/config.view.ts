import { createView } from '../../../../../engine/discord/views/create-view';
import { confirmButton, type ConfirmState } from '../../../../../engine/discord/components/confirm';
import { dismissButton } from '../../../../../engine/discord/components/dismiss';
import { field, modal } from '../../../../../engine/discord/components/modal';
import { pickedRoles } from '../../../../../engine/discord/components/role-picker';
import { bump, type Nudge } from '../../../../../engine/discord/components/stepper';
import { tabs } from '../../../../../engine/discord/components/tabs';
import { accent, linear, separator, v2 } from '../../../../../engine/discord/elements';
import { toast } from '../../../../../engine/discord/reply';
import type { InteractionHandler, ViewGuard } from '../../../../../engine/discord/views/types';
import { getBot, insertBot, listBots, retireBot, setBotToken } from '../../../../../drizzle/bots';
import { getAccessConfig, getOrCreateGuildSettings, updateGuildSettings } from '../../../../../drizzle/guild-settings';
import { invalidateGuildAccess } from '../../../../acl/cache';
import { NAME_LENGTH, nameRefusal } from '../../../../bots/rules';
import { mintToken } from '../../../../bots/tokens';
import { resyncGuildOverwrites } from '../../../games/member-overwrite';
import { logger } from '../../../../../utilities/logger';
import { Permissions } from '../../../../acl/permissions';
import { can, inGuild, type Locator } from '../../../guards';
import { renderAccess } from './access';
import { renderBots } from './bots';
import { isArchetype, type Archetype } from './archetypes';
import { COOLDOWN_ACTIONS, COOLDOWN_STEPPER, renderRecruitment, type CooldownAction } from './recruitment';
import { renderStats } from './stats';
import { BOT_ACTIONS, TABS, type ConfigTab } from './tabs';
import { S } from '../../../../../strings';

type ConfigState = { tab: ConfigTab; archetype: Archetype | null; bot?: string | null } & ConfirmState<
  'bot-token' | 'bot-retire'
>;

const dismiss = dismissButton<ConfigState>()({ action: 'dismiss' });

const strip = tabs<ConfigState>()({ field: 'tab', tabs: TABS, fallback: 'access' });

/** The pane is the guild's own: its entity is the guild id, checked against where it is pressed. */
const guildFromEntity: Locator = (ctx) =>
  ctx.view.entityId ? { domain: 'guild', id: ctx.view.entityId, guild: BigInt(ctx.view.entityId) } : null;

const manages: ViewGuard[] = [can(Permissions.Server.Manage, guildFromEntity)];

const COLUMN = {
  manager: 'managerRoles',
  moderator: 'moderatorRoles',
  storyteller: 'storytellerRoles',
  player: 'playerRoles',
} as const satisfies Record<Archetype, string>;

/** Long enough to copy a token out of; the message is ephemeral either way. */
const TOKEN_SHOWN_MS = 5 * 60_000;

/** The picked bot, if it is this server's and still registered. */
const pickedBot = async (view: { entityId: string | null; state: ConfigState | null }) => {
  const bot = view.state?.bot ? await getBot(view.state.bot) : undefined;
  return bot && bot.retiredAt === null && String(bot.guild) === view.entityId ? bot : null;
};

const register = modal<ConfigState>()({
  action: 'bot-register',
  title: S.bots.registerTitle,
  fields: { name: field.short(S.bots.registerName, { maxLength: NAME_LENGTH }) },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();

    const name = values.name.trim();
    const refused = nameRefusal(name);
    if (refused) {
      await toast.followUp(interaction, S.errors.botNameRefused(refused), { accent: accent.warning });
      return { action: 'render' };
    }

    const { token, hash } = mintToken();
    const bot = await insertBot({
      guild: BigInt(ctx.view.entityId!),
      name,
      tokenHash: hash,
      createdBy: BigInt(interaction.user.id),
    });
    if (!bot) {
      await toast.followUp(interaction, S.errors.botNameTaken(name), { accent: accent.warning });
      return { action: 'render' };
    }

    await ctx.updateState({ bot: bot.id, 'confirming:bot-token': false, 'confirming:bot-retire': false });
    await toast.followUp(interaction, S.bots.token(bot.name, token), {
      accent: accent.success,
      timeoutMs: TOKEN_SHOWN_MS,
    });
    return { action: 'render' };
  },
});

const reissue = confirmButton<ConfigState>()({
  action: 'bot-token',
  label: S.bots.tokenButton,
  onConfirm: async (ctx, interaction) => {
    const bot = await pickedBot(ctx.view);
    await ctx.updateState({ 'confirming:bot-token': false });
    if (!bot) return void (await toast.followUp(interaction, S.errors.botGone, { accent: accent.warning }));

    const { token, hash } = mintToken();
    await setBotToken(bot.id, hash);
    await toast.followUp(interaction, S.bots.token(bot.name, token), {
      accent: accent.success,
      timeoutMs: TOKEN_SHOWN_MS,
    });
  },
});

const retire = confirmButton<ConfigState>()({
  action: 'bot-retire',
  label: S.bots.retireButton,
  onConfirm: async (ctx, interaction) => {
    const bot = await pickedBot(ctx.view);
    await ctx.updateState({ bot: null, 'confirming:bot-retire': false });
    if (!bot) return void (await toast.followUp(interaction, S.errors.botGone, { accent: accent.warning }));

    await retireBot(bot.id);
    await toast.followUp(interaction, S.bots.retired(bot.name), { accent: accent.success });
  },
});

const botActions = (view: Parameters<typeof reissue.row>[0]) =>
  reissue.isConfirming(view)
    ? reissue.confirmRow(view)
    : retire.isConfirming(view)
      ? retire.confirmRow(view)
      : reissue.row(view).setComponents(reissue.button(view), retire.button(view));

const cooldown: InteractionHandler<ConfigState> = async (interaction, ctx) => {
  if (!interaction.isMessageComponent()) return;
  await interaction.deferUpdate();

  const nudge = ctx.action.split(':')[2] as Nudge;
  const guild = BigInt(ctx.view.entityId!);
  const settings = await getOrCreateGuildSettings(guild);
  const value = bump(COOLDOWN_STEPPER, settings.recruitCooldown, nudge);
  if (value !== null) await updateGuildSettings(guild, { recruitCooldown: value });
  return { action: 'render' };
};

/**
 * `/admin config`: who the Managers, Moderators, Storytellers and Players are,
 * by Discord role (`acl/archetypes.ts`), the bots that may play here, the
 * server's recruitment, and whether its players may be ranked. Tabs and
 * picking an archetype or a bot are navigation and ungated; every write needs
 * a Manager.
 */
export default createView<ConfigState>()({
  id: 'adminconfig',
  idParams: [],
  events: {},
  defaultState: { tab: 'access', archetype: null },
  subscribesTo: {},
  guards: {
    '*': [inGuild],
    roles: manages,
    'recruit-roles': manages,
    'stats-ranking': manages,
    ...(Object.fromEntries(BOT_ACTIONS.map((action) => [action, manages])) as Record<
      (typeof BOT_ACTIONS)[number],
      ViewGuard[]
    >),
    ...(Object.fromEntries(COOLDOWN_ACTIONS.map((action) => [action, manages])) as Record<CooldownAction, ViewGuard[]>),
  },

  render: async (view, _db, client) => {
    const guild = BigInt(view.entityId!);
    const tab = strip.active(view);
    const body =
      tab === 'recruitment'
        ? await renderRecruitment(view, await getOrCreateGuildSettings(guild), client)
        : tab === 'stats'
          ? renderStats(view, await getOrCreateGuildSettings(guild))
          : tab === 'bots'
            ? renderBots(view, await listBots(guild), await pickedBot(view), botActions(view))
            : renderAccess(view, await getAccessConfig(guild), view.state?.archetype ?? null);

    return {
      ...v2(linear(strip.row(view), separator(), ...body, separator(), dismiss.row(view))),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...dismiss.interactions,
    ...strip.interactions,
    ...register.interactions,
    ...reissue.interactions,
    ...retire.interactions,

    'bot-register': async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await register.show(interaction, ctx);
    },

    bot: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({
        bot: interaction.values[0] ?? null,
        'confirming:bot-token': false,
        'confirming:bot-retire': false,
      });
      return { action: 'render' };
    },

    ...(Object.fromEntries(COOLDOWN_ACTIONS.map((action) => [action, cooldown])) as Record<
      CooldownAction,
      InteractionHandler<ConfigState>
    >),

    archetype: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      const picked = interaction.values[0];
      await ctx.updateState({ archetype: isArchetype(picked) ? picked : null });
      return { action: 'render' };
    },

    roles: async (interaction, ctx) => {
      if (!interaction.isRoleSelectMenu()) return;
      await interaction.deferUpdate();

      const archetype = ctx.view.state?.archetype;
      if (!archetype) return { action: 'render' };

      const guild = BigInt(ctx.view.entityId!);
      await updateGuildSettings(guild, { [COLUMN[archetype]]: pickedRoles(interaction.values) });
      invalidateGuildAccess(guild);
      // Who is a Moderator decides which players' channel overwrites take Manage Threads away.
      if (archetype === 'moderator' || archetype === 'manager') {
        void resyncGuildOverwrites(interaction.client, guild).catch((error: unknown) =>
          logger.warn({ message: `Could not resync the player overwrites of guild ${guild}.`, error }),
        );
      }
      return { action: 'render' };
    },

    'stats-ranking': async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      const guild = BigInt(ctx.view.entityId!);
      const { statsRanking } = await getOrCreateGuildSettings(guild);
      await updateGuildSettings(guild, { statsRanking: !statsRanking });
      return { action: 'render' };
    },

    'recruit-roles': async (interaction, ctx) => {
      if (!interaction.isRoleSelectMenu()) return;
      await interaction.deferUpdate();
      await updateGuildSettings(BigInt(ctx.view.entityId!), { recruitRoles: pickedRoles(interaction.values) });
      return { action: 'render' };
    },
  },
});
