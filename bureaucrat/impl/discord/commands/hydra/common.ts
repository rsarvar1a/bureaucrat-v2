import type { ChatInputCommandInteraction } from 'discord.js';
import { standingOf, type Standing } from '../../../../drizzle/seat-heads';
import { isStorytellerOf } from '../../guards/game';
import { publish } from '../../games/publish';
import { gameEvents } from '../../views/games/events';
import { namer, type Name } from '../../views/naming';
import { S } from '../../../../strings';
import { gameHere, type Found } from '../backpack/common';

export type HydraContext = Found & { name: Name; changed: () => Promise<void> };

/** A Storyteller's `/hydra` command in a game's channel, with the members it names ready to be written. */
export const storytellerHere = async (
  interaction: ChatInputCommandInteraction,
  members: bigint[],
): Promise<HydraContext | null> => {
  const found = await gameHere(interaction);
  if (!found) return null;
  if (!(await isStorytellerOf(found.game, found.actor))) {
    await found.refuse(S.errors.notGameStoryteller);
    return null;
  }

  return {
    ...found,
    name: await namer(interaction.client, found.game.guild, interaction.channelId, members),
    changed: () => publish(interaction.client, [gameEvents(found.game.id).Changed]),
  };
};

/** Where a named member stands in the game, when they are one of its Players. */
export const playerStanding = async (gameId: string, member: bigint): Promise<Standing | null> => {
  const standing = await standingOf(gameId, member);
  return standing?.self.role === 'Player' ? standing : null;
};
