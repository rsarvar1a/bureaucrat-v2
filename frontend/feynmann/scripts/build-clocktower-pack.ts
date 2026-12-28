// Builds Feynmann's Clocktower rulepack with the official art, for one's own table:
//   bun run feynmann:pack:clocktower
// It is made from the grimoire's official-art pack (frontend/grimoire/private, itself built locally
// and never committed) and goes to the git-ignored frontend/feynmann/private/. It has the id of the
// pack the site carries, so importing it takes that one's place and every scenario opens with either.

import { formalPack, type Source } from './clocktower-pack';

const ROOT = new URL('../../../', import.meta.url).pathname;
const OFFICIAL = ROOT + 'frontend/grimoire/private/clocktower-official.rulepack.json',
  OUT = ROOT + 'frontend/feynmann/private/clocktower.feynmann.json';

const official = Bun.file(OFFICIAL);
if (!(await official.exists())) {
  console.error('Build the official pack first: bun run grimoire:pack:official');
  process.exit(1);
}
const { pack, summary } = await formalPack((await official.json()) as Source, {
  variant: 'official art',
  description:
    "Every official character with the formal model of its ability, drawn with the official art. For one's own table: not to be passed on.",
});
await Bun.write(OUT, JSON.stringify(pack));
console.log('Wrote ' + OUT + ': ' + summary + '. Import it from Rulepacks.');
