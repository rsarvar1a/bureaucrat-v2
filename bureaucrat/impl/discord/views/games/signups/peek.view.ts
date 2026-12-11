import { createView } from '../../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { dismissButton } from '../../../../../engine/discord/components/dismiss';
import { accent, text, separator, linear, v2 } from '../../../../../engine/discord/elements';
import { getGame } from '../../../../../drizzle/games';
import { listFollows } from '../../../../../drizzle/follows';
import { listParticipants } from '../../../../../drizzle/participants';
import { listSeating } from '../../../../../drizzle/seating';
import { listSignups } from '../../../../../drizzle/signups';
import { inGuild } from '../../../guards';
import { GameEvents } from '../events';
import { ROLES } from './roles';
import { getOrCreateGameSettings } from '../../../../../drizzle/game-settings';
import { mentions } from '../../naming';
import { S } from '../../../../../strings';

type Empty = Record<string, never>;

const dismiss = dismissButton<Empty>()({ action: 'dismiss' });

/**
 * The members as mentions, ephemeral beside the Members window, with the
 * signups still waiting under each role. The window
 * itself writes names, because a mention in a private thread would pull the
 * person in; an ephemeral message pulls nobody anywhere, so here they can be
 * copied as pings.
 */
export default createView<Empty>()({
  id: 'gpeek',
  idParams: [],
  events: {},
  defaultState: {},
  subscribesTo: { render: [GameEvents.Changed], detach: [GameEvents.Ended] },
  guards: { '*': [inGuild] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view) => {
    const game = await getGame(view.entityId!);
    if (!game) return v2(linear(text(S.errors.notHere), separator(), dismiss.row(view)).setAccentColor(accent.neutral));

    const [members, seating, pending, follows, settings] = await Promise.all([
      listParticipants(game.id),
      listSeating(game.id),
      listSignups(game.id),
      listFollows(game.id),
      getOrCreateGameSettings(game.id),
    ]);
    const called = await mentions([...members, ...pending].map((x) => x.member));
    // Backpackers sit under the Player they follow or have asked to; one with no such Player keeps a line of their own.
    const hostOf = new Map(
      follows.map((f) => [f.follower, members.find((m) => m.id === f.target)?.member ?? null] as const),
    );
    const listed = new Set([...members, ...pending].filter((x) => x.role === 'Player').map((x) => x.member));
    const backpackersOf = (member: bigint) => [
      ...members.filter((m) => m.role === 'Backpacker' && hostOf.get(m.id) === member).map((m) => called(m.member)),
      ...pending
        .filter((s) => s.role === 'Backpacker' && s.follows === member)
        .map((s) => S.proxies.backpackPending(called(s.member))),
    ];
    const under = (member: bigint) => {
      const backpackers = backpackersOf(member);
      return backpackers.length > 0 ? [S.proxies.backpackersLine(backpackers)] : [];
    };
    // A hydra's other heads sit where its lead does.
    // Not where splits are hidden: heads listed side by side would be the split. Everyone is then in joining order.
    const seatOf = new Map(
      settings.hydraSplits === 'hidden'
        ? []
        : seating.flatMap((row) =>
            [row.seat.player, ...row.heads.map((head) => head.id)].map((id) => [id, row.seat.seat] as const),
          ),
    );
    // Players in seat order, the unseated after; the other roles as they joined.
    const byRole = ROLES.map((role) => ({
      role,
      members: members
        .filter((m) => m.role === role && (role !== 'Backpacker' || !listed.has(hostOf.get(m.id) ?? 0n)))
        .sort((a, b) => (seatOf.get(a.id) ?? Infinity) - (seatOf.get(b.id) ?? Infinity)),
      pending: pending
        .filter((s) => s.role === role && (role !== 'Backpacker' || s.follows === null || !listed.has(s.follows)))
        .map((s) => called(s.member) + (role === 'Player' ? S.proxies.backpackedBy(backpackersOf(s.member)) : '')),
    })).filter(({ members, pending }) => members.length > 0 || pending.length > 0);

    const sections = byRole.map(({ role, members, pending }) =>
      [
        `**${role}s**`,
        ...members.flatMap((m, i) => [`${i + 1}. ${called(m.member)}`, ...(role === 'Player' ? under(m.member) : [])]),
        ...(pending.length > 0 ? [S.games.pendingLine(pending)] : []),
      ].join('\n'),
    );

    return {
      ...v2(
        linear(
          text(`### Members of ${game.name}`),
          text(sections.length > 0 ? sections.join('\n\n') : S.games.nobodyInGame),
          separator(),
          dismiss.row(view),
        ).setAccentColor(accent.brand),
      ),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...dismiss.interactions,
  },
});
