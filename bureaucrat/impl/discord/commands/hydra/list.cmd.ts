import { SlashCommandSubcommandBuilder } from 'discord.js';
import { Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { linear, text, v2 } from '../../../../engine/discord/elements';
import { listSeating } from '../../../../drizzle/seating';
import { masker, showTo } from '../../views/games/hydra/mask';
import { namer } from '../../views/naming';
import { seatMembers, who } from '../../views/games/seating/render';
import { S } from '../../../../strings';
import { gameHere } from '../backpack/common';

/** `/hydra list`: the game's hydras and who is in each. */
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('List the hydras of the game in this channel.')
  .define(async (interaction) => {
    const found = await gameHere(interaction);
    if (!found) return;

    const show = await showTo(found.game.id, BigInt(interaction.user.id));
    const hydras = (await listSeating(found.game.id)).filter((row) => row.heads.length > 0).map(masker(show));
    // Names, not mentions: an ephemeral reply pings nobody, but the heads should read the same everywhere.
    const name = await namer(interaction.client, found.game.guild, null, seatMembers(hydras));
    const lines = hydras.map((row) => S.proxies.hydraListLine(row.seat.seat, who(row, name)));

    await interaction.editReply({
      ...v2(
        linear(
          text(S.proxies.hydraListTitle),
          text(lines.length > 0 ? lines.join('\n') : S.proxies.hydraNone),
          ...(show === 'mask' && lines.length > 0 ? [text(`-# ${S.errors.hydraListHidden}`)] : []),
        ),
      ),
      allowedMentions: { parse: [] },
    });
  });
