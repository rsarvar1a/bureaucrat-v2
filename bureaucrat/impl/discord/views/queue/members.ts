import type { Client } from 'discord.js';
import { isVirtual } from '../../../../utilities/virtual';
import { botNames } from '../../../bots/names';

export const displayNames = async (
  client: Client,
  guildId: bigint,
  members: Iterable<bigint | null | undefined>,
): Promise<Record<string, string>> => {
  const all = [...members];
  const names: Record<string, string> = await botNames(all);

  const guild = await client.guilds.fetch(String(guildId)).catch(() => null);
  if (!guild) return names;

  // Nulls are empty seats, which have nobody to look up.
  const ids = [...new Set(all.filter((m): m is bigint => m != null && !isVirtual(m)).map(String))];
  const fetched = await Promise.allSettled(ids.map((id) => guild.members.fetch(id)));

  for (const result of fetched) {
    if (result.status === 'fulfilled') names[result.value.id] = result.value.displayName;
  }

  return names;
};
