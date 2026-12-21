import { ChannelType, type Message } from 'discord.js';
import { getOrCreateGameSettings } from '../../../../drizzle/game-settings';
import { getGame } from '../../../../drizzle/games';
import { standingOf } from '../../../../drizzle/seat-heads';
import { fault } from '../../errors/record';
import { placeOf } from '../hydra/listen';
import { relayDecision } from '../hydra/relay-rule';
import { hydraModes, speaksAsSeat } from '../hydra/rules';
import { claimPost } from './count';
import { tellSeat } from './notices';
import { counting, type Place } from './rules';

/**
 * A message a member typed, put to its seat's count. Called after the relay:
 * what the relay takes (a head's message it says again as the hydra, or
 * removes where splits are hidden) is counted where the bot says it, in
 * `speakAs`, and is not counted here as well. Everything else a seated member
 * types in a public place is their seat's, whichever of its heads typed it.
 *
 * True when the message was over a hard cap and has been removed, so that
 * nothing further is made of it.
 */
export const capTyped = async (message: Message): Promise<boolean> => {
  if (!message.inGuild() || message.author.bot || message.webhookId !== null || message.system) return false;

  try {
    const found = await placeOf(message);
    if (!found) return false;
    const settings = await getOrCreateGameSettings(found.game);
    if (!counting(settings)) return false;
    const game = await getGame(found.game);
    if (!game || game.state !== 'running') return false;

    const standing = await standingOf(game.id, BigInt(message.author.id));
    if (!standing?.seat) return false;

    const modes = hydraModes(settings);
    const taken = relayDecision({
      automated: false,
      running: true,
      voice: modes.voice,
      relay: modes.relay,
      hydra: speaksAsSeat(standing.hydra, modes.splits),
      hidden: modes.splits === 'hidden',
      where: 'game',
      repliesToPrompt: false,
    });
    if (taken !== 'ignore') return false;

    const place: Place = {
      kind: found.thread?.kind ?? null,
      type: !message.channel.isThread()
        ? 'channel'
        : message.channel.type === ChannelType.PrivateThread
          ? 'private-thread'
          : 'public-thread',
    };
    const claim = await claimPost(game, standing.seat.id, () => place, settings);
    if (!claim.counted) return false;

    if (!claim.allowed) {
      await message
        .delete()
        .catch((error: unknown) =>
          fault('caps.remove', 'degraded', error, { area: 'caps', game: game.id, channel: message.channelId }),
        );
    }
    await tellSeat(message.client, game, standing.seat, claim);
    return !claim.allowed;
  } catch (error) {
    fault('caps.typed', 'failed', error, { area: 'caps', channel: message.channelId });
    return false;
  }
};
