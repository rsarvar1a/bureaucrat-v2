import { ButtonStyle } from 'discord.js';
import { button, buttonRow, separator, text } from '../../../../../engine/discord/elements';
import type { ViewRow } from '../../../../../engine/discord/views/types';
import type { GuildSettings } from '../../../../../schema/core/guilds.sql';
import { S } from '../../../../../strings';

type SettingsRow = typeof GuildSettings.$inferSelect;

export const renderStats = <State>(view: ViewRow<State>, settings: SettingsRow) => {
  const customId = (action: string) => view.customId(action as Parameters<typeof view.customId>[0]);
  return [
    text(S.stats.adminBody(settings.statsRanking)),
    separator(),
    buttonRow(
      button(
        customId('stats-ranking'),
        S.stats.adminRankingButton(settings.statsRanking),
        settings.statsRanking ? ButtonStyle.Success : ButtonStyle.Secondary,
      ),
    ),
  ];
};
