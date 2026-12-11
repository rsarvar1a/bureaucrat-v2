import { ButtonStyle } from 'discord.js';
import { dismissButton } from '../../../../engine/discord/components/dismiss';
import { clampPage, pageCount, pageItems, pager } from '../../../../engine/discord/components/pager';
import {
  button,
  buttonRow,
  linear,
  select,
  selectRow,
  separator,
  text,
  v2,
  accent,
} from '../../../../engine/discord/elements';
import { createView } from '../../../../engine/discord/views/create-view';
import { getOrCreateGuildSettings } from '../../../../drizzle/guild-settings';
import { listPlayerResults } from '../../../../drizzle/stats';
import {
  playerRecords,
  RANKING_SORTS,
  sortRecords,
  type PlayerRecord,
  type RankingSort,
} from '../../games/stats/ranking';
import { KINDS, ofKinds, parseKinds, type Kind } from '../../games/stats/kinds';
import { inGuild } from '../../guards';
import {
  columnSelect,
  DEFAULT_RANKING_COLUMNS,
  parseColumns,
  RANKING_COLUMNS,
  rankColumn,
  statsTable,
  type RankingColumn,
} from './columns';
import { pageNames } from './names';
import { S } from '../../../../strings';

export type RankingState = {
  sort: RankingSort;
  descending: boolean;
  columns: RankingColumn[];
  kinds: Kind[];
  page: number;
};

const DEFAULT_STATE: RankingState = {
  sort: 'games',
  descending: true,
  columns: DEFAULT_RANKING_COLUMNS,
  kinds: [...KINDS],
  page: 0,
};
const PAGE_SIZE = 15;
const NAME_MIN_WIDTH = 12;

const dismiss = dismissButton<RankingState>()({ action: 'dismiss' });
const pages = pager<RankingState>()({ field: 'page' });

/** Every player in the server with their record, sorted and paged per viewer. */
export default createView<RankingState>()({
  id: 'statsranking',
  idParams: [],
  events: {},
  defaultState: DEFAULT_STATE,
  subscribesTo: {},
  guards: { '*': [inGuild] },

  render: async (view, _db, client) => {
    const state = { ...DEFAULT_STATE, ...view.state };
    const guild = BigInt(view.entityId!);

    const [rows, settings] = await Promise.all([listPlayerResults(guild), getOrCreateGuildSettings(guild)]);
    // Turned off since this pane was opened: it shows nothing more.
    if (!settings.statsRanking) {
      return v2(linear(text(S.errors.rankingOff), separator(), dismiss.row(view)).setAccentColor(accent.neutral));
    }
    const threshold = settings.statsNormalization;
    const kinds = parseKinds(state.kinds);
    const records = sortRecords(playerRecords(ofKinds(rows, kinds), threshold), state.sort, state.descending);

    const total = pageCount(records.length, PAGE_SIZE);
    const page = clampPage(state.page, total);
    const shown = pageItems(records, page, PAGE_SIZE);
    const name = await pageNames(
      client,
      shown.map((record) => record.member),
    );

    const columns = parseColumns(state.columns, RANKING_COLUMNS, DEFAULT_RANKING_COLUMNS);
    const table = statsTable(
      [
        rankColumn(page * PAGE_SIZE),
        {
          header: S.stats.columns.player,
          minWidth: NAME_MIN_WIDTH,
          cell: (record: PlayerRecord) => name(record.member),
        },
      ],
      RANKING_COLUMNS,
      columns,
      shown,
    );

    return {
      ...v2(
        linear(
          text(S.stats.rankingTitle),
          text(
            `${shown.length > 0 ? table : S.stats.rankingEmpty}${S.stats.rankingFootnote(threshold)}${S.stats.pageOf(page, total)}`,
          ),
          separator(),
          selectRow(
            select(view.customId('sort'), S.stats.sortPlaceholder).addOptions(
              RANKING_SORTS.map((sort) => ({
                label: S.stats.rankingSorts[sort],
                value: sort,
                default: sort === state.sort,
              })),
            ),
          ),
          columnSelect(view.customId('columns'), RANKING_COLUMNS, columns),
          selectRow(
            select(view.customId('kinds'), S.stats.kindsPlaceholder)
              .setMinValues(1)
              .setMaxValues(KINDS.length)
              .addOptions(
                KINDS.map((kind) => ({ label: S.stats.kindLabels[kind], value: kind, default: kinds.includes(kind) })),
              ),
          ),
          buttonRow(
            button(
              view.customId('direction'),
              state.descending ? S.stats.descending : S.stats.ascending,
              ButtonStyle.Secondary,
            ),
            ...pages.buttons(view, total),
            dismiss.button(view),
          ),
        ).setAccentColor(accent.brand),
      ),
      allowedMentions: { parse: [] },
    };
  },

  interactions: {
    ...dismiss.interactions,
    ...pages.interactions,

    sort: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      const sort = interaction.values[0] as RankingSort;
      if (RANKING_SORTS.includes(sort)) await ctx.updateState({ sort, page: 0 });
      return { action: 'render' };
    },

    columns: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({
        columns: parseColumns(interaction.values, RANKING_COLUMNS, DEFAULT_RANKING_COLUMNS),
      });
      return { action: 'render' };
    },

    kinds: async (interaction, ctx) => {
      if (!interaction.isStringSelectMenu()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ kinds: parseKinds(interaction.values), page: 0 });
      return { action: 'render' };
    },
    direction: async (interaction, ctx) => {
      if (!interaction.isMessageComponent()) return;
      await interaction.deferUpdate();
      await ctx.updateState({ descending: !(ctx.view.state?.descending ?? true), page: 0 });
      return { action: 'render' };
    },
  },
});
