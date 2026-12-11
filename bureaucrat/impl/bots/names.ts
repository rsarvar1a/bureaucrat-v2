import { listBotsByMembers } from '../../drizzle/bots';
import { isVirtual } from '../../utilities/virtual';

/** The names of whichever of these members are bots, by member id. */
export const botNames = async (members: Iterable<bigint | null | undefined>): Promise<Record<string, string>> => {
  const virtual = [...new Set([...members].filter((m): m is bigint => m != null && isVirtual(m)))];
  const bots = await listBotsByMembers(virtual);
  return Object.fromEntries(bots.map((bot) => [String(bot.member), bot.name]));
};
