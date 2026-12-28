import { saveFile, type Kind } from '@shared/library/save';

/**
 * Saving a file asks where (`saveFile`, shared with Feynmann): these are the kinds of file the
 * grimoire writes.
 */
export { saveFile, type Kind };

export const KINDS = {
  games: { description: 'Grimoire games', type: 'application/json', extension: '.json' },
  state: { description: 'Grimoire gamestate', type: 'text/plain', extension: '.grimoire' },
  rulepack: { description: 'Grimoire rulepack', type: 'application/json', extension: '.json' },
  theme: { description: 'Grimoire theme', type: 'application/json', extension: '.json' },
  picture: { description: 'Picture', type: 'image/png', extension: '.png' },
} satisfies Record<string, Kind>;
