import type { Tab } from '../../../../../engine/discord/components/tabs';
import { COOLDOWN_ACTIONS } from './recruitment';

export type ConfigTab = 'access' | 'bots' | 'recruitment' | 'stats';

export const TABS: Tab<ConfigTab>[] = [
  { key: 'access', label: 'Access' },
  { key: 'bots', label: 'Bots' },
  { key: 'recruitment', label: 'Recruitment' },
  { key: 'stats', label: 'Stats' },
];

/** What a Manager does to a bot; picking one (`bot`) is navigation. */
export const BOT_ACTIONS = [
  'bot-register',
  'bot-register-submit',
  'bot-token',
  'bot-token-confirm',
  'bot-retire',
  'bot-retire-confirm',
] as const;

/** The pane's acting keys: picking an archetype or a bot is navigation, the rest write. */
export const ACTIONS = [
  'archetype',
  'roles',
  'recruit-roles',
  'stats-ranking',
  'bot',
  ...BOT_ACTIONS,
  'bot-token-cancel',
  'bot-retire-cancel',
  ...COOLDOWN_ACTIONS,
] as const;
