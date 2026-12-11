import type { Client } from 'discord.js';
import { listBotsByMembers } from '../../../../drizzle/bots';
import { listExportedUsernames } from '../../../../drizzle/stats';
import { isVirtual } from '../../../../utilities/virtual';

/**
 * Usernames for one page, which fit a table better than display names: Discord's,
 * then an export's if Discord will not say, then the id. Not limited to the
 * server, so people who have left keep their names. A bot seat has no Discord
 * account to ask after and goes by the name it was registered under.
 */
export const pageNames = async (client: Client, members: bigint[]) => {
  const names = new Map<bigint, string>();
  for (const bot of await listBotsByMembers(members.filter(isVirtual))) names.set(bot.member, bot.name);

  const people = members.filter((member) => !isVirtual(member));
  const fetched = await Promise.allSettled(people.map((member) => client.users.fetch(String(member))));
  fetched.forEach((result, i) => {
    if (result.status === 'fulfilled') names.set(people[i]!, result.value.username);
  });

  const missing = members.filter((member) => !names.has(member));
  for (const row of await listExportedUsernames(missing)) names.set(row.member, row.username);

  return (member: bigint) => names.get(member) ?? String(member);
};
