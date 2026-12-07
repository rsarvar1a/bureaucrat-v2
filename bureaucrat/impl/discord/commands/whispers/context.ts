import { MessageFlags, type ChatInputCommandInteraction } from 'discord.js';
import { accent } from '../../../../engine/discord/elements';
import { toast } from '../../../../engine/discord/reply';
import { getGameByChannel } from '../../../../drizzle/games';
import { getManagedThreadBySnowflake } from '../../../../drizzle/managed-threads';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getParticipant } from '../../../../drizzle/participants';
import { getPrincipalByMember } from '../../../../drizzle/seat-heads';
import { listSeating } from '../../../../drizzle/seating';
import { getOpenWhisperOfThread, type WhisperRow } from '../../../../drizzle/whispers';
import type { Game } from '../../../../schema/core/games.sql';
import type { Participant } from '../../../../schema/core/people.sql';
import { actorOf } from '../../access';
import type { Completer } from '../../../../engine/discord/commands/loader/types';
import { barredHead } from '../../games/hydra/principal';
import { parseBoothTag } from '../../games/whispers/rules';
import { masker, townShow } from '../../views/games/hydra/mask';
import { seatLabel, seatMembers } from '../../views/games/seating/render';
import { displayNames } from '../../views/queue/members';
import { S } from '../../../../strings';

type GameRow = typeof Game.$inferSelect;
type ParticipantRow = typeof Participant.$inferSelect;

/**
 * What every `/whispers` command needs first: the game this channel (or
 * thread) belongs to and the caller's part in it. Replies for itself when
 * something is missing, so a command that gets `null` is done.
 */
export const whisperContext = async (
  interaction: ChatInputCommandInteraction,
  /** `acting: false` for a command that only reads: a head whose hydra only its lead acts for may still look. */
  options: { acting?: boolean } = {},
): Promise<{ game: GameRow; me: ParticipantRow } | null> => {
  const actor = actorOf(interaction);
  if (actor === null || !interaction.channelId) {
    await interaction.reply({ content: S.errors.guildOnly, flags: [MessageFlags.Ephemeral] });
    return null;
  }

  await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

  const game = await getGameByChannel(BigInt(interaction.channelId));
  if (!game || game.guild !== BigInt(interaction.guildId!)) {
    await toast.ephemeral(interaction, S.errors.noGameHere, { accent: accent.warning });
    return null;
  }

  const me = await getPrincipalByMember(game.id, actor.id);
  if (!me) {
    await toast.ephemeral(interaction, S.errors.notInGame, { accent: accent.warning });
    return null;
  }
  if (options.acting !== false && (await barredHead(game.id, actor.id))) {
    await toast.ephemeral(interaction, S.errors.hydraLeadOnly, { accent: accent.warning });
    return null;
  }

  return { game, me };
};

/**
 * Whom a `/whispers` command invites: a member, or a seat by its number. A
 * game that hides its hydras' splits takes the seat only, since naming a
 * member and being told which hydra answered would give the split away.
 */
export const inviteeOf = async (
  game: GameRow,
  named: { player?: { id: string } | null; seat?: number | null },
): Promise<{ ok: true; invitee: ParticipantRow } | { ok: false; message: string }> => {
  const hidden = (await getOrCreateGameSettings(game.id)).hydraSplits === 'hidden';

  if (named.seat != null) {
    const row = (await listSeating(game.id)).find((r) => r.seat.seat === named.seat);
    const invitee = row?.seat.player ? await getParticipant(row.seat.player) : undefined;
    return invitee ? { ok: true, invitee } : { ok: false, message: S.errors.whisperNoSuchSeat };
  }
  if (hidden) return { ok: false, message: S.errors.whisperBySeat };
  if (!named.player) return { ok: false, message: S.errors.whisperNobodyNamed };

  const invitee = await getPrincipalByMember(game.id, BigInt(named.player.id));
  return invitee ? { ok: true, invitee } : { ok: false, message: S.errors.whisperRefused['invitee-not-player']! };
};

/**
 * The `seat` option's dropdown: every held seat but the caller's own, by the
 * name the town knows it by, so a hydra is picked as itself and not through
 * one of its heads.
 */
export const seatCompleter: Completer = async (interaction, focused) => {
  const game = interaction.channelId ? await getGameByChannel(BigInt(interaction.channelId)) : undefined;
  if (!game) return [];

  const mine = (await getPrincipalByMember(game.id, BigInt(interaction.user.id)))?.id;
  const rows = (await listSeating(game.id))
    .filter((row) => row.seat.player !== null && row.seat.player !== mine)
    .map(masker(await townShow(game.id)));
  const names = await displayNames(interaction.client, game.guild, seatMembers(rows));
  const typed = focused.value.trim().toLowerCase();
  return rows
    .map((row) => ({ name: seatLabel(row, names).slice(0, 100), value: row.seat.seat }))
    .filter((choice) => typed === '' || choice.name.toLowerCase().includes(typed))
    .slice(0, 25);
};

/**
 * The open whisper of the thread a command was run in, or null when it was run anywhere else. A booth is its
 * hydra's side of the whisper, and the only one its heads are in, so it stands for the whisper too.
 */
export const whisperHere = async (interaction: ChatInputCommandInteraction): Promise<WhisperRow | null> => {
  const row = interaction.channelId ? await getManagedThreadBySnowflake(BigInt(interaction.channelId)) : undefined;
  const main = row?.kind === 'booth' ? parseBoothTag(row.tag)?.main : row?.kind === 'whisper' ? row.id : undefined;
  return main ? ((await getOpenWhisperOfThread(main)) ?? null) : null;
};
