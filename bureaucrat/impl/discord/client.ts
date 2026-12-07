import { Client, GatewayIntentBits, Partials } from 'discord.js';
import { handlers } from './registry/handlers';
import { rejectOnRateLimit } from './rest/reject';

export const client = new Client({
  // GuildExpressions keeps the emote cache current, so a role emote added
  // to a server shows up without a restart. GuildMembers (privileged: switch
  // on Server Members Intent in the Developer Portal) delivers role changes,
  // and the GuildMember partial delivers them for members not yet cached. The
  // Message partial delivers the edit or deletion of a message from before a
  // restart, which a hydra's relayed words follow (`games/hydra/listen.ts`); the
  // Reaction partial does the same for a reaction on one, which a game that
  // hides its hydras' splits masks (`games/hydra/reactions.ts`).
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildExpressions,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.GuildMember, Partials.Message, Partials.Reaction],
  // Off except where a caller asks (`rest/reject.ts`): everything else waits a limit out.
  rest: { rejectOnRateLimit },
});

handlers.forEach((handler) => handler.registerTo(client));
