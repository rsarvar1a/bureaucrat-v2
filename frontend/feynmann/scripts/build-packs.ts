// Writes the rulepacks the site carries into public/packs/, with index.json listing them: a pack is
// fetched only when someone chooses it, and the list is all the app reads before then.
//
// There is one: Blood on the Clocktower with the formal model of its abilities, drawn with the
// community's playtest icons. It is made from the pack the grimoire's own build leaves in its
// public/packs/ (`bun run --cwd frontend/grimoire packs`, which this workspace's `packs` script runs
// first). The official art is never here (see build-clocktower-pack.ts).

import { infoOf } from '../src/pack/types';
import { formalPack, type Source } from './clocktower-pack';

const ROOT = new URL('../../../', import.meta.url).pathname;
const COMMUNITY = ROOT + 'frontend/grimoire/public/packs/clocktower.rulepack.json',
  OUT = ROOT + 'frontend/feynmann/public/packs/';

const community = Bun.file(COMMUNITY);
if (!(await community.exists())) {
  console.error("Build the grimoire's packs first: bun run --cwd frontend/grimoire packs");
  process.exit(1);
}
const { pack, summary } = await formalPack((await community.json()) as Source, {
  variant: 'community icons',
  description:
    'Every official character with the formal model of its ability, drawn with the community playtest icons.',
});
const file = 'clocktower.feynmann.json';
await Bun.write(OUT + file, JSON.stringify(pack));
await Bun.write(OUT + 'index.json', JSON.stringify([{ ...infoOf(pack), file }]));
console.log('Wrote ' + OUT + file + ': ' + summary + '.');
