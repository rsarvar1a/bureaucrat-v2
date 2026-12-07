import { SlashCommandSubcommandBuilder } from 'discord.js';
import { Superbuilder } from '../../../../engine/discord/commands/builders/superbuilder';
import { text, linear, v2 } from '../../../../engine/discord/elements';
import { listOpenWhispersOf } from '../../../../drizzle/whispers';
import { displayNames } from '../../views/queue/members';
import { sideFor } from '../../games/whispers/booths';
import { whisperContext } from './context';
import { hydraMembers, hydrasOf, participantCalledPlain } from '../../games/hydra/names';
import { S } from '../../../../strings';

// Private threads name their members by display name rather than mention, so
// the list cannot pull anyone into anything.
export default new Superbuilder(new SlashCommandSubcommandBuilder())
  .describe('The whispers you are in, oldest first.')
  .define(async (interaction) => {
    const found = await whisperContext(interaction, { acting: false });
    if (!found) return;

    const whispers = await listOpenWhispersOf(found.game.id, found.me.id);
    if (whispers.length === 0) {
      await interaction.editReply(v2(linear(text(S.whispers.none))));
      return;
    }

    const hydras = await hydrasOf(found.game.id);
    const names = await displayNames(interaction.client, found.game.guild, [
      ...whispers.flatMap((w) => w.members.map((m) => m.participant.member)),
      ...hydraMembers(hydras),
    ]);
    const called = (member: bigint) => names[String(member)] ?? String(member);
    const lines = await Promise.all(
      whispers.map(async (w) => {
        const others = w.members
          .filter((m) => m.participant.id !== found.me.id)
          .map((m) => `**${participantCalledPlain(hydras, m.participant, called)}**`);
        const side = await sideFor(found.game.id, w.thread, found.me.id);
        return `- <#${side}> · ${others.join(', ')}${w.whisper.async ? ' *(async)*' : ''}${w.whisper.free ? ' *(neighbour)*' : ''}`;
      }),
    );

    await interaction.editReply(v2(linear(text('### Your whispers'), text(lines.join('\n')))));
  });
