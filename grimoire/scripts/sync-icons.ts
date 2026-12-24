import manifest from '../../clocktower/data/icons.json';

/**
 * Downloads the official character icons named in the shared manifest, at the commit it pins,
 * into `public/icons/` under their bare file names (`imp_e.webp`). Files already there are
 * kept, so this costs nothing on a second run; it asks GitHub's API for nothing, only raw files.
 */
const OUT = new URL('../public/icons/', import.meta.url).pathname;
const RAW = `https://raw.githubusercontent.com/ThePandemoniumInstitute/botc-release/${manifest.commit}`;
const PARALLEL = 16;

const stamp = Bun.file(`${OUT}.commit`);
const fresh = (await stamp.exists()) && (await stamp.text()).trim() === manifest.commit;

const missing: string[] = [];
for (const path of manifest.paths) {
  const name = path.slice(path.lastIndexOf('/') + 1);
  if (!fresh || !(await Bun.file(OUT + name).exists())) missing.push(path);
}

let failed = 0;
const next = async (): Promise<void> => {
  for (let path = missing.pop(); path; path = missing.pop()) {
    const response = await fetch(`${RAW}/${path}`);
    if (!response.ok) {
      failed++;
      console.error(`${path}: ${response.status}`);
      continue;
    }
    await Bun.write(OUT + path.slice(path.lastIndexOf('/') + 1), await response.arrayBuffer());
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
