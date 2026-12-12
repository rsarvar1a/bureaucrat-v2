import { getGame, getGameByChannel } from '../../../../drizzle/games';
import { getCopyAt, nextOriginalIn, originalOfCopy, recordHolds, type TopicRow } from '../../../../drizzle/topics';
import type { Game } from '../../../../schema/core/games.sql';

type GameRow = typeof Game.$inferSelect;

/**
 * Where an ended game can be commented on: its own channel once it is over,
 * which is the archive, or a copy of it off-server. `channel` is that channel
 * in the server asked about, and `exportId` the copy's export, null for the
 * game's own channel.
 */
export type Place = { game: GameRow; channel: bigint; exportId: string | null };

/**
 * The ended game a channel holds. `parent` is the channel a thread hangs
 * under, so a thread of a game is the game too. A running game is nowhere:
 * commentary is on what is finished.
 */
export const archivedGameAt = async (guild: bigint, channel: bigint, parent: bigint | null): Promise<Place | null> => {
  for (const at of parent === null ? [channel] : [parent, channel]) {
    const copy = await getCopyAt(guild, at);
    if (copy) {
      const game = await getGame(copy.game);
      if (game?.state === 'completed') return { game, channel: at, exportId: copy.id };
    }
  }
  const game = await getGameByChannel(parent ?? channel);
  if (game && game.guild === guild && game.state === 'completed')
    return { game, channel: game.channel, exportId: null };
  return null;
};

/** The place a topic was opened in, from its row. */
export const placeOfTopic = async (topic: TopicRow): Promise<Place | null> => {
  const game = await getGame(topic.game);
  if (!game) return null;
  const copy = await getCopyAt(topic.guild, topic.channel);
  return { game, channel: topic.channel, exportId: copy?.id ?? null };
};

/**
 * The message of the game that a message pointed at stands for. In a copy
 * that is the message it copies; in the game's own channel it is itself, if
 * the record holds it or it was pointed at where it stands (`trusted`).
 */
export const originalOf = async (
  place: Place,
  channel: bigint | null,
  cited: bigint,
  trusted = false,
): Promise<{ original: bigint; exact: boolean } | null> => {
  if (place.exportId === null) {
    return trusted || channel === place.channel || (await recordHolds(place.game.id, cited))
      ? { original: cited, exact: true }
      : null;
  }
  const original = await originalOfCopy(place.exportId, cited);
  if (original !== undefined) return { original, exact: true };
  if (channel === null) return null;
  const next = await nextOriginalIn(place.exportId, channel, place.channel, cited);
  return next === undefined ? null : { original: next, exact: false };
};
