/**
 * What a script sheet and a night order need to know of a game, and no more. Both sites keep a
 * rulepack of their own format; each is, among other things, one of these, so the sheet is worked
 * out and drawn once (the grimoire's `Rulepack` and Feynmann's both satisfy `SheetPack` as they are).
 *
 * This folder imports nothing of either site, the bot or `clocktower/`.
 */

/** A pair of characters and what happens when both are in one script. */
export type JinxNote = { id: string; reason: string };

/** What a script entry says a character does at night: a place in the order and a reminder, per night. */
export type NightNotes = { first?: number; other?: number; firstReminder?: string; otherReminder?: string };

/** A step of the night that is nobody's: what is read out, per night (null: not on that night). `icon` names a picture in `images`. */
export type PackMarker = { name: string; icon?: string; first: string | null; other: string | null };

/**
 * The night. `first` and `other` are every character that wakes and every marker, in order.
 * `frame` is what stands round a script that numbers its own characters instead: its markers,
 * with `*` where the numbered characters go.
 */
export type PackNight = {
  first: string[];
  other: string[];
  markers: Record<string, PackMarker>;
  frame?: { first: string[]; other: string[] };
};

/** A kind of character. `aliases` are other spellings a script file may use for the id. */
export type SheetType = { id: string; label: string; plural?: string; aliases?: string[] };

export type SheetPackCharacter = {
  id: string;
  name: string;
  type: string;
  ability?: string;
  night?: { firstReminder?: string; otherReminder?: string };
  jinxes?: JinxNote[];
};

export type SheetPack = {
  types: SheetType[];
  characters: SheetPackCharacter[];
  night?: PackNight;
  /** The characters that head the script sheet's two closing sections: every jinx, and the script's own rules. */
  sheet?: { jinxes?: string; rules?: string };
  /** Every picture, by name, as an address. */
  images: Record<string, string>;
};

/** The team of a character whose type the pack does not have. */
export const UNKNOWN = 'unknown';

/**
 * A character as a script has it. `team` is the id of its type in the pack (or `UNKNOWN`).
 * `night` and everything after it are what the script's entry says of it, which is how a
 * character the pack does not have is described at all; one the pack has leaves them out and
 * the pack answers. `image` is one picture or several, as addresses: the usual one and the other
 * alignment's, or for a type that holds a seat undealt the unaligned one and then each alignment's.
 */
export type Character = {
  id: string;
  name: string;
  team: string;
  night?: NightNotes;
  ability?: string;
  reminders?: string[];
  remindersGlobal?: string[];
  image?: string[];
  setup?: boolean;
  jinxes?: JinxNote[];
};

/** An explicit order per night, by character id: the shape of a script's `_meta.firstNight`/`otherNight`. */
export type NightsJson = { firstNight: string[] | null; otherNight: string[] | null };

/**
 * `nights` is the order `_meta` gives, when it gives one; `rules` is the script's own rules, as
 * `_meta` states them, in its order.
 */
export type ParsedScript = {
  name: string | null;
  author: string | null;
  characters: Character[];
  nights: NightsJson | null;
  rules?: string[];
};
