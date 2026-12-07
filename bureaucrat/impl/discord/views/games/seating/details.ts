import { getFollowOf } from '../../../../../drizzle/follows';
import type { Client } from 'discord.js';
import { linear, text, separator, v2 } from '../../../../../engine/discord/elements';
import type { MessagePayload } from '../../../../../engine/discord/views/types';
import { getOrCreateGameSettings } from '../../../../../drizzle/game-settings';
import { getPrincipalByMember } from '../../../../../drizzle/seat-heads';
import { listSeating } from '../../../../../drizzle/seating';
import { ownSeat, publishedSquare } from '../../../games/published';
import type { Game } from '../../../../../schema/core/games.sql';
import { namer } from '../../naming';
import { roleLook, roleTag, townSquare, seatMembers } from './render';
import { characterChoices } from './roles';
import { getScriptSummary } from '../../../../../drizzle/scripts';
import { showFor } from '../../../games/hydra/rules';
import { masker } from '../hydra/mask';
import { S } from '../../../../../strings';
import { publishedLine } from './published-line';

type GameRow = typeof Game.$inferSelect;

/**
 * What a player may know: the square as last published, with states and
 * travelers' roles, and, when the Storytellers expose roles, the role they
 * themselves were given (the apparent one when it differs), live or as
 * published per the roles-live setting. A Storyteller or Kibitzer gets the
 * whole chart as it stands, every role written. Served by the square's
 * Details button and by `/game seating`.
 */
export const seatingDetails = async (
  client: Client,
  game: GameRow,
  channelId: bigint | string | null | undefined,
  member: bigint,
): Promise<MessagePayload> => {
  const [live, settings, participant, script] = await Promise.all([
    listSeating(game.id),
    getOrCreateGameSettings(game.id),
    getPrincipalByMember(game.id, member),
    getScriptSummary(game.id),
  ]);
  const look = roleLook(client, game.guild, characterChoices(script?.json));

  if (participant && (participant.role === 'Storyteller' || participant.role === 'Kibitzer')) {
    const name = await namer(client, game.guild, channelId, seatMembers(live));
    return {
      ...v2(
        linear(
          text(`### ${game.name}`),
          text(townSquare(live, look, name)),
          text('-# The chart as it stands, roles and all; the players see the last publish.'),
        ),
      ),
      allowedMentions: { parse: [] },
    };
  }

  const hide = masker(showFor(settings.hydraSplits, false));
  const rows = publishedSquare(settings.publishedSeating, live, settings.rolesLive)?.map(hide) ?? null;
  const name = await namer(client, game.guild, channelId, seatMembers(rows ?? []));

  const own: string[] = [];
  if (settings.exposeRoles) {
    // A Backpacker is shown their Player's seat: it is in the thread they read anyway.
    const backpacking = participant?.role === 'Backpacker';
    const holder = backpacking ? (await getFollowOf(participant!.id))?.target : participant?.id;
    const seat = holder ? ownSeat(settings.publishedSeating, live, holder, settings.rolesLive) : null;
    const role = seat ? (seat.apparentRole ?? seat.trueRole) : null;
    const alignment = seat ? (seat.apparentRole ? seat.apparentAlignment : seat.trueAlignment) : null;
    const [are, have] = backpacking ? ['Your Player is', 'Your Player has'] : ['You are', 'You have'];
    own.push(
      !seat
        ? `${are} not seated in this game.`
        : role
          ? `${are} the ${roleTag(role, look, alignment)} ${role}.`
          : `${have} no role yet.`,
    );
  }

  return {
    ...v2(
      linear(
        text(`### ${game.name}`),
        text(rows ? townSquare(rows, look, name, (row) => row.seat.traveler) : S.errors.seatingUnpublished),
        text(publishedLine(settings.publishedAt)),
        ...(own.length > 0 ? [separator(), text(own.join('\n'))] : []),
      ),
    ),
    allowedMentions: { parse: [] },
  };
};
