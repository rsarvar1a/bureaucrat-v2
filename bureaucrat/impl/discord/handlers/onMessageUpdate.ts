import type { Message, PartialMessage } from 'discord.js';
import { recordEdited } from '../games/feed/text';
import { onEdited } from '../games/hydra/listen';
import { onAnnotationEdited } from '../games/topics/annotate';

/** A head who edits the reply the hydra's words were copied from edits what the hydra said. */
export default async function onMessageUpdate(_before: Message | PartialMessage, after: Message | PartialMessage) {
  await onEdited(after.client, after);
  await recordEdited(after);
  await onAnnotationEdited(after);
}
