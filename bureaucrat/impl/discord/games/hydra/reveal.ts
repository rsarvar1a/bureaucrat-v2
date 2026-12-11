import type { Client } from 'discord.js';
import { getOrCreateGameSettings, updateGameSettings } from '../../../../drizzle/game-settings';
import { listSeating } from '../../../../drizzle/seating';
import type { Game } from '../../../../schema/core/games.sql';
import { mentions } from '../../views/naming';
import { S } from '../../../../strings';
import { seatPersona } from './rules';

type GameRow = typeof Game.$inferSelect;

/**
 * The end of a game that hid its splits: the setting goes back to `known`,
 * so every card's last render names the heads, and the game channel is told
 * who each hydra was. Mentions name and never ping.
 */
export const revealSplits = async (client: Client, game: GameRow): Promise<void> => {
  if ((await getOrCreateGameSettings(game.id)).hydraSplits !== 'hidden') return;
  await updateGameSettings(game.id, { hydraSplits: 'known' });

  const held = (await listSeating(game.id)).filter((row) => row.member !== null);
  const called = await mentions(held.flatMap((row) => [row.member, ...row.heads.map((head) => head.member)]));
  const lines = held.map((row) =>
    S.proxies.hydraRevealLine(
      row.seat.nickname ?? seatPersona(row.seat.seat),
      [row.member!, ...row.heads.map((head) => head.member)].map(called),
    ),
  );
  if (lines.length === 0) return;

  const channel = await client.channels.fetch(String(game.channel));
  if (!channel?.isSendable()) return;
  await channel.send({
    content: [S.proxies.hydraRevealTitle, ...lines].join('\n'),
    allowedMentions: { parse: [] },
  });
};
