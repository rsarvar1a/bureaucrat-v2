import type { ViewInteraction } from '../../../../engine/discord/views/types';
import { getPrincipalByMember } from '../../../../drizzle/seat-heads';
import { getWhisper, listWhisperMembers } from '../../../../drizzle/whispers';
import { actorOf } from '../../access';
import { barredHead } from '../../games/hydra/principal';

/** The whisper a card is about, and the caller's part in it, if any. */
export const whisperOf = async (interaction: ViewInteraction, whisperId: string | null) => {
  const actor = actorOf(interaction);
  const whisper = actor && whisperId ? await getWhisper(whisperId) : undefined;
  if (!actor || !whisper) return null;
  const me = await getPrincipalByMember(whisper.game, actor.id);
  const members = await listWhisperMembers(whisper.id);
  const mine = me ? members.find((m) => m.participant.id === me.id) : undefined;
  // A head whose hydra only its lead acts for may still read the whisper; `barred` is for whatever answers it.
  const barred = await barredHead(whisper.game, actor.id);
  return { whisper, me, mine, members, barred };
};
