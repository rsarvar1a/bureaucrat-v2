import { Client, Events, type ClientEvents } from 'discord.js';

import onInteractionCreate from '../handlers/onInteractionCreate';
import onMessageCreate from '../handlers/onMessageCreate';
import onMessageDelete from '../handlers/onMessageDelete';
import onMessageUpdate from '../handlers/onMessageUpdate';
import onMessageReactionAdd from '../handlers/onMessageReactionAdd';
import onMessageReactionRemove from '../handlers/onMessageReactionRemove';
import onGuildMemberUpdate from '../handlers/onGuildMemberUpdate';
import onGuildRoleUpdate from '../handlers/onGuildRoleUpdate';
import onClientReady from '../handlers/onClientReady';
import onClientError from '../handlers/onClientError';
import { logger } from '../../../utilities/logger';

/**
 * Allows for the creation of top-level handlers in a declarative way.
 */
class TopLevelHandlerDefinition<E extends keyof ClientEvents> {
  constructor(
    public as: 'on' | 'once',
    public event: E,
    public handler: (...args: ClientEvents[E]) => void,
  ) {}

  registerTo(client: Client) {
    client[this.as](this.event, (...args) => {
      Promise.resolve(this.handler(...args)).catch((e) => {
        logger.error({ message: `Encountered uncaught error in ${this.event}.`, error: e });
      });
    });
  }
}

export const handlers = [
  new TopLevelHandlerDefinition('once', Events.ClientReady, onClientReady),
  new TopLevelHandlerDefinition('on', Events.Error, onClientError),
  new TopLevelHandlerDefinition('on', Events.InteractionCreate, onInteractionCreate),

  // State that changes outside the bot: view messages deleted by hand.
  new TopLevelHandlerDefinition('on', Events.MessageDelete, onMessageDelete),
  // What a head of a conjoined hydra types, which the bot says for them (`games/hydra/listen.ts`).
  new TopLevelHandlerDefinition('on', Events.MessageCreate, onMessageCreate),
  new TopLevelHandlerDefinition('on', Events.MessageUpdate, onMessageUpdate),
  // A head's reaction in a game that hides its splits (`games/hydra/reactions.ts`).
  new TopLevelHandlerDefinition('on', Events.MessageReactionAdd, onMessageReactionAdd),
  new TopLevelHandlerDefinition('on', Events.MessageReactionRemove, onMessageReactionRemove),
  // Who is a Moderator or Manager, which a playing member's channel overwrite follows.
  new TopLevelHandlerDefinition('on', Events.GuildMemberUpdate, onGuildMemberUpdate),
  new TopLevelHandlerDefinition('on', Events.GuildRoleUpdate, onGuildRoleUpdate),
] as const;
