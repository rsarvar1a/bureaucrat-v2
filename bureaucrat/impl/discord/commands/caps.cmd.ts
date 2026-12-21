import { SlashCommandBuilder } from 'discord.js';
import { Superbuilder } from '../../../engine/discord/commands/builders/superbuilder';
import { accent, linear, text, v2 } from '../../../engine/discord/elements';
import { toast } from '../../../engine/discord/reply';
import { standingOf } from '../../../drizzle/seat-heads';
import { capsNow, postsOfSeat } from '../games/caps/read';
import { spawnByRoute } from '../games/create';
import { watchesCaps } from '../views/games/caps/counts.view';
import { gameHere } from './signups/here';
import { S } from '../../../strings';

/**
 * Where the post caps stand. Open at the gate and decided here by the
 * caller's part in the game: a Storyteller or a Kibitzer reads the whole
 * table, a seated Player (any head of a hydra) reads their own seat's count,
 * and nobody else has one. Ephemeral either way, so a head may ask anywhere.
 */
export default new Superbuilder(new SlashCommandBuilder())
  .describe('How many public messages you have sent this phase, against the cap.')
  .define(async (interaction) => {
    const here = await gameHere(interaction);
    if (!here) return;
    const { game, actor } = here;

    if (game.state !== 'running') {
      await toast.ephemeral(interaction, S.caps.notRunning, { accent: accent.warning });
      return;
    }
    const now = await capsNow(game.id);
    if (!now) {
      await toast.ephemeral(interaction, S.caps.off, { accent: accent.warning });
      return;
    }

    if (await watchesCaps(game, actor)) {
      await spawnByRoute(
        'gcapcounts',
        { interaction },
        { entityId: game.id, ids: { gconfig: game.id }, visibility: 'ephemeral' },
      );
      return;
    }

    const seat = (await standingOf(game.id, actor.id))?.seat;
    if (!seat) {
      await toast.ephemeral(interaction, S.caps.notSeated, { accent: accent.warning });
      return;
    }

    const count = await postsOfSeat(seat.id, now.phase.id);
    const line = now.cap === null ? S.caps.yoursUncapped(count) : S.caps.yours(count, now.cap);
    await interaction.editReply(v2(linear(text(line))));
  });
