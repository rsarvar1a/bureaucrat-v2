import { MessageFlags, SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getGameByChannel } from '../../../../drizzle/games';
import { getParticipantByMember } from '../../../../drizzle/participants';
import { actorOf } from '../../access';
import { isStorytellerOf } from '../../guards/game';
import { addMember, removeMember } from '../../games/members';
import { publish } from '../../games/publish';
import { gameEvents } from '../../views/games/events';
import { namer } from '../../views/naming';
import { S } from '../../../../strings';

type Role = 'Player' | 'Kibitzer';

/**
 * `/kibitz add|remove` and `/player add|remove`: the Members window's add and
 * remove for one role, as a command. Open at the gate and decided here, like
 * `/game end`: a Storyteller of the game, from its channel or any of its threads.
 */
export const rosterCommand = (role: Role, verb: 'add' | 'remove') =>
  new Superbuilder(new SlashCommandSubcommandBuilder())
    .describe(
      verb === 'add' ? `Add a ${role} to the game in this channel.` : `Remove a ${role} from the game in this channel.`,
    )
    .withOption(new Option('member', SlashCommandUserOption, true).describe(`The ${role}`))
    .define(async (interaction, params) => {
      const actor = actorOf(interaction);
      if (actor === null || !interaction.channelId) {
        await interaction.reply({ content: S.errors.guildOnly, flags: [MessageFlags.Ephemeral] });
        return;
      }

      await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
      const refuse = (message: string) => toast.ephemeral(interaction, message, { accent: accent.warning });

      const game = await getGameByChannel(BigInt(interaction.channelId));
      if (!game || game.guild !== BigInt(interaction.guildId!)) return void (await refuse(S.errors.noGameHere));
      if (game.state === 'completed') return void (await refuse(S.errors.gameAlreadyEnded));
      if (!(await isStorytellerOf(game, actor))) return void (await refuse(S.errors.notGameStoryteller));

      const user = params['member'];
      if ('bot' in user && user.bot) return void (await refuse(S.errors.cannotAddBot));

      const member = BigInt(user.id);
      const who = (await namer(interaction.client, game.guild, interaction.channelId, [member]))(member);

      if (verb === 'add') {
        const added = await addMember(interaction.client, game, member, role);
        if (!added.ok) return void (await refuse(S.errors.memberAlreadyInGame(who, added.role)));

        await publish(interaction.client, [gameEvents(game.id).Changed]);
        const failed = added.threads.failed.length;
        await toast.ephemeral(interaction, S.games.memberAdded(who, role, failed), {
          accent: failed > 0 ? accent.warning : accent.success,
        });
        return;
      }

      const participant = await getParticipantByMember(game.id, member);
      if (participant?.role !== role) return void (await refuse(S.errors.notRoleInGame(who, role)));

      const removed = await removeMember(interaction.client, game, participant.id);
      if (!removed.ok) return void (await refuse(S.errors.notRoleInGame(who, role)));

      await publish(interaction.client, [gameEvents(game.id).Changed]);
      await toast.ephemeral(interaction, S.games.memberRemoved(who, role), { accent: accent.success });
    });
