import { MessageFlags, type ChatInputCommandInteraction } from 'discord.js';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getGameByChannel } from '../../../../drizzle/games';
import { actorOf, type Actor } from '../../access';
import type { Game } from '../../../../schema/core/games.sql';
import { S } from '../../../../strings';

type GameRow = typeof Game.$inferSelect;

export type Found = { game: GameRow; actor: Actor; refuse: (message: string) => Promise<void> };

/** The running or recruiting game of the channel a `/backpack` command is run in, with the reply already deferred. */
export const gameHere = async (interaction: ChatInputCommandInteraction): Promise<Found | null> => {
  const actor = actorOf(interaction);
  if (actor === null || !interaction.channelId) {
    await interaction.reply({ content: S.errors.guildOnly, flags: [MessageFlags.Ephemeral] });
    return null;
  }

  await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
  const refuse = async (message: string) =>
    void (await toast.ephemeral(interaction, message, { accent: accent.warning }));

  const game = await getGameByChannel(BigInt(interaction.channelId));
  if (!game || game.guild !== BigInt(interaction.guildId!)) return (await refuse(S.errors.noGameHere), null);
  if (game.state === 'completed') return (await refuse(S.errors.gameAlreadyEnded), null);

  return { game, actor, refuse };
};
