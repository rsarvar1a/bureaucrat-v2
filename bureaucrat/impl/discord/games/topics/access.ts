import type { ViewGuard } from '../../../../engine/discord/views/types';
import { getOrCreateGuildSettings } from '../../../../drizzle/guild-settings';
import { Permissions } from '../../../acl/permissions';
import { accessAllows, actorOf, type Actor } from '../../access';
import { mayAnnotate } from './rules';
import { S } from '../../../../strings';

/**
 * Whether this member may take part in topics in this server (`/topics manage`
 * says who). The Manager question is asked only when roles are set, so the
 * open case costs one read.
 */
export const annotates = async (guild: bigint, actor: Actor): Promise<boolean> => {
  const { annotatorRoles } = await getOrCreateGuildSettings(guild);
  if (annotatorRoles.length === 0) return true;
  const manager = (await accessAllows(guild, actor, Permissions.Server.Manage)).ok;
  return mayAnnotate(annotatorRoles, actor.roles, manager);
};

/** The same, as a guard on the keys of a topic's views that change something. */
export const annotator: ViewGuard = async (interaction) => {
  const actor = actorOf(interaction);
  if (actor === null) return S.errors.guildOnly;
  return (await annotates(BigInt(interaction.guildId!), actor)) ? true : S.errors.notAnnotator;
};
