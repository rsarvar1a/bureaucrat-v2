import sharp from 'sharp';
import roles from '../../shared/clocktower/data/roles.json';
import source from './community-icons.json';

/**
 * The community's playtest icons for Blood on the Clocktower, the set most unofficial tools draw
 * with, as the pictures of the pack the site carries. They are read from the repository
 * `community-icons.json` names, at the commit it pins, drawn down to the size a token needs (the
 * originals are 539px and 36 MB between them) and handed back as `data:` addresses under the
 * names `clocktower-pack.ts` looks for: `chef`, and `chef_g` / `chef_e` for a character on the
 * side it does not start on.
 *
 * The repository keeps each character as it starts in `WEBP/`, and in `WEBP/Alternate/` the same
 * on the other side (a Traveller, who starts on neither, as `_g` and `_e`).
 *
 * Both what is downloaded and what is drawn down are kept in `.cache/` (git-ignored), so only the
 * first build, or the first after the pin moves, reaches the network. A picture the repository
 * does not have is left out and said so: its character is drawn as its type.
 */
const CACHE = new URL(`../.cache/community-icons/${source.commit}/`, import.meta.url).pathname;
const RAW = `https://raw.githubusercontent.com/${source.repository}/${source.commit}/WEBP`;
const PARALLEL = 12;

/** A name the pack knows a picture by, and where the repository keeps it. */
type Wanted = { key: string; path: string };

const aligned = (name: string, starts: 'good' | 'evil' | null): Wanted[] => [
  { key: name, path: `${name}.webp` },
  ...(starts === 'good' ? [{ key: `${name}_e`, path: `Alternate/${name}.webp` }] : []),
  ...(starts === 'evil' ? [{ key: `${name}_g`, path: `Alternate/${name}.webp` }] : []),
];
const either = (name: string): Wanted[] => [
  { key: name, path: `${name}.webp` },
  { key: `${name}_g`, path: `Alternate/${name}_g.webp` },
  { key: `${name}_e`, path: `Alternate/${name}_e.webp` },
];
const plain = (name: string): Wanted[] => [{ key: name, path: `${name}.webp` }];

const of = (team: string, name: string): Wanted[] =>
  team === 'townsfolk' || team === 'outsider'
    ? aligned(name, 'good')
    : team === 'minion' || team === 'demon'
      ? aligned(name, 'evil')
      : team === 'traveller'
        ? either(name)
        : plain(name);

const wanted: Wanted[] = [
  ...roles.flatMap((role) => of(role.team, role.id)),
  // The types' own pictures, for a character with none; the release calls them by the type.
  ...['townsfolk', 'outsider', 'minion', 'demon', 'traveller', 'fabled', 'loric'].flatMap((team) => of(team, team)),
  ...plain('custom'),
];

const small = async ({ path }: Wanted): Promise<Uint8Array | null> => {
  const kept = Bun.file(`${CACHE}${source.size}/${path}`);
  if ((await kept.exists()) && kept.size > 0) return kept.bytes();
  const original = Bun.file(`${CACHE}original/${path}`);
  let bytes = (await original.exists()) ? await original.bytes() : new Uint8Array();
  if (bytes.length === 0) {
    const response = await fetch(`${RAW}/${path}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length === 0) throw new Error(`${path}: came back empty`);
    await Bun.write(original, bytes);
  }
  const drawn = await sharp(bytes)
    .resize(source.size, source.size, { fit: 'inside' })
    .webp({ quality: 80, alphaQuality: 90, effort: 5 })
    .toBuffer();
  await Bun.write(kept, drawn);
  return drawn;
};

/** Every picture of the set, by the name the pack knows it by, with the line that credits them. */
export const communityIcons = async (): Promise<{ icons: Record<string, string>; credit: string }> => {
  const icons: Record<string, string> = {};
  const absent: string[] = [];
  const queue = [...wanted];
  const next = async (): Promise<void> => {
    for (let item = queue.pop(); item; item = queue.pop()) {
      const bytes = await small(item);
      if (bytes) icons[item.key] = `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`;
      else absent.push(item.path);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, next));
  if (absent.length > 0) console.warn(`Not in ${source.repository}: ${absent.sort().join(', ')}`);
  // In the order asked for, so the file is the same from one build to the next.
  return {
    icons: Object.fromEntries(wanted.flatMap(({ key }) => (key in icons ? [[key, icons[key]!]] : []))),
    credit: source.credit,
  };
};
