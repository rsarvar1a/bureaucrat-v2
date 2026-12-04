import { SlashCommandStringOption, SlashCommandSubcommandBuilder, SlashCommandUserOption } from 'discord.js';
import { Option, Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getQueue } from '../../../../drizzle/queues';
import { mayJoinAs } from '../../access';
import { requestBackpack } from '../../games/backpack';
import { publish } from '../../games/publish';
import { signupModeOf } from '../../games/signup-modes';
import { gameEvents } from '../../views/games/events';
import { namer } from '../../views/naming';
import { S } from '../../../../strings';
import { gameHere } from './common';

/** `/backpack request`: the Backpacker choice of `/signups signup`, in one line. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('Ask to read along with one player of the game in this channel.')
  .withOption(
    new Option('player', SlashCommandUserOption, true).describe(
      'The player to backpack, in the game or signed up to play',
    ),
  )
  .withOption(new Option('message', SlashCommandStringOption, false).describe('A note for them and the Storytellers'))
  .define(async (interaction, params) => {
    const found = await gameHere(interaction);
    if (!found) return;
    const { game, actor, refuse } = found;

    if (signupModeOf(await getOrCreateGameSettings(game.id), 'Backpacker') === 'closed') {
      return void (await refuse(S.errors.gameSignupsClosed('Backpacker')));
    }
    const gate = await mayJoinAs(game.guild, actor, game.queue ? await getQueue(game.queue) : null, 'Backpacker');
    if (!gate.ok) return void (await refuse(gate.reason));

    const host = BigInt(params['player'].id);
    const result = await requestBackpack(interaction.client, game, actor.id, host, params['message'] ?? null);
    if (!result.ok) {
      const reason =
        result.reason === 'no-host'
          ? S.proxies.backpackNoHost
          : result.reason === 'self'
            ? S.proxies.backpackSelf
            : result.reason === 'already-member'
              ? S.errors.alreadyInGame(result.role)
              : result.reason === 'ended'
                ? S.errors.gameAlreadyEnded
                : result.reason === 'closed'
                  ? S.errors.gameSignupsClosed('Backpacker')
                  : S.errors.alreadySignedUp;
      return void (await refuse(reason));
    }

    await publish(interaction.client, [gameEvents(game.id).Changed]);
    const asked = 'asked' in result ? result.asked === true : true;
    const who = (await namer(interaction.client, game.guild, null, [host]))(host);
    await toast.ephemeral(interaction, S.proxies.backpackAsked(game.name, who, asked), {
      accent: asked ? accent.success : accent.warning,
    });
  });
