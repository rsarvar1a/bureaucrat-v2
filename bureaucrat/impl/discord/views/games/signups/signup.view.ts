import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { destroyView, deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { dismissButton } from '../../../../../engine/discord/components/dismiss';
import { modal, field } from '../../../../../engine/discord/components/modal';
import {
  accent,
  text,
  separator,
  linear,
  buttonRow,
  selectRow,
  select,
  button,
  v2,
} from '../../../../../engine/discord/elements';
import { toast, tryDeleteReply } from '../../../../../engine/discord/reply';
import { getGame } from '../../../../../drizzle/games';
import { listParticipants } from '../../../../../drizzle/participants';
import { getSignup, listSignups } from '../../../../../drizzle/signups';
import { inGuild } from '../../../guards';
import { getQueue } from '../../../../../drizzle/queues';
import { actorOf, mayJoinAs } from '../../../access';
import type { ViewInteraction } from '../../../../../engine/discord/views/types';
import { getOrCreateGameSettings } from '../../../../../drizzle/game-settings';
import { requestBackpack } from '../../../games/backpack';
import { declineSignup, signUp } from '../../../games/signups';
import { signupModeOf } from '../../../games/signup-modes';
import { modeLabel } from '../../queue/signup-mode';
import { GameEvents } from '../events';
import { displayNames } from '../../queue/members';
import { firstPage, isRole, type Role } from './roles';
import { S } from '../../../../../strings';

/** `host` is whom a Backpacker picked: a member id, of a Player or of somebody who has asked to play. */
type SignupState = { signupId: string | null; role?: Role; host?: string };

const dismiss = dismissButton<SignupState>()({ action: 'dismiss' });

const refusal = (
  reason: 'ended' | 'already-member' | 'already-pending' | 'closed' | 'no-host' | 'self',
  role?: Role,
) =>
  reason === 'ended'
    ? S.errors.gameAlreadyEnded
    : reason === 'already-member'
      ? S.errors.alreadyInGame(role ?? 'member')
      : reason === 'closed'
        ? S.errors.gameSignupsClosed(role ?? 'these')
        : reason === 'no-host'
          ? S.proxies.backpackNoHost
          : reason === 'self'
            ? S.proxies.backpackSelf
            : S.errors.alreadySignedUp;

const CHOICES: { role: Role; description: string }[] = [
  { role: 'Player', description: 'Play in the game' },
  { role: 'Storyteller', description: 'Co-Storytell the game' },
  { role: 'Kibitzer', description: 'Spectate the game' },
  { role: 'Backpacker', description: S.proxies.backpackChoice },
];

/** Why the presser may not ask to join this game as `role` (the server's roles, and its queue's), or null. */
const roleRefusal = async (interaction: ViewInteraction, gameId: string, role: Role): Promise<string | null> => {
  const actor = actorOf(interaction);
  if (actor === null) return S.errors.guildOnly;
  const game = await getGame(gameId);
  if (!game || game.guild !== BigInt(interaction.guildId!)) return S.errors.notHere;
  if (signupModeOf(await getOrCreateGameSettings(game.id), role) === 'closed') return S.errors.gameSignupsClosed(role);
  const queue = game.queue ? await getQueue(game.queue) : null;
  const verdict = await mayJoinAs(game.guild, actor, queue, role);
  return verdict.ok ? null : verdict.reason;
};

const note = modal<SignupState>()({
  action: 'message',
  title: 'Sign Up',
  fields: { message: field.paragraph('Message (optional)', { required: false, maxLength: 500 }) },
  async onSubmit(values, interaction, ctx) {
    await interaction.deferUpdate();

    const game = await getGame(ctx.view.entityId!);
    const role = ctx.view.state?.role;
    if (!game || !role) return;

    // Checked again here: the roles or the mode may have changed while the modal was open.
    const refused = await roleRefusal(interaction, game.id, role);
    if (refused) {
      await toast.followUp(interaction, refused, { accent: accent.warning });
      return;
    }

    const member = BigInt(interaction.user.id);
    const message = values['message'] || null;
    const host = role === 'Backpacker' && ctx.view.state?.host ? BigInt(ctx.view.state.host) : null;
    const result =
      role === 'Backpacker'
        ? await requestBackpack(interaction.client, game, member, host, message)
        : await signUp(interaction.client, game, member, role, message);

    if (!result.ok) {
      await toast.followUp(interaction, refusal(result.reason, 'role' in result ? result.role : role), {
        accent: accent.warning,
      });
    } else {
      await ctx.notify(GameEvents.Changed);
      const asked: boolean | null = 'asked' in result ? result.asked === true : null;
      const hostName =
        host !== null ? (await displayNames(interaction.client, game.guild, [host]))[String(host)] : null;
      await toast.followUp(
        interaction,
        result.joined
          ? S.games.joined(game.name, role)
          : asked !== null
            ? S.proxies.backpackAsked(game.name, `**${hostName ?? 'them'}**`, asked)
            : `You have asked to join **${game.name}** as a ${role}.`,
        { accent: asked === false ? accent.warning : accent.success, timeoutMs: 10_000 },
      );
    }

    await destroyView(ctx.view.id);
    await tryDeleteReply(interaction);
  },
});

// What `/signups signup` opens: a role to ask for, then a note; or, for someone
// already waiting, the way to withdraw.
export default createView<SignupState>()({
  id: 'gsignup',
  idParams: [],
  events: {},
  defaultState: { signupId: null },
  subscribesTo: { detach: [GameEvents.Ended] },
  guards: { '*': [inGuild] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const pending = view.state?.signupId ? await getSignup(view.state.signupId) : null;

    if (pending) {
      return v2(
        linear(
          text('### Your application'),
          text(`You have asked to join as a **${pending.role}**${pending.message ? `: “${pending.message}”` : '.'}`),
          text('The Storytellers will decide. You can withdraw it below.'),
          separator(),
          buttonRow(button(view.customId('withdraw'), 'Withdraw', ButtonStyle.Danger)),
          dismiss.row(view),
        ),
      );
    }

    if (view.state?.role === 'Backpacker') {
      const game = await getGame(view.entityId!);
      // Whoever plays, and whoever has asked to: a backpack can be lined up before its Player is in.
      const [seated, hopeful] = await Promise.all([
        listParticipants(view.entityId!, 'Player'),
        listSignups(view.entityId!, 'Player'),
      ]);
      const players = [
        ...seated.map((p) => ({ member: p.member, waiting: false })),
        ...hopeful.map((s) => ({ member: s.member, waiting: true })),
      ].filter((p) => p.member !== view.member);
      const names = game
        ? await displayNames(
            client,
            game.guild,
            players.map((p) => p.member),
          )
        : {};
      const { rows, note: cut } = firstPage(players);
      return v2(
        linear(
          text(S.proxies.backpackPickTitle),
          text(S.proxies.backpackPickNote),
          separator(),
          ...(rows.length > 0
            ? [
                selectRow(
                  select(view.customId('host'), `Pick a player${cut ? ` (${cut})` : ''}`).addOptions(
                    rows.map((p) => ({
                      label: names[String(p.member)] ?? String(p.member),
                      description: p.waiting ? S.proxies.backpackSignedUp : undefined,
                      value: String(p.member),
                    })),
                  ),
                ),
              ]
            : [text(S.proxies.backpackNobody)]),
          buttonRow(button(view.customId('back'), 'Back', ButtonStyle.Secondary), dismiss.button(view)),
        ),
      );
    }

    // A role the Storytellers have closed is not offered; the rest say how they are answered.
    const settings = await getOrCreateGameSettings(view.entityId!);
    const offered = CHOICES.map((choice) => ({ ...choice, mode: signupModeOf(settings, choice.role) })).filter(
      (choice) => choice.mode !== 'closed',
    );

    if (offered.length === 0) {
      return v2(linear(text('### Sign Up'), text(S.errors.gameTakesNoSignups), separator(), dismiss.row(view)));
    }

    return v2(
      linear(
        text('### Sign Up'),
        text('Pick what you would like to be in this game.'),
        separator(),
        selectRow(
          select(view.customId('role'), 'Select a role').addOptions(
            offered.map((choice) => ({
              label: choice.role,
              value: choice.role,
              description: `${choice.description} · ${modeLabel(choice.mode)}`,
            })),
          ),
        ),
        dismiss.row(view),
      ),
    );
  },

  interactions: {
    ...dismiss.interactions,
    ...note.interactions,

    role: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;

      const role = interaction.values[0] ?? '';
      if (!isRole(role)) return;

      const refused = await roleRefusal(interaction, ctx.view.entityId!, role);
      if (refused) {
        await toast.ephemeral(interaction, refused, { accent: accent.warning });
        return;
      }

      // A Backpacker says whom first; the note comes after.
      if (role === 'Backpacker') {
        await interaction.deferUpdate();
        await ctx.updateState({ role, host: undefined });
        return { action: 'render' };
      }

      await ctx.updateState({ role });
      await note.show(interaction, ctx, { title: `Sign up as ${role}` });
    },

    host: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await ctx.updateState({ host: interaction.values[0] });
      await note.show(interaction, ctx, { title: 'Ask to backpack' });
    },

    back: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ role: undefined, host: undefined });
      return { action: 'render' };
    },

    withdraw: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();

      const signupId = ctx.view.state?.signupId;
      if (signupId) {
        await declineSignup(signupId);
        await ctx.notify(GameEvents.Changed);
      }

      await destroyView(ctx.view.id);
      await tryDeleteReply(interaction);
    },
  },
});
