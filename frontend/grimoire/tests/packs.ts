import manifest from '../../shared/clocktower/data/icons.json';
import { clocktowerPack } from '../scripts/clocktower-pack';

/** Clocktower with no pictures but its types' glyphs: the pack most tests play. */
export const ct = clocktowerPack();

/** What stands for the picture of a name in `official`: an address that says which it is. */
export const art = (name: string): string => `data:image/webp;base64,${name}`;

/** The printing with a picture for every icon the release has, each a stand-in (`art`). */
export const official = clocktowerPack({
  variant: 'official art',
  description: 'A stand-in for the printing with the official icons.',
  icons: Object.fromEntries(
    manifest.paths.map((path) => {
      const name = path.slice(path.lastIndexOf('/') + 1).replace(/\.webp$/, '');
      return [name, art(name)];
    }),
  ),
  life: { alive: art('alive'), dead: art('dead'), spent: art('novote') },
});
