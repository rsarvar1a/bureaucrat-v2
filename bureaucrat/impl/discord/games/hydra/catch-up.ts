import type { Client, Message } from 'discord.js';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { listRunningGames } from '../../../../drizzle/games';
import { deleteProxied, listMouthpieces, listUnsentProxied } from '../../../../drizzle/proxies';
import { getSeat } from '../../../../drizzle/seating';
import type { Game } from '../../../../schema/core/games.sql';
import { fault, faultScope } from '../../errors/record';
import { onTyped } from './listen';
import { denOf } from './speak';

type GameRow = typeof Game.$inferSelect;

/** How far back in a den a restart looks for replies it was not there to hear. */
const LOOK_BACK = 100;

const fetchMessage = async (client: Client, channelId: bigint, messageId: bigint): Promise<Message | null> => {
  const channel = await client.channels.fetch(String(channelId)).catch(() => null);
  if (!channel?.isTextBased()) return null;
  return channel.messages.fetch(String(messageId)).catch(() => null);
};

const catchUpGame = async (client: Client, game: GameRow): Promise<void> => {
  // A send the record never heard the end of. Whether it landed cannot be told, so the row goes and the
  // head's message, if it is still there, is heard again: at worst said twice, never lost.
  for (const row of await listUnsentProxied(game.id)) {
    await deleteProxied(row.id);
    const source =
      row.source !== null && row.sourceChannel !== null
        ? await fetchMessage(client, row.sourceChannel, row.source)
        : null;
    if (source) await onTyped(client, source);
  }

  // Replies to a prompt while the bot was away, oldest first. One already said has its row and is passed over.
  const prompts = await listMouthpieces(game.id);
  const seats = new Set(prompts.map((prompt) => prompt.seat));
  for (const seatId of seats) {
    const seat = await getSeat(seatId);
    const den = seat?.player ? await denOf(client, seat.player) : null;
    if (!den) continue;

    const mine = new Set(prompts.filter((p) => p.seat === seatId).map((p) => String(p.prompt)));
    const recent = await den.messages.fetch({ limit: LOOK_BACK });
    const replies = [...recent.values()]
      .filter((m) => m.reference?.messageId && mine.has(m.reference.messageId))
      .sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
    for (const reply of replies) await onTyped(client, reply);
  }
};

/**
 * After a restart: what the hydras of running conjoined games were in the
 * middle of saying. A message typed in the town while the bot was away is
 * not gone back for; it stays as its head wrote it.
 */
export const catchUpHydras = async (client: Client): Promise<void> => {
  for (const game of await listRunningGames()) {
    if (game.state !== 'running') continue;
    if ((await getOrCreateGameSettings(game.id)).hydraVoice !== 'conjoined') continue;
    await faultScope({ area: 'hydra', game: game.id }, () => catchUpGame(client, game)).catch((error: unknown) =>
      fault('hydra.catch-up', 'failed', error, { area: 'hydra', game: game.id }),
    );
  }
};
