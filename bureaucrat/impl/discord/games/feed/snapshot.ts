import type { Client } from 'discord.js';
import { currentPhase } from '../../../../drizzle/game-phases';
import { listNominationsOfPhase } from '../../../../drizzle/nominations';
import { getScriptSummary } from '../../../../drizzle/scripts';
import { listSeating, type SeatedPlayer } from '../../../../drizzle/seating';
import { listVotes } from '../../../../drizzle/votes';
import { spentOn } from '../../../../drizzle/whispers';
import type { GameSettings, PublishedSeat } from '../../../../schema/core/games.sql';
import { isVirtual } from '../../../../utilities/virtual';
import { displayNames } from '../../views/queue/members';
import { barredFromActing, seatPersona, speaksAsSeat } from '../hydra/rules';
import { nominationShown } from './ballots';
import { scriptShown } from './script';
import { ownSeat } from '../published';
import { allowanceOf } from '../whispers/allowance';
import { busyWhispering } from '../whispers/restrict';
import { channelName, channelsOf, type Reader } from './reader';
import { speakingIn } from './speak';
import { whisperShown, whispersOf } from './whispers';

type Settings = typeof GameSettings.$inferSelect;

/**
 * Whether a seat is a bot's, as far as the town is told: plainly where its holder is named, by the
 * game's leave where the seat goes by its own name, and null where the town is not to know.
 */
const botIn = (seat: PublishedSeat, named: boolean, shown: boolean): boolean | null => {
  if (seat.member === null) return false;
  if (!named && !shown) return null;
  return [seat.member, ...(seat.heads ?? [])].some((member) => isVirtual(BigInt(member)));
};

/**
 * The seating as the town was last shown it: no roles, and no word of who is
 * behind a seat beyond the name the town itself reads. A seat that speaks as
 * one (a hydra, or any seat where splits are hidden) goes by its nickname.
 */
export const townSeats = async (
  client: Client,
  guild: bigint,
  settings: Settings,
  own: string | null,
): Promise<Record<string, unknown>[]> => {
  const published: PublishedSeat[] = settings.publishedSeating ?? [];
  const named = published.filter((seat) => !speaksAsSeat((seat.heads ?? []).length > 0, settings.hydraSplits));
  const names = await displayNames(
    client,
    guild,
    named.flatMap((seat) => (seat.member === null ? [] : [BigInt(seat.member)])),
  );
  return published.map((seat) => ({
    seat: seat.id,
    number: seat.seat,
    name: seat.nickname ?? (named.includes(seat) && seat.member ? names[seat.member] : null) ?? seatPersona(seat.seat),
    state: seat.state,
    traveler: seat.traveler,
    empty: seat.member === null,
    bot: botIn(seat, named.includes(seat), settings.botsShown),
    self: seat.id === own,
  }));
};

const phaseOf = async (gameId: string) => {
  const phase = await currentPhase(gameId);
  if (!phase) return { row: null, shown: null };
  const nominations =
    phase.nominationsOpenedAt === null ? 'none' : phase.nominationsClosedAt === null ? 'open' : 'closed';
  return { row: phase, shown: { kind: phase.phase, on: phase.on, nominations } };
};

/** Today's nominations with every hand. */
const nominationsOf = async (phaseId: string) =>
  Promise.all(
    (await listNominationsOfPhase(phaseId)).map(async (nomination) =>
      nominationShown(nomination, await listVotes(nomination.id)),
    ),
  );

/** The whispers the seat is invited to or in. */
const currentWhispers = async (gameId: string, principal: string) => {
  const seating = await listSeating(gameId);
  const seatOf = (participant: string) => seating.find((row) => row.seat.player === participant)?.seat.id ?? null;
  return (await whispersOf(gameId, new Set([principal]), [], seatOf)).map(whisperShown);
};

/** The reader's own seat as the players may see it, with its role only where the game tells players theirs. */
const selfOf = async (client: Client, reader: Reader, live: SeatedPlayer[]) => {
  const { game, settings, standing } = reader;
  if (!standing.seat) return { seat: null, number: null, name: null, state: null, role: null, hydra: null };

  const shown = ownSeat(settings.publishedSeating, live, standing.principal.id, settings.rolesLive);
  const role = settings.exposeRoles && shown ? (shown.apparentRole ?? shown.trueRole) : null;
  const alignment =
    settings.exposeRoles && shown ? (shown.apparentRole ? shown.apparentAlignment : shown.trueAlignment) : null;

  const row = live.find((r) => r.seat.id === standing.seat!.id);
  const others = [row?.member ?? null, ...(row?.heads ?? []).map((head) => head.member)].filter(
    (member): member is bigint => member !== null && member !== standing.self.member,
  );
  const names = await displayNames(client, game.guild, others);
  return {
    seat: standing.seat.id,
    number: standing.seat.seat,
    // As the town list has it: a seat the bot holds alone, in a game that hides nothing, goes by the bot's name.
    name:
      standing.seat.nickname ??
      (others.length === 0 && reader.settings.hydraSplits !== 'hidden'
        ? reader.bot.name
        : seatPersona(standing.seat.seat)),
    state: (shown ?? standing.seat).state,
    role: role === null ? null : { name: role, alignment },
    hydra: standing.hydra
      ? {
          lead: !standing.isHead,
          mayAct: !barredFromActing(settings.hydraAuthority, standing.isHead),
          heads: others.map((member) => ({ name: names[String(member)] ?? null, bot: isVirtual(member) })),
        }
      : null,
  };
};

/**
 * The game as the reader's seat sees it now, and the feed position it is true
 * at. The position is read first: anything that lands while the rest is being
 * read is then delivered again by the feed rather than missed.
 */
export const snapshotOf = async (client: Client, reader: Reader, head: bigint) => {
  const { game, settings, standing } = reader;
  const [live, phase, channels, script, allowance, busy] = await Promise.all([
    listSeating(game.id),
    phaseOf(game.id),
    channelsOf(reader),
    getScriptSummary(game.id),
    allowanceOf(game.id, settings),
    busyWhispering(game.id, standing.principal.id),
  ]);
  const speaking = await speakingIn(reader, channels);
  const spent = phase.row ? await spentOn(game.id, standing.principal.id, phase.row.on) : { total: 0, async: 0 };

  return {
    seq: String(head),
    game: { id: game.id, name: game.name, state: game.state, guild: String(game.guild) },
    phase: phase.shown,
    self: await selfOf(client, reader, live),
    seats: await townSeats(client, game.guild, settings, standing.seat?.id ?? null),
    channels: channels.map((channel) => ({
      id: String(channel.id),
      kind: channel.kind,
      name: channelName(client, channel.id),
      writable: speaking.get(channel.id) === 'ok',
    })),
    whispers: {
      allowance: allowance.total,
      spent: spent.total,
      async: { allowance: allowance.async, spent: spent.async },
      busy,
      current: await currentWhispers(game.id, standing.principal.id),
    },
    settings: {
      whisperMode: settings.whisperMode,
      groupWhispers: settings.groupWhispers,
      neighbourWhispers: settings.neighbourWhispers,
      travelerWhispers: settings.travelerWhispers,
      nominateStoryteller: settings.nominateStoryteller,
      hydraAuthority: settings.hydraAuthority,
      hiddenSplits: settings.hydraSplits === 'hidden',
    },
    nominations: phase.row?.phase === 'day' ? await nominationsOf(phase.row.id) : [],
    script: scriptShown(script),
  };
};
