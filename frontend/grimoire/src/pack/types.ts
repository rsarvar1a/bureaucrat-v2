import type { JinxNote, PackNight } from '@shared/sheet/types';

// What a script sheet needs of a pack is kept with the sheet, which Feynmann draws too.
export {
  UNKNOWN,
  type Character,
  type JinxNote,
  type NightNotes,
  type PackMarker,
  type PackNight,
} from '@shared/sheet/types';

/**
 * A rulepack: one game as the grimoire needs to know it. Everything the page says about a game
 * (what its characters are, what they are called, what they look like, how many of each sit down,
 * who wakes when) is read from one of these, and nothing of any game is written into the app.
 *
 * It is one JSON file. A worked example is `scripts/example-pack.ts`; `revive.ts` says what a file must have.
 */
export const PACK_FORMAT = 'grimoire.rulepack';
export const PACK_VERSION = 1;

/**
 * One of the theme's colours, by name, so a pack's teams are drawn in whatever the user's theme
 * makes of them. The five team colours, and the accent (gold, as it comes).
 */
export const TONES = ['good', 'outsider', 'minion', 'evil', 'traveler', 'accent'] as const;
export type Tone = (typeof TONES)[number];

/** The name of a picture in `Rulepack.images`. */
export type ImageRef = string;

/** A picture, and others for when whoever holds it is of some alignment. */
export type Icons = { base?: ImageRef; byAlignment?: Record<string, ImageRef> };

/**
 * A side of the game. `color` is its own, whatever the theme: a token's rim, and the glow of its
 * name when it has won. `tone` is the theme colour its name is written in elsewhere.
 */
export type PackAlignment = { id: string; label: string; color?: string; tone?: Tone };

/**
 * What a character of a type is to the table. `dealt`: drawn from the bag, one a seat. `seated`:
 * holds a seat but is never dealt and is not counted among the players (a latecomer, a guest).
 * `extra`: holds no seat at all, and sits in a tray beside the ring.
 */
export const TYPE_ROLES = ['dealt', 'seated', 'extra'] as const;
export type TypeRole = (typeof TYPE_ROLES)[number];

/**
 * A kind of character. `alignment` is what one starts as, null for none. `icons` is drawn for a
 * character of this type that has no picture of its own. `aliases` are other spellings a script
 * file may use for the id.
 */
export type PackType = {
  id: string;
  label: string;
  plural: string;
  alignment: string | null;
  role: TypeRole;
  tone?: Tone;
  color?: string;
  icons?: Icons;
  /** A picture that stands for the type itself, where `icons` would not tell it from another type's. */
  symbol?: ImageRef;
  aliases?: string[];
};

export type PackCharacter = {
  id: string;
  name: string;
  type: string;
  ability?: string;
  /** The reminder tokens it brings, by what each says; one is listed as often as there are tokens of it. */
  reminders?: string[];
  /** Reminder tokens that are out whenever it is on the script, whether or not it is in play. */
  remindersGlobal?: string[];
  /** Whether it changes how many of each type sit down. */
  setup?: boolean;
  night?: { firstReminder?: string; otherReminder?: string };
  icons?: Icons;
  jinxes?: JinxNote[];
};

/** A ready-made list of the pack's characters to play with. `color` is its button's. */
export type PackScript = { id: string; name: string; author?: string; color?: string; characters: string[] };

/** How many of each dealt type sit down, by how many players there are. Past `max` the last row holds. */
export type PackSetup = { min: number; max: number; table: Record<string, Record<string, number>> };

/**
 * The trays beside the ring. `bluffs`: `count` places for characters of `types` that nobody
 * holds. `extras`: what the tray of the `extra` types is called. A pack without one has no such tray.
 */
export type PackTrays = {
  bluffs?: { label: string; count: number; types: string[] };
  extras?: { label: string };
};

export type Rulepack = {
  format: typeof PACK_FORMAT;
  version: typeof PACK_VERSION;
  /** What games name it by. Two packs of one id are two printings of one game: the later replaces the earlier. */
  id: string;
  name: string;
  /** Which printing this is, when there are several. */
  variant?: string;
  author?: string;
  description?: string;
  /** Whose the game is and on what terms it is here; shown in Settings while the pack is in use. */
  notice?: string;
  alignments: PackAlignment[];
  types: PackType[];
  characters: PackCharacter[];
  scripts: PackScript[];
  setup?: PackSetup;
  night?: PackNight;
  trays?: PackTrays;
  /** The characters that head the script sheet's two closing sections: every jinx, and the script's own rules. */
  sheet?: { jinxes?: string; rules?: string };
  /** The picture of a character whose type is not one of the pack's: one a script brought with it and did not place. */
  fallback?: Icons;
  /** The town square's pictures of a seat alive, dead, and dead with its vote spent. */
  life?: { alive?: ImageRef; dead?: ImageRef; spent?: ImageRef };
  /** Every picture, by name: a `data:image/…` address, or an http(s) one. */
  images: Record<string, string>;
};

/** A side, by its id in the pack. */
export type Alignment = string;
