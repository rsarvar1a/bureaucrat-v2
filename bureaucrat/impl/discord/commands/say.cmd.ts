import { SlashCommandAttachmentOption, SlashCommandBuilder, SlashCommandStringOption } from 'discord.js';
import { Option, Superbuilder } from '../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../engine/discord/elements';
import { toast } from '../../../engine/discord/reply';
import { getOrCreateGameSettings } from '../../../drizzle/game-settings';
import { spawnByRoute } from '../games/create';
import { hydraOf } from '../games/hydra/relay';
import { replyTarget } from '../games/hydra/relay-rule';
import { destinationsFor, SAY_PANE } from '../games/hydra/speak';
import type { SayState } from '../views/games/hydra/say.view';
import { gameHere } from './signups/here';
import { S } from '../../../strings';

/**
 * `/say`: a head of a conjoined hydra speaks as it. Open at the gate, since
 * who may is a matter of the game's seats. The pane picks where; it starts
 * on wherever the command was run, when the hydra may speak there.
 */
export default new Superbuilder(new SlashCommandBuilder())
  .describe('Send a message through your hydra')
  .withOption(
    new Option('text', SlashCommandStringOption).describe(
      'Your message content; if omitted, you can reply to the collector response from this command',
    ),
  )
  .withOption(new Option('file', SlashCommandAttachmentOption).describe('An attachment'))
  .withOption(
    new Option('reply', SlashCommandStringOption).describe(
      'A message to answer: its link, or its ID if it is where you are speaking',
    ),
  )
  .define(async (interaction, params) => {
    const here = await gameHere(interaction);
    if (!here) return;
    const { game, actor } = here;

    const speaker =
      game.state === 'running' && (await getOrCreateGameSettings(game.id)).hydraVoice === 'conjoined'
        ? await hydraOf(game.id, actor.id)
        : null;
    if (!speaker) {
      await toast.ephemeral(interaction, S.errors.notMaskedHead, { accent: accent.warning });
      return;
    }

    const target = params.reply ? replyTarget(params.reply) : null;
    if (params.reply && !target) {
      await toast.ephemeral(interaction, S.errors.hydraReplyNotMessage, { accent: accent.warning });
      return;
    }

    // A link says where its message is, and so where to speak; otherwise it is wherever the command was run.
    const destinations = await destinationsFor(interaction.client, game, speaker.principal);
    const where = destinations.find((d) => String(d.channel) === (target?.channel ?? interaction.channelId));
    if (target?.channel && !where) {
      await toast.ephemeral(interaction, S.errors.hydraReplyNotFound, { accent: accent.warning });
      return;
    }
    const state: SayState = {
      reply: target?.message ?? null,
      kind: where?.kind ?? 'town',
      channel: where ? String(where.channel) : null,
      text: params.text?.slice(0, 2000) ?? null,
      file: params.file ? { attachment: params.file.url, name: params.file.name } : null,
    };

    await spawnByRoute(
      SAY_PANE,
      { interaction },
      { entityId: game.id, ids: { gconfig: game.id }, visibility: 'ephemeral', state },
    );
  });
