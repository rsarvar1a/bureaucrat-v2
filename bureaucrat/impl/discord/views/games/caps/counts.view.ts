import { ButtonStyle } from 'discord.js';
import { createView } from '../../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../../engine/discord/views/lifecycle';
import { dismissButton } from '../../../../../engine/discord/components/dismiss';
import { accent, text, separator, linear, buttonRow, button, v2 } from '../../../../../engine/discord/elements';
import type { ViewGuard } from '../../../../../engine/discord/views/types';
import { getGame } from '../../../../../drizzle/games';
import { getParticipantByMember } from '../../../../../drizzle/participants';
import { listSeating } from '../../../../../drizzle/seating';
import { actorOf } from '../../../access';
import { inGuild } from '../../../guards';
import { isStorytellerOf } from '../../../guards/game';
import { capsNow, postsBySeat } from '../../../games/caps/read';
import { label } from '../../../games/phases';
import { mentions } from '../../naming';
import { GameEvents } from '../events';
import { masker, showTo } from '../hydra/mask';
import { seatMembers, who } from '../seating/render';
import { S } from '../../../../../strings';

type Empty = Record<string, never>;
type GameRow = NonNullable<Awaited<ReturnType<typeof getGame>>>;

const dismiss = dismissButton<Empty>()({ action: 'dismiss' });

/** Who reads every seat's count: the game's Storytellers (and whoever may run it) and its Kibitzers. */
export const watchesCaps = async (game: GameRow, actor: NonNullable<ReturnType<typeof actorOf>>): Promise<boolean> =>
  (await getParticipantByMember(game.id, actor.id))?.role === 'Kibitzer' || (await isStorytellerOf(game, actor));

const watches: ViewGuard = async (interaction, ctx) => {
  const actor = actorOf(interaction);
  const game = ctx.view.entityId ? await getGame(ctx.view.entityId) : undefined;
  if (actor === null || !game) return S.errors.notHere;
  return (await watchesCaps(game, actor)) ? true : S.caps.watchersOnly;
};

/**
 * `/caps` for a Storyteller or a Kibitzer: the table with each seat's public
 * messages this phase against the cap, ephemeral. It counts seats, so a
 * hydra is one line. Nothing publishes an event a message, so it is read
 * again on Refresh, and whenever the game changes (a phase, a setting).
 */
export default createView<Empty>()({
  id: 'gcapcounts',
  idParams: [],
  events: {},
  defaultState: {},
  subscribesTo: { render: [GameEvents.Changed], detach: [GameEvents.Ended] },
  guards: { '*': [inGuild], refresh: [watches] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: async (view) => {
    const controls = [
      separator(),
      buttonRow(button(view.customId('refresh'), S.caps.refresh, ButtonStyle.Secondary), dismiss.button(view)),
    ];
    const game = await getGame(view.entityId!);
    const now = game ? await capsNow(game.id) : null;
    if (!game || !now) {
      return v2(linear(text(game ? S.caps.off : S.errors.notHere), ...controls).setAccentColor(accent.neutral));
    }

    const [seating, counts, show] = await Promise.all([
      listSeating(game.id),
      postsBySeat(now.phase.id),
      view.member === null ? ('mask' as const) : showTo(game.id, view.member),
    ]);
    // A seat nobody holds is listed only if it was held when something was said from it.
    const rows = seating.filter((row) => row.member !== null || counts.has(row.seat.id)).map(masker(show));
    const name = await mentions(seatMembers(rows));
    const lines = rows.map((row) =>
      S.caps.countsLine(row.seat.seat, who(row, name), counts.get(row.seat.id) ?? 0, now.cap),
    );

    return {
      ...v2(
        linear(
          text(S.caps.countsTitle(label(now.phase))),
          text(S.caps.countsCap(now.mode, now.cap, now.phase.phase)),
          text(lines.length > 0 ? lines.join('\n') : S.caps.countsNobody),
          ...controls,
        ).setAccentColor(accent.brand),
      ),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...dismiss.interactions,

    refresh: async (interaction) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      return { action: 'render' };
    },
  },
});
