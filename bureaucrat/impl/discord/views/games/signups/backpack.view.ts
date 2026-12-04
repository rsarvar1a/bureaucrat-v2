import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { accent, text, separator, linear, buttonRow, button, v2 } from '../../../../../engine/discord/elements';
import type { ViewGuard } from '../../../../../engine/discord/views/types';
import { getGame } from '../../../../../drizzle/games';
import { deleteSignup, getSignup, markHostAgreed } from '../../../../../drizzle/signups';
import { inGuild } from '../../../guards';
import { displayNames } from '../../queue/members';
import { GameEvents } from '../events';
import { S } from '../../../../../strings';

/** The request this card asks about, and how it was answered once it has been: the card outlives the signup row. */
type BackpackCardState = { signup: string; answer: 'agreed' | 'refused' | null; backpacker: string; host: string };

const asked: ViewGuard = async (interaction, ctx) => {
  const signup = await getSignup((ctx.view.state as BackpackCardState | null)?.signup ?? '');
  return signup && signup.follows === BigInt(interaction.user.id) ? true : S.proxies.backpackNotAsked;
};

/**
 * What a Player is shown when somebody asks to backpack them: Agree or
 * Refuse, theirs alone to press. Posted by `requestBackpack`; a yes only
 * marks the request, which a Storyteller still has to accept.
 */
export default createView<BackpackCardState>()({
  id: 'gbackpack',
  idParams: [],
  events: {},
  defaultState: { signup: '', answer: null, backpacker: '', host: '' },
  subscribesTo: { render: [GameEvents.Changed], detach: [GameEvents.Ended] },
  guards: { '*': [inGuild], agree: [asked], refuse: [asked] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view, _db, client) => {
    const state = view.state;
    const none = { parse: [] as const };

    if (state?.answer) {
      const line = state.answer === 'agreed' ? S.proxies.backpackAgreed : S.proxies.backpackRefused;
      return {
        ...v2(linear(text(line(state.backpacker, state.host))).setAccentColor(accent.neutral)),
        allowedMentions: none,
      };
    }

    const signup = state?.signup ? await getSignup(state.signup) : undefined;
    const host = signup?.follows ?? null;
    const game = signup ? await getGame(signup.game) : undefined;
    if (!signup || host === null || !game) {
      return { ...v2(linear(text(S.proxies.backpackClosed)).setAccentColor(accent.neutral)), allowedMentions: none };
    }

    // The Player is pinged, being in this thread or channel already; the asker is only named.
    const names = await displayNames(client, game.guild, [signup.member]);
    const backpacker = `**${names[String(signup.member)] ?? signup.member}**`;

    return {
      ...v2(
        linear(
          text(S.proxies.backpackCard(backpacker, `<@${host}>`, signup.message)),
          text(S.proxies.backpackCardNote),
          separator(),
          buttonRow(
            button(view.customId('agree'), 'Agree', ButtonStyle.Success).setDisabled(signup.hostAgreedAt !== null),
            button(view.customId('refuse'), 'Refuse', ButtonStyle.Danger),
          ),
        ),
      ),
      allowedMentions: { users: [String(host)] },
    };
  },

  interactions: {
    agree: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState(await answered(interaction.client, ctx.view.state, 'agreed'));
      await ctx.notify(GameEvents.Changed);
      return { action: 'render' };
    },

    refuse: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState(await answered(interaction.client, ctx.view.state, 'refused'));
      await ctx.notify(GameEvents.Changed);
      return { action: 'render' };
    },
  },
});

/** Writes the answer to the request and returns what the card keeps of it, names included, for when the row is gone. */
const answered = async (
  client: Parameters<typeof displayNames>[0],
  state: BackpackCardState | null,
  answer: 'agreed' | 'refused',
): Promise<Partial<BackpackCardState>> => {
  const signup = state?.signup ? await getSignup(state.signup) : undefined;
  const host = signup?.follows ?? null;
  const game = signup ? await getGame(signup.game) : undefined;
  if (!signup || host === null || !game) return {};

  if (answer === 'agreed') await markHostAgreed(signup.id);
  else await deleteSignup(signup.id);

  const names = await displayNames(client, game.guild, [signup.member, host]);
  const called = (member: bigint) => `**${names[String(member)] ?? member}**`;
  return { answer, backpacker: called(signup.member), host: called(host) };
};
