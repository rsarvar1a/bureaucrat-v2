import { ButtonStyle, ChannelType } from 'discord.js';
import {
  text,
  separator,
  button,
  buttonRow,
  channelSelect,
  channelSelectRow,
} from '../../../../../engine/discord/elements';
import type { ViewRow } from '../../../../../engine/discord/views/types';
import type { Queue } from '../../../../../schema/core/queues.sql';
import { S } from '../../../../../strings';

type QueueRow = typeof Queue.$inferSelect;

/** The Category tab asking where a threads queue should be promoted to, and the channel picked so far. */
export type PromoteState = { promoting?: boolean; promoteTo?: string | null };

const where = (category: bigint | null) =>
  category === null ? 'at the top of the server, outside any category' : `in <#${category}>`;

const filed = (archive: bigint | null) =>
  archive === null ? "in the server's default archive (`/archives manage`)" : `in <#${archive}>`;

// Two category pickers in one tab: where the queue's games begin, and where
// they are filed once ended and archived. Beneath them, where the queue itself
// lives: a threads queue can be promoted into a channel of its own, which
// takes the tab over while it is being asked (the two pickers, the button and
// the pane's own rows are already five).
export const renderCategory = <S extends PromoteState>(view: ViewRow<S>, queue: QueueRow, home: bigint | null) => {
  const customId = (action: string) => view.customId(action as Parameters<typeof view.customId>[0]);

  if (view.state?.promoting && queue.mode === 'threads') {
    const picked = view.state.promoteTo ?? null;
    const menu = channelSelect(customId('promote-to'), S.queues.promote.pick)
      .setChannelTypes(ChannelType.GuildText)
      .setMinValues(0)
      .setMaxValues(1);
    if (picked) menu.setDefaultChannels(picked);

    return [
      text('### Promote to a channel'),
      text(S.queues.promote.prompt),
      separator(),
      channelSelectRow(menu),
      buttonRow(
        button(customId('promote-confirm'), S.queues.promote.confirm, ButtonStyle.Danger).setDisabled(!picked),
        button(customId('promote-cancel'), S.common.cancel, ButtonStyle.Secondary),
      ),
    ];
  }

  const picker = (action: string, placeholder: string, current: bigint | null) => {
    const menu = channelSelect(customId(action), placeholder)
      .setChannelTypes(ChannelType.GuildCategory)
      .setMinValues(0)
      .setMaxValues(1);
    if (current !== null) menu.setDefaultChannels(String(current));
    return channelSelectRow(menu);
  };

  const lives =
    home === null
      ? []
      : [text(queue.mode === 'channel' ? S.queues.promote.channel(home) : S.queues.promote.threads(home))];

  return [
    text('### Category'),
    text(
      `Games claimed from this queue are created ${where(queue.category)}.\n` +
        `Once ended, \`/game archive\` files them ${filed(queue.archive)}. ` +
        'A full category rolls over to the next number and this setting follows it.',
    ),
    ...lives,
    separator(),
    picker('category', 'Games are created in…', queue.category),
    picker('archive', 'Ended games are archived to…', queue.archive),
    ...(queue.mode === 'threads'
      ? [buttonRow(button(customId('promote'), S.queues.promote.button, ButtonStyle.Secondary))]
      : []),
  ];
};
