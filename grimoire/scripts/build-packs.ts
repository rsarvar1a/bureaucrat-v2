import { infoOf } from '../src/pack/revive';
import { clocktowerPack } from './clocktower-pack';
import { communityIcons } from './community-icons';

/**
 * Writes the rulepacks the site carries into `public/packs/`, with `index.json` listing them: a
 * pack is fetched only when someone chooses it, and the list is all the app reads before then.
 *
 * There is one: Blood on the Clocktower with the community's playtest icons (`community-icons.ts`,
 * which reaches the network the first time and its cache after). The official art is never here
 * (see `clocktower-pack.ts`).
 */
const OUT = new URL('../public/packs/', import.meta.url).pathname;

const { icons, credit } = await communityIcons();

const packs = [
  {
    file: 'clocktower.rulepack.json',
    pack: clocktowerPack({
      variant: 'community icons',
      description:
        'Every official character, with its ability, reminders, night order and jinxes, drawn with the community playtest icons.',
      credit,
      icons,
      // The set draws every type as one figure in two colours, so a well-known character stands for each.
      symbols: { townsfolk: 'empath', outsider: 'recluse', minion: 'baron', demon: 'imp' },
    }),
  },
];

for (const { file, pack } of packs) await Bun.write(OUT + file, JSON.stringify(pack));
await Bun.write(OUT + 'index.json', JSON.stringify(packs.map(({ file, pack }) => ({ ...infoOf(pack), file }))));
