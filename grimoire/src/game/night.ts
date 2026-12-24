import { nightOrder, type NightEntry } from '../pack/night';
import type { ParsedScript } from '../pack/script';
import type { Rulepack } from '../pack/types';
import type { Lookup } from './script';
import type { Game, Night } from './types';

/** The characters held at the table, those in the extras tray included: who can wake tonight. */
export const heldIds = (game: Game): string[] => [
  ...new Set([...game.seats.map((seat) => seat.character).filter((id): id is string => !!id), ...game.npcs]),
];

/** Whether there is a night to keep an order of: the pack has one, or the script brings its own. */
export const hasNight = (pack: Rulepack, script: ParsedScript): boolean =>
  !!pack.night ||
  !!script.nights ||
  script.characters.some((c) => c.night?.first !== undefined || c.night?.other !== undefined);

/**
 * The script with whatever is at the table but not on it added: an extra, a latecomer from
 * another script. They wake in the pack's order like anything else.
 */
const withGuests = (script: ParsedScript, held: string[], lookup: Lookup): ParsedScript => {
  const onScript = new Set(script.characters.map((c) => c.id));
  const guests = held.filter((id) => !onScript.has(id)).flatMap((id) => lookup(id) ?? []);
  return guests.length > 0 ? { ...script, characters: [...script.characters, ...guests] } : script;
};

// A script that numbers its own nights cannot place a guest from the pack; leave the guests out then.
const orderOf = (
  pack: Rulepack,
  script: ParsedScript,
  held: string[],
  lookup: Lookup,
  night: Night,
  inPlay: boolean,
) => {
  const only = inPlay ? held : null;
  const full = nightOrder(pack, withGuests(script, held, lookup), night, only);
  return full.ok ? full : nightOrder(pack, script, night, only);
};

/**
 * Each held character's place in tonight's order, counting only those at the table: the number
 * a token carries. Empty when there is no order to give (see `nightOrder`).
 */
export const wakeOrder = (
  pack: Rulepack,
  script: ParsedScript,
  night: Night,
  held: string[],
  lookup: Lookup,
): Map<string, number> => {
  const order = orderOf(pack, script, held, lookup, night, true);
  const places = new Map<string, number>();
  if (!order.ok) return places;
  for (const entry of order.entries) if (!entry.marker) places.set(entry.id, places.size + 1);
  return places;
};

export type SheetEntry = NightEntry;
export type NightSheet = { ok: true; entries: SheetEntry[] } | { ok: false; reason: string };

const WHY = {
  mixed:
    "This script mixes the rulepack's characters with ones of its own that carry their own night priorities, so there is no single order to give. Add firstNight and otherNight lists to its _meta.",
  unspecced: 'A character on this script acts at night but nothing says when, so the order cannot be worked out.',
};

/**
 * The sheet for one night: the whole script's, with whatever else is at the table added. Which of
 * its characters are at the table is for whoever draws it to show.
 */
export const nightSheet = (
  pack: Rulepack,
  script: ParsedScript,
  night: Night,
  held: string[],
  lookup: Lookup,
): NightSheet => {
  const order = orderOf(pack, script, held, lookup, night, false);
  if (!order.ok) return { ok: false, reason: WHY[order.reason] };
  return order;
};
