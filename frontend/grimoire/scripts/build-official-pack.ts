import manifest from '../../shared/clocktower/data/icons.json';
import { clocktowerPack } from './clocktower-pack';

/**
 * Builds Blood on the Clocktower with its official art as one rulepack file, for your own table:
 *
 *     bun run grimoire:pack:official
 *
 * It downloads the official character icons named in the shared manifest, at the commit it pins,
 * into `private/icons/` (files already there are kept, so a second run costs nothing), reads the
 * town square's three pictures from `scripts/official/life/`, and writes
 * `private/clocktower-official.rulepack.json`. Import that file from the Script pane.
 *
 * `private/` is ignored by git and is not part of the site: the art is The Pandemonium
 * Institute's, and neither the repository nor anything deployed from it carries it.
 */
const PRIVATE = new URL('../private/', import.meta.url).pathname;
const ICONS = `${PRIVATE}icons/`;
const LIFE = new URL('./official/life/', import.meta.url).pathname;
const RAW = `https://raw.githubusercontent.com/ThePandemoniumInstitute/botc-release/${manifest.commit}`;
const PARALLEL = 16;

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

const stamp = Bun.file(`${ICONS}.commit`);
const fresh = (await stamp.exists()) && (await stamp.text()).trim() === manifest.commit;

const missing: string[] = [];
for (const path of manifest.paths) if (!fresh || !(await Bun.file(ICONS + nameOf(path)).exists())) missing.push(path);

let failed = 0;
const next = async (): Promise<void> => {
  for (let path = missing.pop(); path; path = missing.pop()) {
    const response = await fetch(`${RAW}/${path}`);
    if (!response.ok) {
      failed++;
      console.error(`${path}: ${response.status}`);
      continue;
    }
    await Bun.write(ICONS + nameOf(path), await response.arrayBuffer());
  }
};

const total = missing.length;
await Promise.all(Array.from({ length: PARALLEL }, next));
if (failed > 0) {
  console.error(`${failed} of ${total} icons failed to download.`);
  process.exit(1);
}
await Bun.write(stamp, manifest.commit);
if (total > 0) console.log(`Downloaded ${total} icons.`);

const address = async (path: string, type: string): Promise<string> =>
  `data:${type};base64,${Buffer.from(await Bun.file(path).arrayBuffer()).toString('base64')}`;

const icons: Record<string, string> = {};
for (const path of manifest.paths) {
  const name = nameOf(path);
  icons[name.replace(/\.webp$/, '')] = await address(ICONS + name, 'image/webp');
}

const pictured = async (name: string): Promise<string | null> =>
  (await Bun.file(`${LIFE}${name}.png`).exists()) ? address(`${LIFE}${name}.png`, 'image/png') : null;
const [alive, dead, spent] = await Promise.all([pictured('alive'), pictured('dead'), pictured('novote')]);
const life = alive && dead && spent ? { alive, dead, spent } : undefined;
if (!life) console.warn('No town square pictures in scripts/official/life: the pack is built without them.');

const out = `${PRIVATE}clocktower-official.rulepack.json`;
const pack = clocktowerPack({
  variant: 'official art',
  description: 'Every official character with the official icons. For your own table: not to be passed on.',
  icons,
  life,
});
await Bun.write(out, JSON.stringify(pack));
console.log(`Wrote ${out} (${Object.keys(pack.images).length} pictures). Import it from the Script pane.`);
