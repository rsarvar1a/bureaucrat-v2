import type { ActionRowBuilder, MessageActionRowComponentBuilder } from 'discord.js';
import { ButtonStyle } from 'discord.js';
import { button, buttonRow, select, selectRow, separator, text } from '../../../../../engine/discord/elements';
import type { ViewRow } from '../../../../../engine/discord/views/types';
import type { Bot } from '../../../../../schema/core/bots.sql';
import { S } from '../../../../../strings';

type BotRow = typeof Bot.$inferSelect;

/** Discord shows at most this many options in a select. */
const LISTED = 25;

/**
 * The server's bots, a button to register one, and a select whose pick the
 * `actions` row (a new token, retiring it) works on. The row is the view's,
 * since its buttons confirm.
 */
export const renderBots = <State>(
  view: ViewRow<State>,
  bots: BotRow[],
  picked: BotRow | null,
  actions: ActionRowBuilder<MessageActionRowComponentBuilder>,
) => {
  const customId = (action: string) => view.customId(action as Parameters<typeof view.customId>[0]);
  const listing =
    bots.length === 0
      ? S.bots.adminNone
      : bots
          .map((bot) => S.bots.adminLine(bot.name, bot.tokenHash !== null, Math.floor(bot.createdAt.getTime() / 1000)))
          .join('\n');

  return [
    text([S.bots.adminHeading, S.bots.adminAbout, listing].join('\n')),
    separator(),
    buttonRow(button(customId('bot-register'), S.bots.registerButton, ButtonStyle.Primary)),
    ...(bots.length > 0
      ? [
          selectRow(
            select(customId('bot'), S.bots.pick).addOptions(
              bots.slice(0, LISTED).map((bot) => ({ label: bot.name, value: bot.id, default: bot.id === picked?.id })),
            ),
          ),
        ]
      : []),
    ...(picked ? [actions] : []),
  ];
};
