// Makes Feynmann's rulepack for Blood on the Clocktower out of one of the grimoire's: the names, types,
// night order, jinxes and pictures are that pack's, read as a file (this workspace imports nothing of
// the grimoire's). What is Feynmann's own is laid over them: what each ability does, as parts
// (`clocktower-abilities.ts`), how the game is won, and, from the formal almanac and theory
// (docs/causal), each ability's formal wording and almanac entry, which abilities are triggers, and
// the rules as text for the assistant to rule from.

import type { Action, Character, NightEntryKind, PackDoc, Rulepack } from '../src/pack/types';
import { ABILITIES, DELEGATES, JINXES, WINS } from './clocktower-abilities';

const ROOT = new URL('../../../', import.meta.url).pathname;
const CAUSAL = ROOT + 'docs/causal/',
  ALMANAC = CAUSAL + 'almanac/';

const dusk = (count = 1) => ({ point: 'dusk' as const, count });
const ACTIONS: Record<string, Action[]> = {
  poisoner: [
    { id: 'poison', label: 'poisons', choose: 'player', effects: [{ do: 'droison', on: 'chosen', until: dusk() }] },
  ],
  courtier: [
    {
      id: 'drunk',
      label: 'makes drunk',
      once: true,
      choose: 'character',
      effects: [{ do: 'droison', on: 'holdersOfChosen', until: dusk(3) }],
    },
  ],
  philosopher: [
    {
      id: 'choose',
      label: 'chooses',
      once: true,
      choose: 'character',
      effects: [
        { do: 'gain', binding: 'semi' },
        { do: 'droison', on: 'holdersOfChosen' },
      ],
    },
  ],
  sailor: [
    {
      id: 'drink',
      label: 'the one made drunk is',
      choose: 'player',
      effects: [{ do: 'droison', on: 'chosen', until: dusk() }],
    },
  ],
  innkeeper: [
    {
      id: 'drink',
      label: 'the one made drunk is',
      choose: 'player',
      effects: [{ do: 'droison', on: 'chosen', until: dusk() }],
    },
  ],
  widow: [{ id: 'poison', label: 'poisons', once: true, choose: 'player', effects: [{ do: 'droison', on: 'chosen' }] }],
  pukka: [
    {
      id: 'poison',
      label: 'poisons (end the last one by hand)',
      choose: 'player',
      effects: [{ do: 'droison', on: 'chosen' }],
    },
  ],
  nodashii: [
    { id: 'poison', label: 'poisons a neighbour', choose: 'player', effects: [{ do: 'droison', on: 'chosen' }] },
    { id: 'kill', label: 'kills', choose: 'player', effects: [{ do: 'kill', on: 'chosen' }] },
  ],
  alchemist: [
    {
      id: 'grant',
      label: 'has the ability of',
      choose: 'character',
      effects: [{ do: 'grant', to: 'self', binding: 'bound' }],
    },
  ],
  boffin: [
    {
      id: 'grant',
      label: 'gives the Demon',
      choose: 'character',
      effects: [{ do: 'grant', to: { type: 'demon' }, binding: 'bound', ignoresOwnDroison: true }],
    },
  ],
  imp: [{ id: 'kill', label: 'kills', choose: 'player', effects: [{ do: 'kill', on: 'chosen' }] }],
  assassin: [{ id: 'kill', label: 'kills', once: true, choose: 'player', effects: [{ do: 'kill', on: 'chosen' }] }],
};
// Which abilities work while their holder is dead is the almanac's to say (`flags: [worksWhenDead]`).
// A trigger that fires on its holder's death needs no such thing: it is settled at the death (theory
// P11). These two have a step their holder takes after dying, which the almanac's flags do not say
// and the engine can only keep by the instance (theory V5).
const ACTS_AFTER_DEATH = new Set(['klutz', 'moonchild']);
// A character's text is the official one. These are reworded by hand, as little as will do, where a
// ruling changed what the ability says (the ruling is named). The formal almanac's spelt-out wording
// goes along as `formal`, for the assistant, and is never what a person is shown.
const WORDINGS: Record<string, string> = {
  // R68: a Lleech with no host dies.
  lleech:
    'Each night*, choose a player: they die. You start by choosing a host: they are poisoned. You die if & only if you have no host or your host is dead.',
};
const TONES = ['good', 'outsider', 'minion', 'evil', 'traveler'] as const;

type Official = {
  author?: string;
  notice?: string;
  types: {
    id: string;
    label: string;
    plural?: string;
    aliases?: string[];
    alignment: string | null;
    tone?: string;
    /** `extra`: off the ring, so the Storyteller's to hold. */
    role?: string;
  }[];
  scripts?: Rulepack['scripts'];
  night?: Rulepack['night'];
  sheet?: Rulepack['sheet'];
  characters: {
    id: string;
    name: string;
    type: string;
    ability?: string;
    icons?: { base?: string; byAlignment?: Record<string, string> };
    night?: { firstReminder?: string; otherReminder?: string };
    jinxes?: { id: string; reason: string }[];
  }[];
  images: Record<string, string>;
};

/** One of the grimoire's rulepacks, as much of it as is read here. */
export type Source = Official;

export const formalPack = async (
  source: Source,
  printing: { variant: string; description: string },
): Promise<{ pack: Rulepack; summary: string }> => {
  // The formal almanac, by character id: the ability spelt out (the front matter), the Almanac section as text.
  type Formal = { ability?: string; almanac?: string; trigger?: string; nightEntry?: NightEntryKind; flags: string[] };
  const formal = new Map<string, Formal>();
  // On a machine without the formal almanac the pack is built from what is tracked: the parts and the win conditions.
  const entries: string[] = [];
  try {
    for await (const path of new Bun.Glob('*/*.md').scan(ALMANAC)) entries.push(path);
  } catch {
    /* no almanac here */
  }
  for (const path of entries) {
    if (path.startsWith('_')) continue;
    const text = await Bun.file(ALMANAC + path).text(),
      id = /^id: (.+)$/m.exec(text)?.[1]?.trim(),
      ability = /^ability: "(.*)"$/m.exec(text)?.[1];
    const from = text.indexOf('## Almanac'),
      to = from < 0 ? -1 : text.indexOf('\n## ', from + 4);
    if (id)
      formal.set(id, {
        ability,
        flags: (/^flags: \[(.*)\]$/m.exec(text)?.[1] ?? '').split(',').map((flag) => flag.trim()),
        trigger: /^trigger: "(.*)"$/m.exec(text)?.[1],
        // A trigger's place is a reminder: what it does, it does in the tick of its event (P11).
        nightEntry: /^sheet: (reminder|follow-up)$/m.test(text) ? 'reminder' : undefined,
        almanac: from < 0 ? undefined : text.slice(from + '## Almanac'.length, to < 0 ? undefined : to).trim(),
      });
  }

  const images: Record<string, string> = {};
  const characters: Character[] = source.characters.map((c) => {
    const alignment = source.types.find((t) => t.id === c.type)?.alignment,
      key =
        (alignment && c.icons?.byAlignment?.[alignment]) ||
        c.icons?.base ||
        Object.values(c.icons?.byAlignment ?? {})[0];
    if (key && source.images[key]) images[key] = source.images[key];
    const entry = formal.get(c.id);
    return {
      id: c.id,
      name: c.name,
      type: c.type,
      ability: WORDINGS[c.id] ?? c.ability ?? '',
      formal: entry?.ability,
      almanac: entry?.almanac,
      icon: key && source.images[key] ? key : undefined,
      worksWhenDead: entry?.flags.includes('worksWhenDead') || ACTS_AFTER_DEATH.has(c.id) || undefined,
      ignoresOwnDroison: entry?.flags.includes('ignoresOwnDroison') || undefined,
      actions: ACTIONS[c.id],
      parts: ABILITIES[c.id],
      delegates: DELEGATES[c.id],
      trigger: entry?.trigger,
      nightEntry: entry?.nightEntry,
      night: c.night,
      jinxes: c.jinxes,
    };
  });
  // The pictures of the steps of the night that are nobody's.
  for (const marker of Object.values(source.night?.markers ?? {}))
    if (marker.icon && source.images[marker.icon]) images[marker.icon] = source.images[marker.icon]!;
  // The rules, as text. Links between the files mean nothing in a pack, so only their words are kept.
  const words = (md: string): string => md.replace(/\[([^\]]+)\]\((?!https?:)[^)]*\)/g, '$1');
  const read = async (name: string): Promise<string | null> => {
    const file = Bun.file(CAUSAL + name);
    if (!(await file.exists())) return null;
    // Without the title and the line of links to the other files beneath it.
    return words(await file.text())
      .replace(/^# .*\n+/, '')
      .replace(/^.* · .*\n+/, '')
      .trim();
  };
  /** The part of a file under one of its second-level headings. */
  const under = (text: string | null, heading: string): string | null => {
    const from = text?.indexOf('## ' + heading + '\n') ?? -1;
    if (text === null || text === undefined || from < 0) return null;
    const to = text.indexOf('\n## ', from + 4);
    return text.slice(from + heading.length + 4, to < 0 ? undefined : to).trim();
  };
  const before = (text: string | null, heading: string): string | null => {
    const at = text?.indexOf('\n## ' + heading + '\n') ?? -1;
    return text === null || text === undefined ? null : (at < 0 ? text : text.slice(0, at)).trim();
  };
  const inspirations = await read('inspirations.md');
  const theory: PackDoc[] = [
    { title: 'Rulings', text: under(inspirations, 'Rulings') },
    {
      title: 'Triggers and the night sheet',
      text: before(await read('triggers.md'), 'How a trigger is marked in the almanac'),
    },
    { title: 'Theory', text: await read('theory.md') },
    { title: 'Lemmas', text: await read('library.md') },
    { title: 'Not yet settled', text: under(inspirations, 'Open questions') },
  ].flatMap((doc) => (doc.text ? [{ title: doc.title, text: doc.text }] : []));
  const pack: Rulepack = {
    format: 'feynmann.rulepack',
    version: 1,
    id: 'clocktower',
    name: 'Blood on the Clocktower',
    variant: printing.variant,
    author: source.author,
    description: printing.description,
    notice: source.notice,
    theory,
    types: source.types.map((t) => ({
      id: t.id,
      label: t.label,
      plural: t.plural,
      aliases: t.aliases,
      alignment: t.alignment,
      tone: TONES.find((tone) => tone === t.tone),
      color: t.tone === 'accent' ? '#b7791f' : undefined,
      storyteller: t.role === 'extra' || undefined,
    })),
    characters,
    scripts: source.scripts,
    night: source.night,
    wins: WINS,
    // A jinx is kept where the pack has both its characters; its words are with them already.
    jinxes: Object.entries(JINXES).flatMap(([id, jinx]) => {
      const [a, b] = id.split('/');
      return a && b && [a, b].every((c) => source.characters.some((known) => known.id === c))
        ? [{ id, characters: [a, b] as [string, string], ...jinx }]
        : [];
    }),
    sheet: source.sheet,
    images,
  };

  // Which build this is: the same sources give the same stamp, so a browser can tell a pack it keeps from a later one.
  pack.revision = Bun.hash(JSON.stringify(pack)).toString(36);
  return {
    pack,
    summary:
      characters.length +
      ' characters, ' +
      characters.filter((c) => c.actions).length +
      ' with actions, ' +
      characters.filter((c) => c.parts).length +
      ' with parts, ' +
      (pack.jinxes?.length ?? 0) +
      ' jinxes acted on, ' +
      formal.size +
      ' formal almanac entries, ' +
      characters.filter((c) => c.trigger).length +
      ' triggers, ' +
      theory.length +
      ' parts of the rules (' +
      Math.round(theory.reduce((n, doc) => n + doc.text.length, 0) / 1000) +
      ' kB), ' +
      Object.keys(images).length +
      ' pictures',
  };
};
