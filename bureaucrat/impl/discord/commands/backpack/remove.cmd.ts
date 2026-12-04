import { SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getParticipantByMember } from '../../../../drizzle/participants';
import { deleteSignup, getSignupByMember } from '../../../../drizzle/signups';
import { isStorytellerOf } from '../../guards/game';
import { hostOf } from '../../games/backpack';
import { mayDismissBackpacker } from '../../games/backpack-rule';
import { removeMember } from '../../games/members';
import { publish } from '../../games/publish';
import { gameEvents } from '../../views/games/events';
import { namer } from '../../views/naming';
import { S } from '../../../../strings';
import { gameHere } from './common';

/**
 * `/backpack remove`: a Backpacker, or a request to be one, sent away by a
 * Storyteller or by the Player it rests on, who may take their yes back.
 */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Send away a Backpacker of the game in this channel: for a Storyteller, or the player they backpack.')
  .withOption(new Option('member', SlashCommandUserOption, true).describe('The Backpacker'))
  .define(async (interaction, params) => {
    const found = await gameHere(interaction);
    if (!found) return;
    const { game, actor, refuse } = found;

    const member = BigInt(params['member'].id);
    const who = (await namer(interaction.client, game.guild, interaction.channelId, [member]))(member);
    const storyteller = await isStorytellerOf(game, actor);

    const participant = await getParticipantByMember(game.id, member);
    if (participant?.role === 'Backpacker') {
      if (!mayDismissBackpacker(actor.id, storyteller, (await hostOf(participant.id))?.member)) {
        return void (await refuse(S.proxies.backpackNotYours));
      }
      await removeMember(interaction.client, game, participant.id);
    } else {
      const pending = await getSignupByMember(game.id, member);
      if (participant || pending?.role !== 'Backpacker') return void (await refuse(S.proxies.notBackpacker(who)));

      if (!mayDismissBackpacker(actor.id, storyteller, pending.follows)) {
        return void (await refuse(S.proxies.backpackNotYours));
      }
      await deleteSignup(pending.id);
    }

    await publish(interaction.client, [gameEvents(game.id).Changed]);
    await toast.ephemeral(interaction, S.proxies.backpackRemoved(who), { accent: accent.success });
  });
