import type { ViewGuard } from '../../../engine/discord/views/types';
import { getQueue } from '../../../drizzle/queues';
import { getQueueEntry, listQueueEntries } from '../../../drizzle/queue-entries';
import { getSignupByMemberAndEntry } from '../../../drizzle/queue-entry-signups';
import { recuses } from '../../acl/archetypes';
import { nextClaimant } from '../games/vacancy';
import { Permissions } from '../../acl/permissions';
import { accessAllows, actorOf, archetypesFor, mayJoinAs } from '../access';
import { inSameGuild } from './scope';
import type { Locator } from './index';
import { S } from '../../../strings';

/** The queue a panel is bound to: the queue view and every ephemeral spawned beneath it. */
export const queueFromEntity: Locator = async (ctx) => {
  const queueId = ctx.view.entityId;
  if (!queueId) return null;

  const queue = await getQueue(queueId);

  return queue ? { domain: 'queue', id: queue.id, guild: queue.guild } : null;
};

/** The queue that owns the entry a panel is bound to. */
export const queueOfEntry: Locator = async (ctx) => {
  const entryId = ctx.view.entityId;
  if (!entryId) return null;

  const entry = await getQueueEntry(entryId);
  if (!entry) return null;

  const queue = await getQueue(entry.queue);

  return queue ? { domain: 'queue', id: queue.id, guild: queue.guild } : null;
};

/**
 * Whether the presser tends this entry by archetype: a Manager, or a
 * Moderator (`queue.manage_entries`) unless signed up to play in it
 * (`recuses`), which would let them accept themselves.
 */
const moderatesEntry = async (
  interaction: Parameters<ViewGuard>[0],
  actor: NonNullable<ReturnType<typeof actorOf>>,
  entry: NonNullable<Awaited<ReturnType<typeof getQueueEntry>>>,
): Promise<boolean | null> => {
  const queue = await getQueue(entry.queue);
  if (!queue || !inSameGuild(queue.guild, interaction.guildId)) return null;

  const signup = await getSignupByMemberAndEntry(actor.id, entry.id);
  if (signup && signup.accepted !== false && recuses(signup.role)) {
    return (await archetypesFor(queue.guild, actor)).manager;
  }

  return (await accessAllows(queue.guild, actor, Permissions.Queue.ManageEntries)).ok;
};

/**
 * The Storyteller who created the entry may manage it; so may whoever
 * moderates it (`moderatesEntry`).
 *
 * One guard rather than two composed, so the entry is fetched once and the
 * refusal names the Storyteller rule, which is the one most people will meet.
 */
export const canManageEntry: ViewGuard = async (interaction, ctx) => {
  const actor = actorOf(interaction);
  if (actor === null) return S.errors.guildOnly;

  const entry = ctx.view.entityId ? await getQueueEntry(ctx.view.entityId) : undefined;
  if (!entry) return S.errors.notHere;

  if (entry.storyteller === actor.id) return true;

  const verdict = await moderatesEntry(interaction, actor, entry);
  if (verdict === null) return S.errors.notHere;

  return verdict ? true : S.errors.notStoryteller;
};

/**
 * A Moderator's or a Manager's alone, the entry's own Storyteller included:
 * which queue an entry waits in is the server's to decide, not theirs.
 */
export const canModerateEntry: ViewGuard = async (interaction, ctx) => {
  const actor = actorOf(interaction);
  if (actor === null) return S.errors.guildOnly;

  const entry = ctx.view.entityId ? await getQueueEntry(ctx.view.entityId) : undefined;
  if (!entry) return S.errors.notHere;

  const verdict = await moderatesEntry(interaction, actor, entry);
  if (verdict === null) return S.errors.notHere;

  return verdict ? true : S.errors.notModerator;
};

/**
 * The Storyteller whose entry is at the front of the queue, counting only
 * entries that are ready to start. The claim is theirs alone: a maintainer
 * who wants to hand the slot elsewhere raises the cap and lets the offer run.
 */
export const frontOfQueue: ViewGuard = async (interaction, ctx) => {
  const actor = actorOf(interaction);
  if (actor === null) return S.errors.guildOnly;

  const queue = ctx.view.entityId ? await getQueue(ctx.view.entityId) : undefined;
  if (!queue || !inSameGuild(queue.guild, interaction.guildId)) return S.errors.notHere;

  const front = nextClaimant(await listQueueEntries(queue.id), [], new Date());

  return front?.storyteller === actor.id ? true : S.errors.notFrontOfQueue;
};

/**
 * The presser may enter this queue as a Storyteller: the server's Storyteller
 * roles and the queue's own, where set (`mayJoinAs`). On entering and again on
 * claiming, so a role taken away in between cannot claim a slot.
 */
export const mayStorytellIn: ViewGuard = async (interaction, ctx) => {
  const actor = actorOf(interaction);
  if (actor === null) return S.errors.guildOnly;

  const queue = ctx.view.entityId ? await getQueue(ctx.view.entityId) : undefined;
  if (!queue || !inSameGuild(queue.guild, interaction.guildId)) return S.errors.notHere;

  const verdict = await mayJoinAs(queue.guild, actor, queue, 'Storyteller');
  return verdict.ok ? true : verdict.reason;
};
