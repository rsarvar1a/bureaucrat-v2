import type { Tab } from '../../../../../engine/discord/components/tabs';

export type AdminTab = 'settings' | 'entries' | 'cards';

export const TABS: Tab<AdminTab>[] = [
  { key: 'settings', label: 'Settings' },
  { key: 'entries', label: 'Entry order' },
  { key: 'cards', label: 'Card order' },
];

export const ACTIONS = [
  'open-settings',
  'open-entries',
  'channel',
  'select',
  'move',
  'swap',
  'cancel',
  'move-to',
  'swap-with',
  'reset',
  'apply',
] as const;
