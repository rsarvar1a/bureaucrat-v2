// The derived predicates of docs/causal/theory.md (A2 to A9), computed for a given active set.

import type { FieldKind } from '../pack/ability';
import { STORYTELLER, type Field, type Instance, type World } from './types';

export type Standing = 'functional' | 'dormant' | 'husk' | 'gone' | 'phantom';
export type Cause = { kind: 'player' | 'instance' | 'field'; id: string };
export type Read = {
  instantiated: (id: string) => boolean;
  husk: (id: string) => boolean;
  suspended: (id: string) => boolean;
  functional: (id: string) => boolean;
  presents: (id: string) => boolean;
  droisoners: (player: string) => Field[];
  /** The fields of a kind in force on a player. */
  on: (player: string, kind: FieldKind) => Field[];
  /** A removal is in force on the player: everything they hold is a husk (A11). */
  removed: (player: string) => boolean;
  live: (field: Field) => boolean;
  targets: (field: Field) => string[];
};

const memo = <T>(fn: (id: string) => T): ((id: string) => T) => {
  const seen = new Map<string, T>();
  return (id) => {
    if (!seen.has(id)) seen.set(id, fn(id));
    return seen.get(id)!;
  };
};

export const read = (world: World, active: ReadonlySet<string>): Read => {
  const instances = new Map(world.instances.map((x) => [x.id, x])),
    players = new Map(world.players.map((p) => [p.id, p]));
  const targets = (field: Field): string[] => {
    const target = field.target;
    if (target.kind === 'player') return players.has(target.id) ? [target.id] : [];
    if (target.kind === 'players') return target.ids.filter((id) => players.has(id));
    return world.players.filter((p) => p.character === target.character).map((p) => p.id);
  };
  const on = (player: string, kind: FieldKind) =>
    world.fields.filter((f) => active.has(f.id) && (f.kind ?? 'droison') === kind && targets(f).includes(player));
  const droisoners = (player: string) => on(player, 'droison');
  const removed: (player: string) => boolean = memo((player) => on(player, 'noAbility').length > 0);
  // A4: a dead player's ability that does not work when dead, or any ability of a player with none.
  const husk: (id: string) => boolean = memo((id) => {
    const x = instances.get(id);
    return (
      !!x &&
      instantiated(id) &&
      // A14: the Storyteller is never dead.
      x.holder !== STORYTELLER &&
      ((!(players.get(x.holder)?.alive ?? false) && !x.worksWhenDead) || removed(x.holder))
    );
  });
  const instantiated: (id: string) => boolean = memo((id) => {
    const x = instances.get(id);
    if (!x || x.gone || (!players.has(x.holder) && x.holder !== STORYTELLER)) return false;
    if (x.source === null || x.binding === 'printed' || x.binding === 'unbound') return true;
    if (x.binding === 'semi') return instantiated(x.source);
    // A2: bound to a husk it goes, unless it works when dead and its granter's holder holds it (R60).
    const kept = x.worksWhenDead && instances.get(x.source)?.holder === x.holder;
    return instantiated(x.source) && (!husk(x.source) || kept);
  });
  const suspended: (id: string) => boolean = memo((id) => {
    const x = instances.get(id);
    if (!x) return false;
    return (
      (droisoners(x.holder).length > 0 && !x.ignoresOwnDroison) ||
      (x.binding === 'bound' && x.source !== null && suspended(x.source))
    );
  });
  const functional = (id: string) => {
    const x = instances.get(id);
    return !!x && x.phantom === 'no' && instantiated(id) && !husk(id) && !suspended(id);
  };
  // Held down from afar (A6): suspended even with its own holder's droison set aside.
  const afar = (id: string): boolean => {
    const x = instances.get(id);
    return (
      !!x &&
      x.binding === 'bound' &&
      x.source !== null &&
      suspended(x.source) &&
      (instances.get(x.source)?.holder !== x.holder || afar(x.source))
    );
  };
  const presents = (id: string) => instantiated(id) && !husk(id) && !afar(id);
  const live = (field: Field) =>
    !field.expired && !field.idle && (field.source === null || instantiated(field.source)) && targets(field).length > 0;
  return { instantiated, husk, suspended, functional, presents, droisoners, on, removed, live, targets };
};

export const reading = (world: World): Read => read(world, new Set(world.active));

/**
 * What a player has been told they are (Y3): the selection at the end of the chain of believing
 * abilities they hold that present, or their character if there is none.
 */
export const shown = (world: World, r: Read, player: string): string | null => {
  let at = world.instances.find((x) => x.holder === player && x.binding === 'printed' && !x.gone);
  for (let n = 0; at && n < 8; n += 1) {
    const from: Instance = at,
      next = world.instances.find((y) => y.source === from.id && y.phantom === 'believed' && r.presents(y.id));
    if (!next) return at.ability;
    at = next;
  }
  return at?.ability ?? world.players.find((p) => p.id === player)?.character ?? null;
};

/**
 * Gone is permanent (A3): whatever is no longer instantiated is marked so, with why, and does not
 * come back when its source does (a removal that lapses, A11). Gives what went.
 */
export const sweep = (world: World, r: Read): Instance[] => {
  const lost = world.instances.filter((x) => !x.gone && !r.instantiated(x.id)),
    why = lost.map((x) => standing(world, r, x).why);
  lost.forEach((x, at) => {
    x.gone = true;
    x.lost = why[at];
  });
  return lost;
};

/** What an instance is, in a word, with the reason and what causes it. */
export const standing = (world: World, r: Read, x: Instance): { state: Standing; why: string; causes: Cause[] } => {
  const holder = world.players.find((p) => p.id === x.holder),
    source = world.instances.find((i) => i.id === x.source);
  if (!r.instantiated(x.id)) {
    if (x.gone)
      return {
        state: 'gone',
        why: x.lost ?? 'replaced or lapsed',
        causes: x.lost && source ? [{ kind: 'instance', id: source.id }] : [],
      };
    return {
      state: 'gone',
      why: x.binding === 'bound' && source && r.husk(source.id) ? 'bound to a husk (A2)' : 'its source is gone (A2)',
      causes: source ? [{ kind: 'instance', id: source.id }] : [],
    };
  }
  if (r.husk(x.id))
    return r.removed(x.holder)
      ? {
          state: 'husk',
          why: (holder?.name ?? '?') + ' has no ability (A11)',
          causes: r.on(x.holder, 'noAbility').map((f) => ({ kind: 'field' as const, id: f.id })),
        }
      : { state: 'husk', why: (holder?.name ?? '?') + ' is dead (A4)', causes: [{ kind: 'player', id: x.holder }] };
  if (x.phantom !== 'no')
    return {
      state: 'phantom',
      why:
        x.phantom === 'lapsing'
          ? 'an empty gain: only appears to be held (P3)'
          : x.phantom === 'believed'
            ? 'believed, not held (Y1)'
            : 'a pretence until the grant is made (P5b)',
      causes: source ? [{ kind: 'instance', id: source.id }] : [],
    };
  if (r.suspended(x.id)) {
    const own = x.ignoresOwnDroison ? [] : r.droisoners(x.holder);
    if (own.length > 0)
      return {
        state: 'dormant',
        why: (holder?.name ?? '?') + ' is droisoned (A5)',
        causes: own.map((f) => ({ kind: 'field' as const, id: f.id })),
      };
    return {
      state: 'dormant',
      why: 'bound to a suspended source (A5)' + (r.presents(x.id) ? '' : '; not called (A6)'),
      causes: source ? [{ kind: 'instance', id: source.id }] : [],
    };
  }
  return {
    state: 'functional',
    why:
      x.source && source
        ? x.binding + ' to a source that ' + (x.binding === 'semi' ? 'exists' : 'functions')
        : x.holder === STORYTELLER
          ? 'held by the Storyteller, who is never dead or droisoned (A14)'
          : 'printed, alive, not droisoned',
    causes: [],
  };
};
