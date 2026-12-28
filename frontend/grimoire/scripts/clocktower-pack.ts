import jinxes from '../../shared/clocktower/data/jinxes.json';
import nightsheet from '../../shared/clocktower/data/nightsheet.json';
import roles from '../../shared/clocktower/data/roles.json';
import { MARKERS } from '../../shared/clocktower/night';
import { MAX_PLAYERS, MIN_PLAYERS, setupCounts } from '../../shared/clocktower/setup';
import { drawn } from './draw';
import { revivePack } from '../src/pack/revive';
import { PACK_FORMAT, PACK_VERSION, type Rulepack } from '../src/pack/types';

/**
 * Blood on the Clocktower as a rulepack, made from the release data in `clocktower/data`. There
 * are printings of it that differ only in their pictures and share one id, so a game of any is a
 * game of all:
 *
 * - **community icons** (`build-packs.ts`, with `community-icons.ts`): the playtest icons most
 *   unofficial tools draw with. This is the one the site carries.
 * - **official art** (`build-official-pack.ts`): the release's own icons and the town square's
 *   pictures. It is built on one's own machine for one's own table and is never committed, built
 *   into the site or deployed.
 * - **no pictures** (`clocktowerPack()`): every character drawn as its type, in a glyph made here.
 *   What the tests play.
 */
export type Art = {
  /** What this printing is called beside the pack's name, and what the list says of it. */
  variant: string;
  description: string;
  /** Whose the pictures are, said after the game's own notice. */
  credit?: string;
  /**
   * Every picture by its bare name, as a `data:` address: `chef` for a character or a type as it
   * starts, `chef_g` and `chef_e` for it on a side.
   */
  icons: Record<string, string>;
  /**
   * A picture that stands for each type, by type id, for a set whose own pictures of the types are
   * all one: a name among `icons`.
   */
  symbols?: Record<string, string>;
  /** The town square's three pictures, as `data:` addresses. */
  life?: { alive: string; dead: string; spent: string };
};

const NOTICE =
  'Blood on the Clocktower, its characters and their artwork are trademarks and property of The Pandemonium Institute, and are here under its Community Created Content Policy. This is an unofficial tool, not affiliated with or endorsed by The Pandemonium Institute.';

const INK = {
  good: '#1d4f8f',
  evil: '#8f1d1d',
  traveler: '#5d3a91',
  fabled: '#8a6a14',
  loric: '#3f6b2a',
  plain: '#4a3b2a',
};

// One glyph a type, drawn for this and nothing like the game's own.
const GLYPH: Record<string, string> = {
  townsfolk: 'M4 11l8-7 8 7M6 10v9h12v-9M10 19v-5h4v5',
  outsider: 'M12 21v-6M12 3l-5 7h3l-4 5h12l-4-5h3z',
  minion: 'M12 3l2 10h-4zM8 13h8M12 13v6M10.5 21h3',
  demon: 'M5 4c0 6 3 8 7 8s7-2 7-8c-1 3-3 4-4 4H9C8 8 6 7 5 4M8 15c1 3 2 4 4 5 2-1 3-2 4-5',
  traveler: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3L6.3 17.7',
  fabled: 'M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v13',
  loric: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l9-9',
  custom: 'M12 3l9 9-9 9-9-9zM12 9v4M12 16v.01',
  dusk: 'M15 4a8 8 0 1 0 5 13A7 7 0 0 1 15 4',
  dawn: 'M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M5 9l2 2M19 9l-2 2M2 20h20',
};

type Kind = {
  id: string;
  label: string;
  plural: string;
  alignment: 'good' | 'evil' | null;
  role: 'dealt' | 'seated' | 'extra';
  tone: string;
  /** What the release calls its generic icon for the type. */
  generic: string;
  aliases?: string[];
};

const KINDS: Kind[] = [
  {
    id: 'townsfolk',
    label: 'Townsfolk',
    plural: 'Townsfolk',
    alignment: 'good',
    role: 'dealt',
    tone: 'good',
    generic: 'townsfolk',
  },
  {
    id: 'outsider',
    label: 'Outsider',
    plural: 'Outsiders',
    alignment: 'good',
    role: 'dealt',
    tone: 'outsider',
    generic: 'outsider',
  },
  {
    id: 'minion',
    label: 'Minion',
    plural: 'Minions',
    alignment: 'evil',
    role: 'dealt',
    tone: 'minion',
    generic: 'minion',
  },
  { id: 'demon', label: 'Demon', plural: 'Demons', alignment: 'evil', role: 'dealt', tone: 'evil', generic: 'demon' },
  // The release data and the script tool spell it both ways.
  {
    id: 'traveler',
    label: 'Traveller',
    plural: 'Travellers',
    alignment: null,
    role: 'seated',
    tone: 'traveler',
    generic: 'traveller',
    aliases: ['traveller', 'travelers'],
  },
  {
    id: 'fabled',
    label: 'Fabled',
    plural: 'Fabled',
    alignment: null,
    role: 'extra',
    tone: 'accent',
    generic: 'fabled',
  },
  { id: 'loric', label: 'Loric', plural: 'Loric', alignment: null, role: 'extra', tone: 'accent', generic: 'loric' },
];

const EDITIONS = [
  { id: 'tb', name: 'Trouble Brewing', color: '#9b2218' },
  { id: 'bmr', name: 'Bad Moon Rising', color: '#c9661a' },
  { id: 'snv', name: 'Sects & Violets', color: '#6a3fa0' },
];

const typeOf = (team: string): string => (team === 'traveller' ? 'traveler' : team);

/** A name's pictures among `images`: the plain one and one per alignment, whichever of them there are. */
const iconsAt = (images: Record<string, string>, name: string) => {
  const byAlignment = Object.fromEntries(
    [
      ['good', `${name}_g`],
      ['evil', `${name}_e`],
    ].filter(([, key]) => key! in images),
  );
  const base = name in images ? name : undefined;
  if (!base && Object.keys(byAlignment).length === 0) return undefined;
  return { ...(base ? { base } : {}), ...(Object.keys(byAlignment).length > 0 ? { byAlignment } : {}) };
};

export const clocktowerPack = (art?: Art): Rulepack => {
  const images: Record<string, string> = {};
  if (art) Object.assign(images, art.icons);
  else {
    for (const kind of KINDS) {
      const path = GLYPH[kind.id]!;
      const own = kind.alignment ? INK[kind.alignment] : (INK[kind.id as keyof typeof INK] ?? INK.plain);
      images[kind.generic] = drawn(path, own);
      if (kind.role !== 'extra') {
        images[`${kind.generic}_g`] = drawn(path, INK.good);
        images[`${kind.generic}_e`] = drawn(path, INK.evil);
      }
    }
    images['custom'] = drawn(GLYPH['custom']!, INK.plain);
    images['custom_g'] = drawn(GLYPH['custom']!, INK.good);
    images['custom_e'] = drawn(GLYPH['custom']!, INK.evil);
  }
  // No printing's art has the two ends of a night, so they are drawn here unless it does.
  images['dusk'] ??= drawn(GLYPH['dusk']!, INK.plain);
  images['dawn'] ??= drawn(GLYPH['dawn']!, INK.plain);
  if (art?.life) {
    images['life.alive'] = art.life.alive;
    images['life.dead'] = art.life.dead;
    images['life.spent'] = art.life.spent;
  }

  const jinxed = new Map(jinxes.map((entry) => [entry.id, entry.jinx]));
  const table: Record<number, Record<string, number>> = {};
  for (let players = MIN_PLAYERS; players <= MAX_PLAYERS; players++) table[players] = { ...setupCounts(players)! };

  const raw = {
    format: PACK_FORMAT,
    version: PACK_VERSION,
    id: 'clocktower',
    name: 'Blood on the Clocktower',
    variant: art?.variant ?? 'no pictures',
    author: 'The Pandemonium Institute',
    description:
      art?.description ??
      'Every official character by name, with its ability, reminders, night order and jinxes, each drawn as its type.',
    notice: art?.credit ? `${NOTICE} ${art.credit}` : NOTICE,
    alignments: [
      { id: 'good', label: 'Good', color: '#4d9bff', tone: 'good' },
      { id: 'evil', label: 'Evil', color: '#ff4d42', tone: 'evil' },
    ],
    types: KINDS.map(({ generic, ...kind }) => {
      const symbol = art?.symbols?.[kind.id];
      return { ...kind, icons: iconsAt(images, generic), ...(symbol && symbol in images ? { symbol } : {}) };
    }),
    characters: roles.map((role) => {
      const night = {
        ...('firstNightReminder' in role && role.firstNightReminder ? { firstReminder: role.firstNightReminder } : {}),
        ...('otherNightReminder' in role && role.otherNightReminder ? { otherReminder: role.otherNightReminder } : {}),
      };
      return {
        id: role.id,
        name: role.name,
        type: typeOf(role.team),
        ability: role.ability,
        reminders: role.reminders,
        ...('remindersGlobal' in role && role.remindersGlobal ? { remindersGlobal: role.remindersGlobal } : {}),
        setup: role.setup,
        ...(Object.keys(night).length > 0 ? { night } : {}),
        // Only the official printing has a picture of each character; the other draws its type's.
        ...(art ? { icons: iconsAt(images, role.id) } : {}),
        ...(jinxed.has(role.id) ? { jinxes: jinxed.get(role.id) } : {}),
      };
    }),
    scripts: EDITIONS.map((edition) => ({
      ...edition,
      characters: roles.filter((role) => role.edition === edition.id).map((role) => role.id),
    })),
    setup: { table },
    night: {
      first: nightsheet.firstNight,
      other: nightsheet.otherNight,
      markers: Object.fromEntries(
        Object.entries(MARKERS).map(([id, marker]) => [
          id,
          {
            name: marker.name,
            first: marker.first,
            other: marker.other,
            icon: marker.emote && marker.emote in images ? marker.emote : id in images ? id : undefined,
          },
        ]),
      ),
      frame: { first: ['dusk', 'minioninfo', 'demoninfo', '*', 'dawn'], other: ['dusk', '*', 'dawn'] },
    },
    trays: {
      bluffs: { label: 'Demon bluffs', count: 3, types: ['townsfolk', 'outsider'] },
      extras: { label: 'Fabled & Loric' },
    },
    sheet: { jinxes: 'djinn', rules: 'bootlegger' },
    fallback: iconsAt(images, 'custom'),
    ...(art?.life ? { life: { alive: 'life.alive', dead: 'life.dead', spent: 'life.spent' } } : {}),
    images,
  };

  const revived = revivePack(raw);
  if (!revived.ok) throw new Error(`The Clocktower rulepack does not read: ${revived.reason}`);
  return revived.pack;
};
