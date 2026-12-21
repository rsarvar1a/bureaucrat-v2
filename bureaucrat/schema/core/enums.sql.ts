import { core } from './.schema.sql';

export const Role = core.enum('Role', ['Player', 'Storyteller', 'Kibitzer', 'Backpacker']);

export const GameState = core.enum('GameState', ['signups', 'running', 'completed']);

export const PlayerState = core.enum('PlayerState', ['alive', 'dead', 'spent']);

export const Alignment = core.enum('Alignment', ['good', 'evil']);

export const WhisperState = core.enum('WhisperState', ['pending', 'accepted', 'declined', 'ended']);

export const Phase = core.enum('Phase', ['night', 'day']);

export const WhisperMode = core.enum('WhisperMode', ['sync', 'async', 'hybrid']);

export const SignupMode = core.enum('SignupMode', ['open', 'applications', 'closed']);

/** Where a queue's entry cards live: one thread under its card, or a channel of its own (`views/queue/thread.ts`). */
export const QueueMode = core.enum('QueueMode', ['threads', 'channel']);

/** Whether a hydra's heads speak as themselves, or the bot speaks for the seat under its name (`games/hydra/relay.ts`). */
export const HydraVoice = core.enum('HydraVoice', ['separable', 'conjoined']);

/** In a conjoined game: a head's message is replaced where it was typed, or heads speak only from their own thread. */
export const HydraRelay = core.enum('HydraRelay', ['in-place', 'den']);

/** `booth` is a hydra's side of a whisper whose two sides may not see each other's members (`whispers/booths.ts`). */
export const ProxyVia = core.enum('ProxyVia', ['say', 'in-place', 'den', 'booth', 'api']);

/** Who may act for a hydra's seat (nominate, vote, whisper): any of its heads, or its lead alone. */
export const HydraAuthority = core.enum('HydraAuthority', ['any', 'lead']);

/** Whether the town is shown which members make up each hydra. Hidden, the bot never says. */
export const HydraSplits = core.enum('HydraSplits', ['known', 'hidden']);

/** Whether a seat's public messages are capped per phase: counted and warned about, or removed past the cap. */
export const PostCapMode = core.enum('PostCapMode', ['off', 'soft', 'hard']);

export const NominationKind = core.enum('NominationKind', ['execution', 'exile', 'storyteller']);

export const ExportState = core.enum('ExportState', ['reading', 'read', 'copying', 'copied', 'failed']);

export const ExportChannelKind = core.enum('ExportChannelKind', ['channel', 'public', 'private']);

export const ThreadType = core.enum('ThreadType', [
  'storyteller',
  'kibitz',
  'public',
  'ST thread',
  'whisper',
  'config',
  'reveal',
  'reactions',
  'booth',
  'den',
  'town',
]);

/** How an annotation was made: a message in the topic's thread, or Add to Topic on a message of the game. */
export const AnnotationVia = core.enum('AnnotationVia', ['message', 'menu']);

/** How an annotation points at a message of the game. */
export const CitationHow = core.enum('CitationHow', ['forward', 'link', 'reply', 'menu']);
