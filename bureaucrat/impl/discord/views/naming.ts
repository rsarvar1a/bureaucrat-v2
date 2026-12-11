import { ChannelType, type Client } from 'discord.js';
import { isVirtual } from '../../../utilities/virtual';
import { botNames } from '../../bots/names';
import { S } from '../../../strings';

/** How a member is written in a message: see `namer`. Nothing for nobody (an empty seat). */
export type Name = (member: bigint | null | undefined) => string;

/**
 * Whether an @mention is safe where a message lands. Discord adds a mentioned
 * user to a private thread, so a mention in GAME CONFIG or an ST thread would
 * pull a player into it; those get names. A public thread or channel may ping.
 * An unknown channel is treated as private.
 */
export const mayMention = async (client: Client, channelId: bigint | string | null | undefined): Promise<boolean> => {
  if (!channelId || BigInt(channelId) === 0n) return false;
  const channel = await client.channels.fetch(String(channelId)).catch(() => null);
  return channel !== null && channel.type !== ChannelType.PrivateThread;
};

/**
 * A mention for each of these members, for a message that pings nobody
 * (`allowedMentions` empty) and wants names that follow a rename. A bot has
 * no account to mention and is written by name.
 */
export const mentions = async (members: Iterable<bigint | null | undefined>): Promise<Name> => {
  const bots = await botNames(members);
  return (member) =>
    member == null
      ? ''
      : isVirtual(member)
        ? bots[String(member)] !== undefined
          ? S.bots.named(bots[String(member)]!)
          : S.bots.unknown
        : `<@${member}>`;
};

/**
 * `<@id>` where a ping is harmless; otherwise the member's display name in
 * bold, with their username after it when the two differ, so a private thread
 * names people without adding them. A bot is always named.
 */
export const namer = async (
  client: Client,
  guildId: bigint,
  channelId: bigint | string | null | undefined,
  members: Iterable<bigint | null | undefined>,
): Promise<Name> => {
  const all = [...members];
  if (await mayMention(client, channelId)) return mentions(all);

  const names: Record<string, string> = Object.fromEntries(
    Object.entries(await botNames(all)).map(([id, name]) => [id, S.bots.named(name)]),
  );
  const guild = await client.guilds.fetch(String(guildId)).catch(() => null);
  if (guild) {
    const ids = [...new Set(all.filter((m): m is bigint => m != null && !isVirtual(m)).map(String))];
    const fetched = await Promise.allSettled(ids.map((id) => guild.members.fetch(id)));
    for (const result of fetched) {
      if (result.status !== 'fulfilled') continue;
      const { displayName, user } = result.value;
      names[result.value.id] =
        displayName === user.username ? `**${displayName}**` : `**${displayName}** (${user.username})`;
    }
  }

  return (member) => (member == null ? '' : (names[String(member)] ?? `**${member}**`));
};
