import { PermissionFlagsBits } from 'discord.js';

export type MemberOverwrite = { allow: bigint; deny: bigint };

/**
 * What one member's own overwrite on the game channel says, from the three
 * reasons there are to have one. A player in an open synchronous whisper may
 * speak in threads and not in town. A Moderator who plays loses Manage
 * Threads, which would show them every private thread (and every thread
 * inherits it from the channel), and Pin Messages. A Backpacker reads and
 * does nothing else: on the member, not their role, because another role's
 * allow would beat a role's deny. Null: no overwrite at all.
 */
export const memberOverwrite = (silenced: boolean, recused: boolean, muted = false): MemberOverwrite | null => {
  if (!silenced && !recused && !muted) return null;
  const F = PermissionFlagsBits;
  const voice =
    F.SendMessages | F.SendMessagesInThreads | F.AddReactions | F.CreatePublicThreads | F.CreatePrivateThreads;
  return {
    allow: silenced && !muted ? F.SendMessagesInThreads : 0n,
    deny: (muted ? voice : silenced ? F.SendMessages : 0n) | (recused ? F.ManageThreads | F.PinMessages : 0n),
  };
};
