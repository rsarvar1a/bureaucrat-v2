import { MARKERS, nightOrder, type NightEntry } from '@clocktower/night';
import type { ParsedScript } from '@clocktower/parse';
import type { Lookup } from './script';
import type { Game, Night } from './types';

/** The characters held at the table, Fabled and Loric included: who can wake tonight. */
export const heldIds = (game: Game): string[] => [
  ...new Set([...game.seats.map((seat) => seat.character).filter((id): id is string => !!id), ...game.npcs]),
];

/**
 * The script with whatever is at the table but not on it added: a Fabled, a Loric, a Traveller
 * from another edition. They wake in the official order like anything else.
 */
const withGuests = (script: ParsedScript, held: string[], lookup: Lookup): ParsedScript => {
  const onScript = new Set(script.characters.map((c) => c.id));
  const guests = held.filter((id) => !onScript.has(id)).flatMap((id) => lookup(id) ?? []);
  return guests.length > 0 ? { ...script, characters: [...script.characters, ...guests] } : script;
};

// A homebrew script that numbers its own nights cannot place an official guest; leave the guests out then.
const orderOf = (script: ParsedScript, held: string[], lookup: Lookup, night: Night, inPlay: boolean) => {
  const scope = inPlay ? 'inplay' : 'all';
  const roles = { trueRoles: held, apparentRoles: [] };
  const full = nightOrder(withGuests(script, held, lookup), null, night, scope, roles);
  return full.ok ? full : nightOrder(script, null, night, scope, roles);
};

/**
 * Each held character's place in tonight's order, counting only those at the table: the number
 * a token carries. Empty when the script has no order to give (see `nightOrder`).
 */
export const wakeOrder = (script: ParsedScript, night: Night, held: string[], lookup: Lookup): Map<string, number> => {
  const order = orderOf(script, held, lookup, night, true);
  const places = new Map<string, number>();
  if (!order.ok) return places;
  for (const entry of order.entries) if (!(entry.id in MARKERS)) places.set(entry.id, places.size + 1);
  return places;
};

export type SheetEntry = NightEntry & { marker: boolean };
export type NightSheet = { ok: true; entries: SheetEntry[] } | { ok: false; reason: string };

const WHY = {
  mixed:
    'This script mixes official characters with homebrew ones that carry their own night priorities, so there is no single order to give. Add firstNight and otherNight lists to its _meta.',
  unspecced:
    'A homebrew character on this script acts at night but has no night priority, so the order cannot be worked out.',
};

/**
 * The sheet for one night: the whole script's, with whatever else is at the table added. Which of
 * its characters are at the table is for whoever draws it to show.
 */
export const nightSheet = (script: ParsedScript, night: Night, held: string[], lookup: Lookup): NightSheet => {
  const order = orderOf(script, held, lookup, night, false);
  if (!order.ok) return { ok: false, reason: WHY[order.reason] };
  return { ok: true, entries: order.entries.map((entry) => ({ ...entry, marker: entry.id in MARKERS })) };
};
