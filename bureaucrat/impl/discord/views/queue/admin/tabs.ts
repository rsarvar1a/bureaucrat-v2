import type { Tab } from '../../../../../engine/discord/components/tabs';

export type AdminTab = 'settings' | 'entries';

export const TABS: Tab<AdminTab>[] = [
  { key: 'settings', label: 'Settings' },
  { key: 'entries', label: 'Entry order' },
];

export const ACTIONS = ['open-settings', 'open-entries'] as const;
