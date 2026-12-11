import type { Client } from 'discord.js';
import { clampPage, pageCount, pageItems } from '../../../../../engine/discord/components/pager';
import { select, selectRow, text } from '../../../../../engine/discord/elements';
import type { ViewRow } from '../../../../../engine/discord/views/types';
import { listMemberMessageStats } from '../../../../../drizzle/stats';
import { parseRoles, ROLES, sortUsers, USER_SORTS, userStats, type UserStats } from '../../../games/stats/messages';
import { KINDS, ofKinds, parseKinds } from '../../../games/stats/kinds';
import { columnSelect, DEFAULT_USER_COLUMNS, parseColumns, rankColumn, statsTable, USER_COLUMNS } from '../columns';
import { pageNames } from '../names';
import { PAGE_SIZE } from '../tabs';
import type { MessagesState } from '../messages.view';
import { S } from '../../../../../strings';

const NAME_MIN_WIDTH = 12;

export const renderUsers = async (
  view: ViewRow<MessagesState>,
  state: MessagesState,
  guild: bigint,
  client: Client,
) => {
  const roles = parseRoles(state.roles);
  const kinds = parseKinds(state.kinds);
  const users = sortUsers(
    userStats(ofKinds(await listMemberMessageStats(guild), kinds), roles),
    state.userSort,
    state.descending,
  );
  const pages = pageCount(users.length, PAGE_SIZE);
  const page = clampPage(state.page, pages);
  const shown = pageItems(users, page, PAGE_SIZE);
  const name = await pageNames(
    client,
    shown.map((user) => user.member),
  );

  const columns = parseColumns(state.userColumns, USER_COLUMNS, DEFAULT_USER_COLUMNS);
  const table = statsTable(
    [
      rankColumn(page * PAGE_SIZE),
      { header: S.stats.columns.user, minWidth: NAME_MIN_WIDTH, cell: (user: UserStats) => name(user.member) },
    ],
    USER_COLUMNS,
    columns,
    shown,
  );

  return {
    pages,
    body: [
      text(S.stats.usersTitle),
      text(`${shown.length > 0 ? table : S.stats.usersEmpty}${S.stats.pageOf(page, pages)}`),
    ],
    controls: [
      selectRow(
        select(view.customId('user-sort'), S.stats.sortPlaceholder).addOptions(
          USER_SORTS.map((sort) => ({
            label: S.stats.userSorts[sort],
            value: sort,
            default: sort === state.userSort,
          })),
        ),
      ),
      selectRow(
        select(view.customId('roles'), S.stats.rolesPlaceholder)
          .setMinValues(1)
          // The tab has no row left for a dropdown of its own, so who is counted shares this one.
          .setMaxValues(ROLES.length + KINDS.length)
          .addOptions([
            ...ROLES.map((role) => ({ label: S.stats.roleLabels[role], value: role, default: roles.includes(role) })),
            ...KINDS.map((kind) => ({ label: S.stats.kindLabels[kind], value: kind, default: kinds.includes(kind) })),
          ]),
      ),
      columnSelect(view.customId('user-columns'), USER_COLUMNS, columns),
    ],
  };
};
