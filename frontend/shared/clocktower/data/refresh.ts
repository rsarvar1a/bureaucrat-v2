/**
 * Pulls the official data from The Pandemonium Institute's release repository at the head of its
 * main branch and pins the icon manifest to that commit. Run from the repository root:
 *
 *   bun frontend/shared/clocktower/data/refresh.ts
 */
const REPO = 'ThePandemoniumInstitute/botc-release';
const HERE = import.meta.dir;
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'clocktower-data' };

const github = async <T>(path: string): Promise<T> => {
  const response = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { headers });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}.`);
  return (await response.json()) as T;
};

const { sha } = await github<{ sha: string }>('commits/main');
const tree = await github<{ tree: { path: string; type: string }[] }>(`git/trees/${sha}?recursive=1`);

for (const name of ['roles', 'nightsheet', 'jinxes']) {
  const response = await fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/resources/data/${name}.json`);
  if (!response.ok) throw new Error(`${name}.json: ${response.status}`);
  await Bun.write(`${HERE}/${name}.json`, JSON.stringify(await response.json(), null, 2) + '\n');
}

const paths = tree.tree
  .filter((entry) => entry.type === 'blob' && /^resources\/characters\/.+\.webp$/.test(entry.path))
  .map((entry) => entry.path);
await Bun.write(`${HERE}/icons.json`, JSON.stringify({ commit: sha, paths }, null, 2) + '\n');

console.log(`Pinned ${REPO} at ${sha}: ${paths.length} icons.`);
