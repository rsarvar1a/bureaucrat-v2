import { ButtonStyle, type Client } from 'discord.js';
import { createView } from '../../../../engine/discord/views/create-view';
import { deleteViewMessage } from '../../../../engine/discord/views/lifecycle';
import {
  accent,
  text,
  separator,
  linear,
  buttonRow,
  button,
  selectRow,
  select,
  v2,
} from '../../../../engine/discord/elements';
import type { HandlerResult, ViewContext, ViewInteraction, ViewRow } from '../../../../engine/discord/views/types';
import { currentPhase } from '../../../../drizzle/game-phases';
import { listNominationsOfPhase } from '../../../../drizzle/nominations';
import { getSeatedPlayer } from '../../../../drizzle/seating';
import { toast } from '../../../../engine/discord/reply';
import { getGame } from '../../../../drizzle/games';
import { getScriptSummary } from '../../../../drizzle/scripts';
import { parseNights, SCOPE_LABEL, SCOPES, type Scope } from '../../../../../frontend/shared/clocktower/night';
import { listSeating } from '../../../../drizzle/seating';
import { closeDay, isOpen, openNominations, reopenDay } from '../../games/nominations/open';
import { namer } from '../naming';
import { parseScript } from '../../../../../frontend/shared/clocktower/parse';
import { nightOrderText } from './night-order';
import { roleLook, seatMembers, who } from './seating/render';
import { inGuild } from '../../guards';
import { storytells } from '../../guards/game';
import { FIRST, key, label, next, ordinal, parse, previous, sequence, shift, type PhaseRef } from '../../games/phases';
import { claimPhaseMove, startPhaseMove, startSettle } from '../../games/phase-move/move';
import { leftoverOf, moveOf, releaseMove } from '../../games/phase-move/moving';
import { GameEvents } from './events';
import { S } from '../../../../strings';

type PhasesState = { scope: Scope };

const scopeOf = (view: { state: PhasesState | null }): Scope =>
  SCOPES.find((s) => s === view.state?.scope) ?? SCOPES[0]!;

const current = async (gameId: string): Promise<PhaseRef> => (await currentPhase(gameId)) ?? FIRST;

/** Any press while a move is in flight: told so, and the window left as it is. */
const refuseBusy = async (interaction: ViewInteraction): Promise<HandlerResult> => {
  await toast.followUp(interaction, S.errors.phaseMoving, { accent: accent.warning });
  return { action: 'noop' };
};

/**
 * Claims the game, shows the window as busy, and only then lets `start` begin
 * the work in the background: the busy edit is this press's answer, so it
 * cannot land after the edit that brings the window back.
 */
const begin = async (
  interaction: ViewInteraction,
  ctx: ViewContext<PhasesState>,
  pick: (now: PhaseRef) => PhaseRef | null,
  start: (game: NonNullable<Awaited<ReturnType<typeof getGame>>>, target: PhaseRef) => void,
  options: { evenIfHere?: boolean } = {},
): Promise<HandlerResult> => {
  if (!interaction.isMessageComponent()) return;
  await interaction.deferUpdate();
  const gameId = ctx.view.entityId!;
  if (moveOf(gameId)) return refuseBusy(interaction);

  const [game, now] = await Promise.all([getGame(gameId), current(gameId)]);
  const target = pick(now);
  if (!game || !target || (!options.evenIfHere && key(target) === key(now))) return { action: 'render' };
  if (!claimPhaseMove(game, target)) return refuseBusy(interaction);

  try {
    await interaction.editReply({ ...(await paint(ctx.view, interaction.client)), attachments: [] } as never);
  } catch (error) {
    releaseMove(gameId, leftoverOf(gameId));
    throw error;
  }
  start(game, target);
  return { action: 'noop' };
};

const moveTo = (
  interaction: ViewInteraction,
  ctx: ViewContext<PhasesState>,
  pick: (now: PhaseRef) => PhaseRef | null,
): Promise<HandlerResult> =>
  begin(interaction, ctx, pick, (game, target) => startPhaseMove(interaction.client, game, target));

const paint = async (view: ViewRow<PhasesState>, client: Client) => {
  const now = await current(view.entityId!);

  // A move in flight: everything below is drawn, and nothing can be pressed.
  const move = moveOf(view.entityId!);
  const busy = move !== undefined;
  const leftover = busy ? 0 : leftoverOf(view.entityId!);
  const moving = move ? S.games.phaseMoving(label(move.to), S.games.phaseStep[move.step](move.done, move.total)) : null;

  // A night shows the Storyteller the order to wake the script in.
  let order: string | null = null;
  if (now.phase === 'night') {
    const [game, script, seated] = await Promise.all([
      getGame(view.entityId!),
      getScriptSummary(view.entityId!),
      listSeating(view.entityId!),
    ]);
    const parsed = script?.json ? parseScript(script.json) : null;
    const nights = script?.nights ? parseNights(script.nights) : null;
    const roles = (pick: (seat: (typeof seated)[number]['seat']) => string | null) =>
      seated.map((row) => pick(row.seat)).filter((role): role is string => role !== null);
    order = nightOrderText(
      parsed?.ok ? parsed.script : null,
      nights?.ok ? nights.nights : null,
      now.on === 1 ? 'first' : 'other',
      roleLook(client, game?.guild ?? 0n, parsed?.ok ? parsed.script.characters : null),
      scopeOf(view),
      { trueRoles: roles((seat) => seat.trueRole), apparentRoles: roles((seat) => seat.apparentRole) },
    );
  }

  // Everything played so far plus the one phase ahead, so a jump forward
  // is one step and a jump back is any distance. The last 25 fit a select.
  const choices = sequence(next(now)).slice(-25);

  // A day carries its nominations: how many, who is on the block, and the
  // button that opens, closes or reopens them.
  const day = now.phase === 'day' ? await currentPhase(view.entityId!) : undefined;
  let summary: string | null = null;
  let nominationsButton: ReturnType<typeof button> | null = null;
  if (day) {
    const nominations = await listNominationsOfPhase(day.id);
    const onBlock = nominations.find((n) => n.block);
    const nominee = onBlock?.defendant ? await getSeatedPlayer(onBlock.defendant) : null;
    const game = await getGame(view.entityId!);
    const name = game ? await namer(client, game.guild, view.channel, seatMembers([nominee])) : null;
    const blockText = onBlock ? ` · ${nominee && name ? who(nominee, name) : 'the Storyteller'} on the block` : '';
    summary = `${nominations.length} nomination${nominations.length === 1 ? '' : 's'} today${blockText}.`;
    nominationsButton = !day.nominationsOpenedAt
      ? button(view.customId('nominations'), 'Open nominations', ButtonStyle.Primary).setDisabled(busy)
      : isOpen(day)
        ? button(view.customId('nominations'), 'Close nominations', ButtonStyle.Secondary).setDisabled(busy)
        : button(view.customId('nominations'), 'Reopen nominations', ButtonStyle.Secondary).setDisabled(busy);
  }

  return v2(
    linear(
      text('### Phases'),
      ...(order ? [text(order)] : []),
      ...(summary ? [text(summary)] : []),
      ...(moving ? [text(`${moving}\n${S.games.phaseMovingNote}`)] : []),
      ...(leftover > 0 ? [text(S.games.phaseLeftover(leftover))] : []),
      separator(),
      ...(leftover > 0 ? [buttonRow(button(view.customId('settle'), S.games.phaseFinish, ButtonStyle.Primary))] : []),
      ...(nominationsButton ? [buttonRow(nominationsButton)] : []),
      // A row holds five buttons and the phase row is full, so the scope
      // cycle (all roles, in play, apparent) takes the row above it.
      ...(order
        ? [
            buttonRow(
              button(view.customId('scope'), SCOPE_LABEL[scopeOf(view)], ButtonStyle.Secondary).setDisabled(busy),
            ),
          ]
        : []),
      buttonRow(
        button(view.customId('day-back'), S.common.nudgeFaces.downBig, ButtonStyle.Secondary).setDisabled(
          busy || ordinal(now) <= 2,
        ),
        button(view.customId('back'), S.common.nudgeFaces.down, ButtonStyle.Secondary).setDisabled(
          busy || previous(now) === null,
        ),
        button(view.customId('now'), `It is ${label(now)}...`, ButtonStyle.Primary).setDisabled(true),
        button(view.customId('next'), S.common.nudgeFaces.up, ButtonStyle.Secondary).setDisabled(busy),
        button(view.customId('day-forward'), S.common.nudgeFaces.upBig, ButtonStyle.Secondary).setDisabled(busy),
      ),
      selectRow(
        select(view.customId('jump'), 'Jump to a phase')
          .setDisabled(busy)
          .addOptions(choices.map((ref) => ({ label: label(ref), value: key(ref), default: key(ref) === key(now) }))),
      ),
    ).setAccentColor(now.phase === 'night' ? accent.neutral : accent.warning),
  );
};

export default createView<PhasesState>()({
  id: 'gphases',
  idParams: [],
  events: {},
  defaultState: { scope: 'apparent' },
  subscribesTo: { render: [GameEvents.Changed], detach: [GameEvents.Ended] },
  guards: { '*': [inGuild, storytells] },

  destroy: async (view, client) => {
    await deleteViewMessage(view, client);
  },

  render: (view, _db, client) => paint(view, client),

  interactions: {
    'day-back': (interaction, ctx) => moveTo(interaction, ctx, (now) => shift(now, -2)),
    back: (interaction, ctx) => moveTo(interaction, ctx, previous),
    next: (interaction, ctx) => moveTo(interaction, ctx, next),
    'day-forward': (interaction, ctx) => moveTo(interaction, ctx, (now) => shift(now, 2)),
    // The readout between the arrows: disabled, so never pressed.
    now: async () => undefined,

    // Open, close or reopen the day's nominations, by where the day stands.
    nominations: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      // A move closes and repaints the day itself; opening it underneath would race that.
      if (moveOf(ctx.view.entityId!)) return refuseBusy(interaction);

      const [game, day] = await Promise.all([getGame(ctx.view.entityId!), currentPhase(ctx.view.entityId!)]);
      if (!game || !day || day.phase !== 'day') return { action: 'render' };

      if (!day.nominationsOpenedAt) {
        const result = await openNominations(interaction.client, game, day, interaction);
        if (result.outcome === 'no-channel') {
          await toast.followUp(interaction, S.errors.nominationRefused['noChannel']!, { accent: accent.warning });
        } else if (result.fellBack) {
          await toast.followUp(interaction, S.common.nominationThreadFellBack, { accent: accent.warning });
        }
      } else if (isOpen(day)) {
        await closeDay(interaction.client, day.id);
      } else {
        await reopenDay(interaction.client, day.id);
      }

      return { action: 'render' };
    },

    scope: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ scope: SCOPES[(SCOPES.indexOf(scopeOf(ctx.view)) + 1) % SCOPES.length]! });
      return { action: 'render' };
    },

    jump: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      const target = parse(interaction.values[0] ?? '');
      return moveTo(interaction, ctx, () => target);
    },

    // After a move Discord did not let finish: the same phase, settled again.
    settle: (interaction, ctx) =>
      begin(
        interaction,
        ctx,
        (now) => now,
        (game) => startSettle(interaction.client, game),
        { evenIfHere: true },
      ),
  },
});
