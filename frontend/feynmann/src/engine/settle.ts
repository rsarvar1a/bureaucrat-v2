// Which fields are in force: stability (A9) with self-sustaining rings, and settling by inertia (A10).

import { read } from './derive';
import type { World } from './types';

const key = (set: ReadonlySet<string>) => [...set].sort().join(',');

/** The fields of S whose source does not function and which lie on a ring of fields holding each other's sources down. */
const sustained = (world: World, set: ReadonlySet<string>): Set<string> => {
  const r = read(world, set);
  const down = world.fields.filter((f) => set.has(f.id) && f.source !== null && !r.functional(f.source));
  const edges = new Map<string, string[]>();
  for (const e of down) {
    const without = new Set(set);
    without.delete(e.id);
    const rw = read(world, without);
    edges.set(
      e.id,
      down.filter((f) => rw.functional(f.source!)).map((f) => f.id),
    );
  }
  const out = new Set<string>();
  for (const start of down) {
    const seen = new Set<string>(),
      stack = [...(edges.get(start.id) ?? [])];
    while (stack.length > 0) {
      const at = stack.pop()!;
      if (at === start.id) {
        out.add(start.id);
        break;
      }
      if (seen.has(at)) continue;
      seen.add(at);
      stack.push(...(edges.get(at) ?? []));
    }
  }
  return out;
};

const violators = (world: World, live: string[], set: ReadonlySet<string>): string[] => {
  const r = read(world, set),
    ring = sustained(world, set);
  return live.filter((id) => {
    const field = world.fields.find((f) => f.id === id)!;
    const works = field.source === null || r.functional(field.source);
    return set.has(id) ? !(works || ring.has(id)) : works;
  });
};

export const stable = (world: World, live: string[], set: ReadonlySet<string>): boolean =>
  violators(world, live, set).length === 0;

export type Settled = { active: string[]; alternatives: string[][]; unsettled: boolean };

/** A10. `start` is what was in force and is still live, with the fields this tick created. */
export const settle = (world: World, start: string[]): Settled => {
  const liveRead = read(world, new Set());
  const live = world.fields
    .filter((f) => liveRead.live(f))
    .sort((a, b) => a.born - b.born)
    .map((f) => f.id);
  let set = new Set(start.filter((id) => live.includes(id)));
  const seen = new Set<string>();
  for (;;) {
    const bad = violators(world, live, set);
    if (bad.length === 0) return { active: [...set], alternatives: [], unsettled: false };
    if (seen.has(key(set))) break;
    seen.add(key(set));
    const flip = live.find((id) => bad.includes(id))!;
    set = new Set(set);
    if (set.has(flip)) set.delete(flip);
    else set.add(flip);
  }
  // The inertia step went round: take a stable set, the one nearest where it started.
  if (live.length > 14) return { active: start.filter((id) => live.includes(id)), alternatives: [], unsettled: true };
  const origin = new Set(start),
    found: string[][] = [];
  for (let mask = 0; mask < 1 << live.length; mask += 1) {
    const candidate = live.filter((_, at) => (mask >> at) & 1);
    if (stable(world, live, new Set(candidate))) found.push(candidate);
  }
  if (found.length === 0) return { active: start.filter((id) => live.includes(id)), alternatives: [], unsettled: true };
  const distance = (candidate: string[]) => live.filter((id) => candidate.includes(id) !== origin.has(id)).length;
  found.sort((a, b) => distance(a) - distance(b));
  return { active: found[0]!, alternatives: found.slice(1), unsettled: false };
};
