import { ButtonStyle, type Client } from 'discord.js';
import { text, buttonRow, button, select, selectRow } from '../../../../../engine/discord/elements';
import type { ViewRow } from '../../../../../engine/discord/views/types';
import { S } from '../../../../../strings';
import { draftOver, sameOrder } from '../order';

export type Card = { id: string; name: string; channel: bigint | null; message: bigint | null };

export type CardsState = {
  /** The channel whose cards are being arranged; the pane's own when it holds any. */
  channel: string | null;
  /** The arrangement not yet applied, as queue ids from the top. */
  order: string[] | null;
  card: string | null;
  mode: null | 'move' | 'swap';
};

type Placed = Card & { channel: bigint; message: bigint };

/** Channels holding at least two cards, each with its cards from the top. */
export const cardChannels = (cards: Card[]): Map<string, Placed[]> => {
  const byChannel = new Map<string, Placed[]>();
  for (const card of cards) {
    if (card.channel === null || card.message === null) continue;
    const key = String(card.channel);
    byChannel.set(key, [...(byChannel.get(key) ?? []), card as Placed]);
  }

  return new Map(
    [...byChannel]
      .filter(([, held]) => held.length >= 2)
      .map(([channel, held]) => [channel, held.sort((a, b) => (a.message < b.message ? -1 : 1))]),
  );
};

/**
 * What the Card order tab is looking at: the channel (the one held in state,
 * else the pane's own, else the fullest), its cards as they stand, and the
 * draft over them.
 */
export const cardsScene = (cards: Card[], state: CardsState | null, here: bigint) => {
  const channels = cardChannels(cards);
  const fullest = [...channels].sort((a, b) => b[1].length - a[1].length)[0]?.[0] ?? null;
  const channel =
    state?.channel && channels.has(state.channel) ? state.channel : channels.has(String(here)) ? String(here) : fullest;

  const held = channel ? channels.get(channel)! : [];
  const current = held.map((card) => card.id);
  const draft = draftOver(current, state?.order);

  return { channels, channel, held, current, draft, changed: !sameOrder(current, draft) };
};

type Row = ReturnType<typeof buttonRow> | ReturnType<typeof selectRow>;

export const renderCards = <S extends CardsState>(
  view: ViewRow<S>,
  cards: Card[],
  client: Client,
): { body: ReturnType<typeof text>[]; controls: Row[] } => {
  const id = (action: string) => view.customId(action as Parameters<typeof view.customId>[0]);
  const scene = cardsScene(cards, view.state, view.channel);

  if (!scene.channel) return { body: [text(S.queues.cards.heading), text(S.queues.cards.none)], controls: [] };

  const byId = new Map(scene.held.map((card) => [card.id, card]));
  const ordered = scene.draft.map((queue) => byId.get(queue)!);
  const picked = ordered.find((card) => card.id === view.state?.card) ?? null;
  const mode = picked ? (view.state?.mode ?? null) : null;

  const option = (card: Placed, index: number) => ({
    label: `${index + 1}. ${card.name}`.slice(0, 100),
    value: card.id,
  });

  const body = [
    text(`${S.queues.cards.heading}\n<#${scene.channel}>`),
    text(
      ordered.map((card, index) => `${index + 1}. **${card.name}**${card.id === picked?.id ? ' ◀' : ''}`).join('\n'),
    ),
    text(scene.changed ? `${S.queues.cards.unapplied}\n${S.queues.cards.hint}` : S.queues.cards.hint),
  ];

  if (mode && picked) {
    body.push(text(mode === 'move' ? S.queues.cards.moving(picked.name) : S.queues.cards.swapping(picked.name)));
    return {
      body,
      controls: [
        selectRow(
          select(id(mode === 'move' ? 'move-to' : 'swap-with'), mode === 'move' ? 'Move…' : 'Swap…').addOptions(
            ordered
              .map(option)
              .filter((o) => o.value !== picked.id)
              .slice(0, 25),
          ),
        ),
        buttonRow(button(id('cancel'), 'Cancel', ButtonStyle.Secondary)),
      ],
    };
  }

  const controls: Row[] = [];

  if (scene.channels.size > 1) {
    controls.push(
      selectRow(
        select(id('channel'), S.queues.cards.channel).addOptions(
          [...scene.channels.keys()].slice(0, 25).map((channel) => {
            const known = client.channels.cache.get(channel);
            return {
              label: (known && 'name' in known && known.name ? `#${known.name}` : channel).slice(0, 100),
              value: channel,
              default: channel === scene.channel,
            };
          }),
        ),
      ),
    );
  }

  controls.push(
    selectRow(
      select(id('select'), S.queues.cards.pick).addOptions(
        ordered.slice(0, 25).map((card, index) => ({ ...option(card, index), default: card.id === picked?.id })),
      ),
    ),
    buttonRow(
      button(id('move'), 'Move to…', ButtonStyle.Secondary).setDisabled(!picked),
      button(id('swap'), 'Swap with…', ButtonStyle.Secondary).setDisabled(!picked),
      button(id('apply'), 'Apply', ButtonStyle.Success).setDisabled(!scene.changed),
      button(id('reset'), 'Reset', ButtonStyle.Secondary).setDisabled(!scene.changed),
    ),
  );

  return { body, controls };
};
