import { PermissionFlagsBits } from 'discord.js';

export type MemberOverwrite = { allow: bigint; deny: bigint };

/**
 * What one member's own overwrite on the game channel says, from the
 * reasons there are to have one. A player in an open synchronous whisper, or
 * a head of a hydra that speaks from its den (`mutedInTown`), may speak in
 * threads and not in town: both are `silenced` here. A Moderator who plays, or backpacks,
 * loses Manage Threads, which would show them every private thread (and
 * every thread inherits it from the channel), and Pin Messages. Null: no
 * overwrite at all.
 *
 * A Backpacker has none for being one. They may speak in their Player's ST
 * thread and are on their honour everywhere else: a thread takes its
 * permissions from the channel, so Discord cannot open one and shut the rest.
 */
/** The permissions the Players role's overwrite on the game channel is ours to set; any other bit of it is left alone. */
export const PLAYERS_GOVERNED =
  PermissionFlagsBits.SendMessages |
  PermissionFlagsBits.SendMessagesInThreads |
  PermissionFlagsBits.CreatePublicThreads |
  PermissionFlagsBits.CreatePrivateThreads;

/**
 * What the Players role's overwrite on the game channel says of the
 * permissions in `PLAYERS_GOVERNED`. Where the town is closed (`townClosed`)
 * a Player may write only in the threads the bot made for them: nothing in
 * the channel, and no thread of their own. Otherwise it says nothing.
 */
export const playersOverwrite = (closed: boolean): MemberOverwrite => {
  const F = PermissionFlagsBits;
  return closed
    ? { allow: F.SendMessagesInThreads, deny: F.SendMessages | F.CreatePublicThreads | F.CreatePrivateThreads }
    : { allow: 0n, deny: 0n };
};

export const memberOverwrite = (silenced: boolean, recused: boolean): MemberOverwrite | null => {
  if (!silenced && !recused) return null;
  const F = PermissionFlagsBits;
  return {
    allow: silenced ? F.SendMessagesInThreads : 0n,
    deny: (silenced ? F.SendMessages : 0n) | (recused ? F.ManageThreads | F.PinMessages : 0n),
  };
};
