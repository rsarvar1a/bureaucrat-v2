import { ButtonStyle, MessageFlags } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { confirmButton, type ConfirmState } from '../../../../../engine/discord/components/confirm';
import {
  accent,
  text,
  separator,
  linear,
  buttonRow,
  button,
  select,
  selectRow,
  userSelect,
  userSelectRow,
  v2,
} from '../../../../../engine/discord/elements';
import { toast } from '../../../../../engine/discord/reply';
import { getBot, listBots } from '../../../../../drizzle/bots';
import { getGame } from '../../../../../drizzle/games';
import { listFollows } from '../../../../../drizzle/follows';
import { listParticipants } from '../../../../../drizzle/participants';
import { listSeating } from '../../../../../drizzle/seating';
import { listSignups } from '../../../../../drizzle/signups';
import { inGuild } from '../../../guards';
import { storytells } from '../../../guards/game';
import { promoteBackpacker } from '../../../games/backpack';
import { addMember, removeMember } from '../../../games/members';
import { displayNames } from '../../queue/members';
import { namer } from '../../naming';
import { GameEvents } from '../events';
import { firstPage, isRole, ROLES, type Role } from './roles';
import { S } from '../../../../../strings';

type MembersState = { role: Role; selected: string | null } & ConfirmState<'remove'>;

const roleOf = (view: { state: MembersState | null }): Role => view.state?.role ?? 'Player';

const remove = confirmButton<MembersState>()({
  action: 'remove',
  label: 'Remove',
  onConfirm: async (ctx, interaction) => {
    const game = await getGame(ctx.view.entityId!);
    const selected = ctx.view.state?.selected;
    const result = game && selected ? await removeMember(interaction.client, game, selected) : null;

    await ctx.updateState({ 'confirming:remove': false, selected: null });
    await ctx.notifyAll(GameEvents.Changed);

    if (result && !result.ok && result.reason === 'last-storyteller') {
      await toast.followUp(interaction, S.errors.lastStoryteller, { accent: accent.warning });
    }
  },
});

export default createView<MembersState>()({
  id: 'gmembers',
  idParams: [],
  events: {},
  defaultState: { role: 'Player', selected: null },
  subscribesTo: { render: [GameEvents.Changed], detach: [GameEvents.Ended] },
  guards: { '*': [inGuild, storytells] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const game = await getGame(view.entityId!);
    if (!game) return v2(linear(text('Game not found.')).setAccentColor(accent.danger));

    const role = roleOf(view);
    const [members, seating, pending, follows, bots] = await Promise.all([
      listParticipants(game.id),
      listSeating(game.id),
      listSignups(game.id),
      listFollows(game.id),
      listBots(game.guild),
    ]);
    // A hydra's other heads sit where its lead does.
    const seatOf = new Map(
      seating.flatMap((row) => [row.seat.player, ...row.heads.map((head) => head.id)].map((id) => [id, row.seat.seat])),
    );
    // A bot does not ask to play: it is added here, and may leave again until it is seated.
    const addable = bots.filter((bot) => !members.some((m) => m.member === bot.member)).slice(0, 25);
    const headIds = new Set(seating.flatMap((row) => row.heads.map((head) => head.id)));
    const hostOf = (m: (typeof members)[number]) => {
      const target = follows.find((f) => f.follower === m.id)?.target;
      return members.find((x) => x.id === target)?.member ?? null;
    };
    const [names, name] = await Promise.all([
      displayNames(
        client,
        game.guild,
        members.map((m) => m.member),
      ),
      namer(
        client,
        game.guild,
        view.channel,
        [...members, ...pending].map((m) => m.member),
      ),
    ]);
    const customId = (action: string) => view.customId(action as Parameters<typeof view.customId>[0]);

    const ofRole = members.filter((m) => m.role === role);
    const { rows, note } = firstPage(ofRole);
    const selected = ofRole.find((m) => m.id === view.state?.selected) ?? null;

    const backpacking = (m: (typeof members)[number], called: (member: bigint) => string) => {
      const host = hostOf(m);
      return S.proxies.backpackerOf(host === null ? null : called(host));
    };
    const describe = (m: (typeof members)[number]) =>
      m.role === 'Backpacker'
        ? backpacking(m, (host) => names[String(host)] ?? String(host))
        : m.role === 'Player' && seatOf.has(m.id)
          ? `seat ${seatOf.get(m.id)}${headIds.has(m.id) ? ' · head' : ''}`
          : m.role === 'Player'
            ? 'unseated'
            : m.role;
    const suffix = (m: (typeof members)[number]) =>
      m.role === 'Backpacker'
        ? ` (${backpacking(m, name)})`
        : m.role === 'Player' && seatOf.has(m.id)
          ? ` (${seatOf.get(m.id)})`
          : '';

    const listing = ROLES.map((r) => {
      const group = members.filter((m) => m.role === r);
      const line = group.length === 0 ? '*none*' : group.map((m) => `${name(m.member)}${suffix(m)}`).join(', ');
      const waiting = pending.filter((p) => p.role === r).map((p) => name(p.member));
      return [`**${r}s:** ${line}`, ...(waiting.length > 0 ? [S.games.pendingLine(waiting)] : [])].join('\n');
    }).join('\n');

    return v2(
      linear(
        text('### Members'),
        text(listing),
        separator(),
        buttonRow(
          ...ROLES.map((r) => button(customId(`role-${r}`), `${r}s`, ButtonStyle.Secondary).setDisabled(r === role)),
          button(view.customId('peek'), 'Peek members', ButtonStyle.Primary),
        ),
        role === 'Backpacker'
          ? text(S.proxies.backpackAddNote)
          : userSelectRow(userSelect(view.customId('add'), `Add a ${role}`)),
        ...(role === 'Player' && addable.length > 0
          ? [
              selectRow(
                select(view.customId('add-bot'), S.bots.addPick).addOptions(
                  addable.map((bot) => ({ label: bot.name, description: S.bots.addDescription, value: bot.id })),
                ),
              ),
            ]
          : []),
        ...(rows.length > 0
          ? [
              selectRow(
                select(view.customId('select'), `Pick a ${role}${note ? ` (${note})` : ''}`).addOptions(
                  rows.map((m) => ({
                    label: names[String(m.member)] ?? String(m.member),
                    description: describe(m),
                    value: m.id,
                    default: m.id === selected?.id,
                  })),
                ),
              ),
              remove.isConfirming(view) && selected
                ? remove.confirmRow(view)
                : remove
                    .row(view)
                    .setComponents(
                      remove.button(view).setDisabled(!selected),
                      ...(role === 'Backpacker'
                        ? [
                            button(view.customId('promote'), 'Promote to Kibitzer', ButtonStyle.Primary).setDisabled(
                              !selected,
                            ),
                          ]
                        : []),
                    ),
            ]
          : []),
      ),
    );
  },

  interactions: {
    ...remove.interactions,

    add: async (interaction, ctx) => {
      if (!interaction.isUserSelectMenu()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      const member = interaction.values[0];
      if (!game || !member || roleOf(ctx.view) === 'Backpacker') return { action: 'render' };

      const result = await addMember(interaction.client, game, BigInt(member), roleOf(ctx.view));
      if (!result.ok) {
        const name = await namer(interaction.client, game.guild, interaction.channelId, [BigInt(member)]);
        await toast.followUp(interaction, `${name(BigInt(member))} is already in the game as a ${result.role}.`, {
          accent: accent.warning,
        });
        return { action: 'render' };
      }

      await ctx.notify(GameEvents.Changed);
      if (result.threads.failed.length > 0) {
        await toast.followUp(
          interaction,
          `Added, but could not open ${result.threads.failed.length} thread(s) to them.`,
          {
            accent: accent.warning,
          },
        );
      }

      return { action: 'render' };
    },

    'add-bot': async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      const bot = interaction.values[0] ? await getBot(interaction.values[0]) : undefined;
      if (!game || !bot || bot.guild !== game.guild || bot.retiredAt !== null) {
        await toast.followUp(interaction, S.errors.botGone, { accent: accent.warning });
        return { action: 'render' };
      }

      const result = await addMember(interaction.client, game, bot.member, 'Player');
      if (!result.ok) {
        await toast.followUp(interaction, S.errors.memberAlreadyInGame(S.bots.named(bot.name), result.role), {
          accent: accent.warning,
        });
        return { action: 'render' };
      }

      await ctx.notify(GameEvents.Changed);
      return { action: 'render' };
    },

    promote: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const game = await getGame(ctx.view.entityId!);
      const selected = ctx.view.state?.selected;
      const result = game && selected ? await promoteBackpacker(interaction.client, game, selected) : null;

      await ctx.updateState({ selected: null, 'confirming:remove': false });
      await ctx.notifyAll(GameEvents.Changed);

      if (game && result?.ok) {
        const name = await namer(interaction.client, game.guild, interaction.channelId, [result.participant.member]);
        await toast.followUp(interaction, S.proxies.backpackPromoted(name(result.participant.member)), {
          accent: accent.success,
        });
      }
    },

    select: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ selected: interaction.values[0] ?? null, 'confirming:remove': false });
      return { action: 'render' };
    },

    // The members as pings, where a ping can reach nobody: an ephemeral pane.
    peek: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
      await ctx.spawnView('gpeek', { interaction }, { visibility: 'ephemeral', ids: { gconfig: ctx.view.entityId! } });
    },

    // `role-<Role>` switches the list and what the user select adds.
    '*': async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const role = ctx.action.replace(/^role-/, '');
      if (ctx.action.startsWith('role-') && isRole(role)) {
        await ctx.updateState({ role, selected: null, 'confirming:remove': false });
      }

      return { action: 'render' };
    },
  },
});
