// A Feynmann rulepack: the characters a scenario may use, what their abilities do to the state,
// their almanac text and their pictures. One JSON file; its own format, not the grimoire's.

import type { JinxNote, PackNight } from '@shared/sheet/types';
import type { Binding, Until } from '../engine/types';
import {
  reviveDelegates,
  reviveJinxes,
  reviveParts,
  reviveWins,
  type Delegate,
  type Jinx,
  type Part,
  type Win,
} from './ability';

export type Effect =
  /** A droison field from the acting instance. */
  | { do: 'droison'; on: 'chosen' | 'self' | 'holdersOfChosen'; until?: Until | null }
  /** The holder gains the chosen character's ability. Made while not functional, it leaves a phantom. */
  | { do: 'gain'; binding: Binding }
  /** A standing grant of the chosen character's ability (theory P5): owed until the granter functions. */
  | { do: 'grant'; to: 'self' | { type: string }; binding: Binding; ignoresOwnDroison?: boolean }
  | { do: 'kill'; on: 'chosen' };

export type Action = {
  id: string;
  label: string;
  once?: boolean;
  choose: 'player' | 'character' | 'none';
  effects: Effect[];
};
/**
 * What a trigger's place on the night sheet is: a reminder. Nothing happens there (P11); a pack that
 * says "follow-up" is an older one, and is read as a reminder.
 */
export type NightEntryKind = 'reminder';
const ENTRY_KINDS = ['reminder', 'follow-up'];
export type Character = {
  id: string;
  name: string;
  type: string;
  /** The ability as the game prints it, reworded by hand only where a ruling changed it. What a person reads. */
  ability: string;
  /** The same ability spelt out for ruling from: who chooses, when, how long. Background for the assistant. */
  formal?: string;
  almanac?: string;
  icon?: string;
  worksWhenDead?: boolean;
  /** The ability works though its holder is droisoned: "even if drunk or poisoned" (the Ogre). */
  ignoresOwnDroison?: boolean;
  actions?: Action[];
  /**
   * What the ability does, in the vocabulary of `ability.ts`: when each part of it comes up, what is
   * chosen, and what follows. The engine runs these inside a step (`engine/step.ts`).
   */
  parts?: Part[];
  /**
   * The delegates of a compound ability (theory A13): each an ability of its own that the holder also
   * has, made only if this one works when it is made, and not stopped by its holder's droison.
   */
  delegates?: Delegate[];
  /**
   * What the ability fires on, in words, when it acts at an event (a death, a nomination) and not at
   * its place on the night sheet. One without this is called at its place, and judged there.
   */
  trigger?: string;
  /** For a trigger that has a place on the night sheet: a check that it was done, or its carrying out. */
  nightEntry?: NightEntryKind;
  /** What the Storyteller does for it on each night's sheet. */
  night?: { firstReminder?: string; otherReminder?: string };
  jinxes?: JinxNote[];
};
/** A tone is one of the theme's team colours; a colour is used when the type claims none. */
export type Tone = 'good' | 'outsider' | 'minion' | 'evil' | 'traveler';
/** `plural` heads the type's section of a script sheet; `aliases` are other spellings a script file may use. */
export type PackType = {
  id: string;
  label: string;
  plural?: string;
  aliases?: string[];
  alignment: string | null;
  tone?: Tone;
  color?: string;
  /** Its characters are the Storyteller's to hold (theory A14): no player is one, and one is put on the table as it is. */
  storyteller?: boolean;
};
/** A ready-made list of the pack's characters. */
export type PackScript = { id: string; name: string; author?: string; characters: string[] };
/** A part of the rules the pack was built with, as text: what the assistant rules from. */
export type PackDoc = { title: string; text: string };
export type Rulepack = {
  format: 'feynmann.rulepack';
  version: 1;
  id: string;
  name: string;
  /** Which printing of the pack this is: the same game, drawn or worded another way. */
  variant?: string;
  author?: string;
  description?: string;
  /** Which build of this printing it is: a pack kept in a browser is behind the site's when theirs differ. */
  revision?: string;
  notice?: string;
  /** The rules of the game beyond the ability texts: rulings, axioms, how the night is read. */
  theory?: PackDoc[];
  types: PackType[];
  characters: Character[];
  scripts?: PackScript[];
  /** Who wakes when, in the shape the shared script sheet reads (`shared/sheet`). */
  night?: PackNight;
  /** The characters that head the sheet's jinx and rules sections. */
  sheet?: { jinxes?: string; rules?: string };
  /** How the game ends, read when a step ends. */
  wins?: Win[];
  /** The jinxes the engine acts on (theory J): their words are with their characters (`Character.jinxes`). */
  jinxes?: Jinx[];
  /** key to a data: or https: URL */
  images: Record<string, string>;
};

/** What a list of rulepacks says of one, without the pack itself being read. */
export type PackInfo = {
  id: string;
  name: string;
  variant?: string;
  author?: string;
  description?: string;
  revision?: string;
  characters: number;
  scripts: { id: string; name: string }[];
};
export const infoOf = (pack: Rulepack): PackInfo => ({
  id: pack.id,
  name: pack.name,
  variant: pack.variant,
  author: pack.author,
  description: pack.description,
  revision: pack.revision,
  characters: pack.characters.length,
  scripts: (pack.scripts ?? []).map(({ id, name }) => ({ id, name })),
});
/**
 * Whether the site's pack is a later build of the one kept here: the same printing of the same game,
 * built again (an ability's parts written since, a rule reworded). Another printing is not an update.
 */
export const isUpdate = (kept: PackInfo, offered: PackInfo): boolean =>
  kept.id === offered.id &&
  (kept.variant ?? '') === (offered.variant ?? '') &&
  !!offered.revision &&
  kept.revision !== offered.revision;
/** A scenario of no rulepack yet, and what it is drawn with meanwhile: Feynmann carries no game of its own. */
export const NO_PACK = '';
export const BLANK: Rulepack = {
  format: 'feynmann.rulepack',
  version: 1,
  id: NO_PACK,
  name: 'No rulepack',
  types: [],
  characters: [],
  images: {},
};

export const characterOf = (pack: Rulepack, id: string | null): Character | undefined =>
  id === null ? undefined : pack.characters.find((c) => c.id === id);
/** A jinx in the game's own words: they are kept with one of its two characters. */
export const jinxWords = (pack: Rulepack, id: string): string | undefined => {
  const [a, b] = id.split('/');
  return (
    characterOf(pack, a ?? null)?.jinxes?.find((jinx) => jinx.id === b)?.reason ??
    characterOf(pack, b ?? null)?.jinxes?.find((jinx) => jinx.id === a)?.reason
  );
};
export const typeOf = (pack: Rulepack, id: string | null): PackType | undefined =>
  pack.types.find((t) => t.id === characterOf(pack, id)?.type);
export const imageOf = (pack: Rulepack, id: string | null): string | undefined => {
  const key = characterOf(pack, id)?.icon;
  return key === undefined ? undefined : pack.images[key];
};

const TONES: Tone[] = ['good', 'outsider', 'minion', 'evil', 'traveler'];
export const toneColor = (type: PackType | undefined): string =>
  type?.tone ? 'var(--' + type.tone + ')' : (type?.color ?? 'var(--muted)');

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const strs = (v: unknown): string[] | undefined =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined;

const reviveNight = (raw: unknown): PackNight | undefined => {
  if (!isRecord(raw)) return undefined;
  const markers: PackNight['markers'] = {};
  if (isRecord(raw['markers']))
    for (const [key, m] of Object.entries(raw['markers']))
      if (isRecord(m) && str(m['name']))
        markers[key] = {
          name: str(m['name'])!,
          icon: str(m['icon']),
          first: str(m['first']) ?? null,
          other: str(m['other']) ?? null,
        };
  const frame = isRecord(raw['frame'])
    ? { first: strs(raw['frame']['first']) ?? ['*'], other: strs(raw['frame']['other']) ?? ['*'] }
    : undefined;
  return { first: strs(raw['first']) ?? [], other: strs(raw['other']) ?? [], markers, ...(frame ? { frame } : {}) };
};

/** Reads a file someone chose: keeps what is well formed, says why when nothing usable is left. */
export const revivePack = (raw: unknown): { ok: true; pack: Rulepack } | { ok: false; reason: string } => {
  if (!isRecord(raw) || raw['format'] !== 'feynmann.rulepack')
    return { ok: false, reason: 'Not a Feynmann rulepack (format is not "feynmann.rulepack").' };
  const id = str(raw['id']),
    name = str(raw['name']);
  if (!id || !name) return { ok: false, reason: 'The rulepack has no id or no name.' };
  const types: PackType[] = (Array.isArray(raw['types']) ? raw['types'] : []).flatMap((t) =>
    isRecord(t) && str(t['id']) && str(t['label'])
      ? [
          {
            id: str(t['id'])!,
            label: str(t['label'])!,
            plural: str(t['plural']),
            aliases: strs(t['aliases']),
            alignment: str(t['alignment']) ?? null,
            tone: TONES.find((tone) => tone === t['tone']),
            color: str(t['color']),
            storyteller: t['storyteller'] === true ? true : undefined,
          },
        ]
      : [],
  );
  if (types.length === 0) return { ok: false, reason: 'The rulepack has no character types.' };
  const images: Record<string, string> = {};
  if (isRecord(raw['images']))
    for (const [key, value] of Object.entries(raw['images']))
      if (typeof value === 'string' && /^(data:image\/|https:\/\/)/.test(value)) images[key] = value;
  const characters: Character[] = (Array.isArray(raw['characters']) ? raw['characters'] : []).flatMap((c) => {
    if (!isRecord(c)) return [];
    const cid = str(c['id']),
      cname = str(c['name']),
      type = str(c['type']);
    if (!cid || !cname || !type || !types.some((t) => t.id === type)) return [];
    const actions = (Array.isArray(c['actions']) ? c['actions'] : []).filter(
      (a): a is Action =>
        isRecord(a) &&
        typeof a['id'] === 'string' &&
        typeof a['label'] === 'string' &&
        ['player', 'character', 'none'].includes(a['choose'] as string) &&
        Array.isArray(a['effects']),
    );
    return [
      {
        id: cid,
        name: cname,
        type,
        ability: str(c['ability']) ?? '',
        formal: str(c['formal']),
        almanac: str(c['almanac']),
        icon: str(c['icon']),
        worksWhenDead: c['worksWhenDead'] === true,
        ignoresOwnDroison: c['ignoresOwnDroison'] === true ? true : undefined,
        actions,
        parts: reviveParts(c['parts']),
        delegates: reviveDelegates(c['delegates']),
        trigger: str(c['trigger']),
        nightEntry: ENTRY_KINDS.includes(c['nightEntry'] as string) ? 'reminder' : undefined,
        night: isRecord(c['night'])
          ? { firstReminder: str(c['night']['firstReminder']), otherReminder: str(c['night']['otherReminder']) }
          : undefined,
        jinxes: Array.isArray(c['jinxes'])
          ? c['jinxes'].flatMap((j) =>
              isRecord(j) && str(j['id']) && str(j['reason']) ? [{ id: str(j['id'])!, reason: str(j['reason'])! }] : [],
            )
          : undefined,
      },
    ];
  });
  if (characters.length === 0) return { ok: false, reason: 'The rulepack has no usable characters.' };
  return {
    ok: true,
    pack: {
      format: 'feynmann.rulepack',
      version: 1,
      id,
      name,
      variant: str(raw['variant']),
      author: str(raw['author']),
      description: str(raw['description']),
      revision: str(raw['revision']),
      notice: str(raw['notice']),
      theory: (Array.isArray(raw['theory']) ? raw['theory'] : []).flatMap((d) =>
        isRecord(d) && str(d['title']) && str(d['text']) ? [{ title: str(d['title'])!, text: str(d['text'])! }] : [],
      ),
      types,
      characters,
      scripts: (Array.isArray(raw['scripts']) ? raw['scripts'] : []).flatMap((s) =>
        isRecord(s) && str(s['id']) && str(s['name'])
          ? [
              {
                id: str(s['id'])!,
                name: str(s['name'])!,
                author: str(s['author']),
                characters: strs(s['characters']) ?? [],
              },
            ]
          : [],
      ),
      night: reviveNight(raw['night']),
      wins: reviveWins(raw['wins']),
      jinxes: reviveJinxes(raw['jinxes']),
      sheet: isRecord(raw['sheet'])
        ? { jinxes: str(raw['sheet']['jinxes']), rules: str(raw['sheet']['rules']) }
        : undefined,
      images,
    },
  };
};
