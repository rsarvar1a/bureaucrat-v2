import { readdir } from 'node:fs/promises';

/**
 * Builds Blood on the Clocktower with the formal ability texts of `docs/causal/almanac`, for
 * trying the formalism at a table:
 *
 *     bun run grimoire:pack:formal
 *
 * It takes the official-art pack already built into `private/` (`bun run grimoire:pack:official`),
 * swaps each character's ability for the `ability` of its almanac entry, and writes
 * `private/clocktower-formal.rulepack.json` under the variant "formal", so it is kept beside the
 * official printing and not in place of it. Import that file from the Script pane.
 *
 * Like everything in `private/`, it carries the official art and is never committed or deployed.
 */
const PRIVATE = new URL('../private/', import.meta.url).pathname;
const ALMANAC = new URL('../../../docs/causal/almanac/', import.meta.url).pathname;

type Entry = { id: string; ability: string; file: string };

/** The front matter of an entry: `key: value` lines between the two rules at its head. */
const frontMatter = (text: string): Record<string, string> => {
  const end = text.startsWith('---\n') ? text.indexOf('\n---', 4) : -1;
  if (end < 0) return {};
  const found: Record<string, string> = {};
  for (const line of text.slice(4, end).split('\n')) {
    const colon = line.indexOf(':');
    if (colon > 0) found[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return found;
};

const unquoted = (value: string): string => value.replace(/^"/, '').replace(/"$/, '').trim();

const entries: Entry[] = [];
const faults: string[] = [];
for (const type of await readdir(ALMANAC, { withFileTypes: true })) {
  if (!type.isDirectory() || type.name.startsWith('_')) continue;
  for (const name of await readdir(ALMANAC + type.name)) {
    if (!name.endsWith('.md')) continue;
    const file = `${type.name}/${name}`;
    const front = frontMatter(await Bun.file(ALMANAC + file).text());
    const id = front['id'];
    const ability = unquoted(front['ability'] ?? '');
    if (!id || !ability) faults.push(`${file}: no id or ability in its front matter`);
    else if (id !== name.replace(/\.md$/, '')) faults.push(`${file}: its id is ${id}`);
    else entries.push({ id, ability, file });
  }
}

const source = Bun.file(`${PRIVATE}clocktower-official.rulepack.json`);
if (!(await source.exists())) {
  console.error('No private/clocktower-official.rulepack.json: run `bun run grimoire:pack:official` first.');
  process.exit(1);
}
const pack = (await source.json()) as {
  variant?: string;
  description?: string;
  characters: { id: string; name: string; ability?: string }[];
};

const formal = new Map(entries.map((entry) => [entry.id, entry]));
const known = new Set(pack.characters.map((character) => character.id));
for (const entry of entries)
  if (!known.has(entry.id)) faults.push(`${entry.file}: the pack has no character ${entry.id}`);

let rewritten = 0;
const left: string[] = [];
for (const character of pack.characters) {
  const entry = formal.get(character.id);
  if (!entry) {
    left.push(character.name);
    continue;
  }
  character.ability = entry.ability;
  rewritten += 1;
}
pack.variant = 'formal';
pack.description =
  'Every official character with its ability reworded for the formal theory in docs/causal. For your own table: not to be passed on.';

const out = `${PRIVATE}clocktower-formal.rulepack.json`;
await Bun.write(out, JSON.stringify(pack));
for (const fault of faults) console.warn(fault);
if (left.length > 0) console.warn(`Left with the official ability (${left.length}): ${left.join(', ')}`);
console.log(
  `Wrote ${out}: ${rewritten} of ${pack.characters.length} abilities are formal. Import it from the Script pane.`,
);
