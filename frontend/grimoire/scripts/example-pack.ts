import { revivePack } from '../src/pack/revive';
import { PACK_FORMAT, PACK_VERSION, type Rulepack } from '../src/pack/types';
import { drawn } from './draw';

/**
 * The worked example of how a rulepack is made. It is a small game written for this purpose and
 * belongs to nobody else: read it top to bottom beside `src/pack/types.ts`, or run
 * `bun run grimoire:pack:example` to see the same thing as the JSON file a pack is. It is not
 * part of the site: the app is built without it, and the tests play it as a second game.
 *
 * A pack says, in this order: what sides there are, what kinds of character there are, the
 * characters, the ready-made scripts, how many of each kind sit down, who wakes at night, what
 * trays lie beside the ring, and every picture it uses.
 */

/* ---- pictures ---------------------------------------------------------- */

// A pack's pictures are addresses: usually `data:` ones, so the file is whole on its own. These
// are drawn (`draw.ts`) from one line each, in the colour of whoever they are for; a pack made by
// hand would more likely carry PNG or WebP files turned into `data:` addresses.
const INK = {
  good: '#1d4f8f',
  evil: '#8f1d1d',
  drifter: '#0e6c78',
  accomplice: '#a14a12',
  visitor: '#5d3a91',
  omen: '#8a6a14',
  plain: '#4a3b2a',
};

const TYPE_ART: Record<string, string> = {
  keeper: 'M10 21l1-13h2l1 13zM9 8h6M10.5 8V5h3v3M4 5l4 1.5M20 5l-4 1.5M7 21h10',
  drifter: 'M3 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0M3 15c2-3 4-3 6 0s4 3 6 0 4-3 6 0',
  accomplice: 'M4 7c5-2 11-2 16 0-1 7-4 10-8 10S5 14 4 7M8 11h2.5M13.5 11H16',
  wrecker: 'M3 20l5-10 3 5 3-9 7 14z',
  visitor: 'M7 3h10v18H7zM14 12v.01',
  omen: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18',
};

const CHARACTER_ART: Record<string, string> = {
  lamplighter: 'M9 3h6M12 3v2M8 8h8l1 11H7zM8 8c0-2 8-2 8 0M12 12v4',
  harbourmaster: 'M12 6v15M12 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5 13c0 5 3 8 7 8s7-3 7-8M8 10h8',
  cartographer: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M15.5 8.5l-2 5-5 2 2-5z',
  bellringer: 'M6 17h12l-1.5-3v-4a4.5 4.5 0 0 0-9 0v4zM10.5 20a1.5 1.5 0 0 0 3 0M12 3v2.5',
  netmender: 'M4 6h16M4 6l8 14 8-14M8 6l4 7 4-7M6.3 10h11.4M8.6 14h6.8',
  tidewatcher: 'M3 10c3-5 15-5 18 0-3 5-15 5-18 0M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
  ferryman: 'M3 15h18l-3 5H6zM12 15V4l6 8h-6',
  salvager: 'M12 3v11a4 4 0 1 1-4-4M10 3h4',
  gossip: 'M4 5h16v10h-9l-4 4v-4H4zM8 9h8M8 12h5',
  sleepwalker: 'M15 4a8 8 0 1 0 5 13A7 7 0 0 1 15 4M4 5h4L4 9h4',
  oldsalt: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M12 2v20M2 12h20M5 5l14 14M19 5L5 19',
  smuggler: 'M4 7h16v12H4zM4 7l16 12M20 7L4 19M9 4h6v3',
  forger: 'M5 20l3-9c2-5 6-7 11-8-1 5-3 9-8 11l-3 1zM5 20l6-6M14 20h6',
  siren: 'M9 18a2.5 2.5 0 1 1-2-2.4V5l10-2v11.5a2.5 2.5 0 1 1-2-2.4V6.5l-6 1.2z',
  falselight: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z',
  riptide: 'M3 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M12 15v6M9 18l3 3 3-3',
  pedlar: 'M7 8h10l2 12H5zM9 8V6a3 3 0 0 1 6 0v2M9 13h6',
  pilgrim: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
  fog: 'M4 8h12M7 12h13M4 16h10M17 16h3',
  harvestmoon: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9 9v.01M14 13v.01M10 15v.01',
};

const MARKER_ART = {
  nightfall: 'M15 4a8 8 0 1 0 5 13A7 7 0 0 1 15 4',
  daybreak: 'M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M5 9l2 2M19 9l-2 2M2 20h20',
};

/* ---- the pack ---------------------------------------------------------- */

type Line = {
  id: string;
  name: string;
  type: string;
  ability: string;
  reminders?: string[];
  remindersGlobal?: string[];
  setup?: boolean;
  first?: string;
  other?: string;
  jinxes?: { id: string; reason: string }[];
};

// What each kind starts as, and the ink its pictures are drawn in.
const KINDS: Record<string, { side: 'good' | 'evil' | null; ink: string }> = {
  keeper: { side: 'good', ink: INK.good },
  drifter: { side: 'good', ink: INK.drifter },
  accomplice: { side: 'evil', ink: INK.accomplice },
  wrecker: { side: 'evil', ink: INK.evil },
  visitor: { side: null, ink: INK.visitor },
  omen: { side: null, ink: INK.omen },
};

const CHARACTERS: Line[] = [
  // Keepers: the good players with something to find out or someone to protect.
  {
    id: 'lamplighter',
    name: 'Lamplighter',
    type: 'keeper',
    ability: 'Each night, choose a player: you learn whether they woke tonight.',
    reminders: ['Watched'],
    first: 'The Lamplighter points to a player. Nod if that player wakes tonight, otherwise shake your head.',
    other: 'The Lamplighter points to a player. Nod if that player wakes tonight, otherwise shake your head.',
  },
  {
    id: 'harbourmaster',
    name: 'Harbourmaster',
    type: 'keeper',
    ability: 'You start knowing one player who is a Keeper.',
    reminders: ['Known'],
    first: 'Point to the player marked *KNOWN*.',
  },
  {
    id: 'cartographer',
    name: 'Cartographer',
    type: 'keeper',
    ability: 'Each night, choose two players: you learn whether they are on the same side.',
    reminders: ['Charted', 'Charted'],
    first: 'The Cartographer points to two players. Nod if they are on the same side.',
    other: 'The Cartographer points to two players. Nod if they are on the same side.',
  },
  {
    id: 'bellringer',
    name: 'Bellringer',
    type: 'keeper',
    ability: 'Once per game, during the day, ring the bell: tonight, nobody drowns.',
    reminders: ['Bell rung', 'Quiet night'],
  },
  {
    id: 'netmender',
    name: 'Net Mender',
    type: 'keeper',
    ability: 'Each night after the first, choose a player other than yourself: they cannot drown tonight.',
    reminders: ['Mended'],
    other: 'The Net Mender points to a player. Mark them *MENDED*.',
  },
  {
    id: 'tidewatcher',
    name: 'Tidewatcher',
    type: 'keeper',
    ability: 'If you drown at night, you learn who chose you.',
    reminders: ['Saw it'],
    other: 'If the Tidewatcher drowned tonight, wake them and point to whoever chose them.',
  },
  {
    id: 'ferryman',
    name: 'Ferryman',
    type: 'keeper',
    ability: 'The first time the town votes to send you away, you stay.',
    reminders: ['Stayed'],
  },
  {
    id: 'salvager',
    name: 'Salvager',
    type: 'keeper',
    ability: 'Once per game, at night, choose a drowned player: you learn their character.',
    reminders: ['Salvaged', 'No ability'],
    other: "The Salvager may point to a drowned player. Show them that player's character token.",
    // A jinx: what happens when two characters that pull against each other share a script.
    jinxes: [{ id: 'smuggler', reason: 'If the Salvager is muddled, they are shown a character that is not in play.' }],
  },

  // Drifters: on the good side, but their abilities get in its way.
  {
    id: 'gossip',
    name: 'Gossip',
    type: 'drifter',
    ability: 'Each day, you must publicly accuse a player of being a Wrecker. If you do not, you might drown tonight.',
    reminders: ['Kept quiet'],
    other: 'If the Gossip is marked *KEPT QUIET*, you may have them drown tonight.',
  },
  {
    id: 'sleepwalker',
    name: 'Sleepwalker',
    type: 'drifter',
    ability: 'You might be woken at night for no reason at all.',
    first: 'You may wake the Sleepwalker, then put them back to sleep.',
    other: 'You may wake the Sleepwalker, then put them back to sleep.',
  },
  {
    id: 'oldsalt',
    name: 'Old Salt',
    type: 'drifter',
    ability: 'If the town sends you away, nobody may be sent away tomorrow.',
    reminders: ['Becalmed'],
  },

  // Accomplices: the Wrecker's helpers.
  {
    id: 'smuggler',
    name: 'Smuggler',
    type: 'accomplice',
    ability: 'Each night, choose a player: they are muddled until dusk, and what they learn may be wrong.',
    reminders: ['Muddled'],
    first: 'The Smuggler points to a player. Mark them *MUDDLED*.',
    other: 'The Smuggler points to a player. Mark them *MUDDLED*.',
  },
  {
    id: 'forger',
    name: 'Forger',
    type: 'accomplice',
    // Square brackets are the part that changes the setup; `setup` marks the token.
    ability: 'You start knowing which Drifters are in play. [+1 Drifter]',
    setup: true,
    first: 'Show the Forger the token of each Drifter in play.',
  },
  {
    id: 'siren',
    name: 'Siren',
    type: 'accomplice',
    ability: 'Each night, choose a player: tomorrow they must vote whenever a vote is held.',
    reminders: ['Charmed'],
    first: 'The Siren points to a player. Mark them *CHARMED*.',
    other: 'The Siren points to a player. Mark them *CHARMED*.',
  },

  // Wreckers: find this one and the game is won.
  {
    id: 'falselight',
    name: 'False Light',
    type: 'wrecker',
    ability: 'Each night after the first, choose a player: they drown.',
    reminders: ['Drowned'],
    other: 'The False Light points to a player. They drown: mark them *DROWNED*.',
  },
  {
    id: 'riptide',
    name: 'Riptide',
    type: 'wrecker',
    ability: 'Each night after the first, choose two players sitting side by side: one of them drowns.',
    reminders: ['Drowned', 'Chosen'],
    other: 'The Riptide points to two neighbours. Choose one to drown: mark them *DROWNED*.',
  },

  // Visitors: they hold a seat, but are not dealt from the bag and belong to neither side until told.
  {
    id: 'pedlar',
    name: 'Pedlar',
    type: 'visitor',
    ability: 'Once per game, during the day, give a living player a second vote for today.',
    reminders: ['Second vote'],
  },
  {
    id: 'pilgrim',
    name: 'Pilgrim',
    type: 'visitor',
    ability: 'You cannot drown at night.',
  },

  // Omens: nobody holds these. They change the game for everyone and lie in a tray beside the ring.
  {
    id: 'fog',
    name: 'Fog',
    type: 'omen',
    ability: 'On the first day, nobody is sent away.',
    remindersGlobal: ['Fog lifted'],
  },
  {
    id: 'harvestmoon',
    name: 'Harvest Moon',
    type: 'omen',
    ability: "Each player's first vote of the game counts twice.",
  },
];

const images: Record<string, string> = {};
for (const [type, path] of Object.entries(TYPE_ART)) images[`type.${type}`] = drawn(path, KINDS[type]!.ink);
for (const [marker, path] of Object.entries(MARKER_ART)) images[`marker.${marker}`] = drawn(path, INK.plain);
for (const line of CHARACTERS) {
  const path = CHARACTER_ART[line.id]!;
  const kind = KINDS[line.type]!;
  images[line.id] = drawn(path, kind.ink);
  // A second picture for when the seat is the other side's; a Visitor, who starts as neither, has one for each.
  if (kind.side !== 'good') images[`${line.id}.good`] = drawn(path, INK.good);
  if (kind.side !== 'evil') images[`${line.id}.evil`] = drawn(path, INK.evil);
}

const byAlignment = (id: string): Record<string, string> =>
  Object.fromEntries(
    ['good', 'evil'].filter((side) => `${id}.${side}` in images).map((side) => [side, `${id}.${side}`]),
  );

const all = CHARACTERS.map((line) => line.id);
const first = ['lamplighter', 'harbourmaster', 'cartographer', 'bellringer', 'netmender', 'tidewatcher', 'ferryman'];

const RAW = {
  format: PACK_FORMAT,
  version: PACK_VERSION,
  id: 'harbour-lights',
  name: 'Harbour Lights',
  variant: 'example',
  author: 'The grimoire',
  description:
    'A small game of keepers and wreckers that comes with the grimoire: something to try it with, and an example of a rulepack to copy from.',
  notice: 'Harbour Lights was written for this grimoire as an example. Copy it, change it, make your own.',

  // The sides. `color` is the rim of a token of that side; `tone` is which of the theme's colours its name is written in.
  alignments: [
    { id: 'good', label: 'Good', color: '#4d9bff', tone: 'good' },
    { id: 'evil', label: 'Evil', color: '#ff4d42', tone: 'evil' },
  ],

  // The kinds of character, in the order they are listed everywhere. `role` is what one is to
  // the table: dealt from the bag, seated without being dealt, or an extra that holds no seat.
  types: [
    { id: 'keeper', label: 'Keeper', plural: 'Keepers', alignment: 'good', role: 'dealt', tone: 'good' },
    { id: 'drifter', label: 'Drifter', plural: 'Drifters', alignment: 'good', role: 'dealt', tone: 'outsider' },
    { id: 'accomplice', label: 'Accomplice', plural: 'Accomplices', alignment: 'evil', role: 'dealt', tone: 'minion' },
    { id: 'wrecker', label: 'Wrecker', plural: 'Wreckers', alignment: 'evil', role: 'dealt', tone: 'evil' },
    { id: 'visitor', label: 'Visitor', plural: 'Visitors', alignment: null, role: 'seated', tone: 'traveler' },
    { id: 'omen', label: 'Omen', plural: 'Omens', alignment: null, role: 'extra', tone: 'accent' },
  ].map((type) => ({ ...type, icons: { base: `type.${type.id}` } })),

  characters: CHARACTERS.map(({ first: firstReminder, other: otherReminder, ...line }) => ({
    ...line,
    ...(firstReminder || otherReminder ? { night: { firstReminder, otherReminder } } : {}),
    icons: { base: line.id, byAlignment: byAlignment(line.id) },
  })),

  // Ready-made lists to play with. Any other list is a script file, loaded in the Script pane.
  scripts: [
    {
      id: 'first-voyage',
      name: 'First Voyage',
      color: '#2f6f8f',
      characters: [...first, 'gossip', 'sleepwalker', 'smuggler', 'forger', 'falselight', 'pedlar'],
    },
    { id: 'deep-water', name: 'Deep Water', color: '#3d3f8f', characters: all },
  ],

  // How many of each dealt kind sit down, by the number of players.
  setup: {
    table: {
      5: { keeper: 3, drifter: 0, accomplice: 1, wrecker: 1 },
      6: { keeper: 3, drifter: 1, accomplice: 1, wrecker: 1 },
      7: { keeper: 4, drifter: 1, accomplice: 1, wrecker: 1 },
      8: { keeper: 5, drifter: 1, accomplice: 1, wrecker: 1 },
      9: { keeper: 5, drifter: 1, accomplice: 2, wrecker: 1 },
      10: { keeper: 6, drifter: 1, accomplice: 2, wrecker: 1 },
    },
  },

  // Who wakes, in order, on the first night and on every other. A marker is a step that is nobody's.
  night: {
    first: [
      'nightfall',
      'conspire',
      'forger',
      'smuggler',
      'siren',
      'harbourmaster',
      'lamplighter',
      'cartographer',
      'sleepwalker',
      'daybreak',
    ],
    other: [
      'nightfall',
      'smuggler',
      'siren',
      'netmender',
      'falselight',
      'riptide',
      'gossip',
      'tidewatcher',
      'salvager',
      'lamplighter',
      'cartographer',
      'sleepwalker',
      'daybreak',
    ],
    markers: {
      nightfall: {
        name: 'Nightfall',
        icon: 'marker.nightfall',
        first: 'Ask everyone to close their eyes.',
        other: 'Ask everyone to close their eyes.',
      },
      conspire: {
        name: 'The wreckers meet',
        icon: 'type.wrecker',
        first:
          'Wake the Wrecker and the Accomplices together so that they know each other. Show the Wrecker the characters in the Safe claims tray.',
        other: null,
      },
      daybreak: {
        name: 'Daybreak',
        icon: 'marker.daybreak',
        first: 'Ask everyone to open their eyes.',
        other: 'Ask everyone to open their eyes, and say who drowned.',
      },
    },
    // What stands round a script that numbers its own characters: `*` is where they go.
    frame: { first: ['nightfall', 'conspire', '*', 'daybreak'], other: ['nightfall', '*', 'daybreak'] },
  },

  // The trays beside the ring: three good characters nobody holds, for the Wrecker to claim to be;
  // and the Omens, which a tray is made for because their type is an `extra`.
  trays: {
    bluffs: { label: 'Safe claims', count: 3, types: ['keeper', 'drifter'] },
    extras: { label: 'Omens' },
  },

  images,
};

const revived = revivePack(RAW);
if (!revived.ok) throw new Error(`The example rulepack does not read: ${revived.reason}`);

/** The example pack, read the way any pack is. */
export const EXAMPLE: Rulepack = revived.pack;
