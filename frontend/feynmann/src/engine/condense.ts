// The condensed view: consecutive steps drawn as one column wherever nothing is lost by it. A column
// shows only the state its last step leaves, so steps may share one while no lane changes twice
// among them (the earlier change would be hidden). The clock moving, a checkpoint, a Storyteller's
// pick, a branch point and the cursor always begin or end a column.

import { reading, standing } from './derive';
import type { Tree } from './tree';
import type { World } from './types';

const signs = (world: World): Map<string, string> => {
  const r = reading(world),
    out = new Map<string, string>(),
    inForce = new Set(world.active);
  for (const p of world.players)
    out.set('p:' + p.id, [p.alive, p.character, p.alignment, r.droisoners(p.id).length > 0].join('|'));
  for (const x of world.instances) {
    const now = standing(world, r, x);
    if (now.state !== 'gone') out.set('x:' + x.id, now.state + '|' + x.spent);
  }
  for (const f of world.fields) if (r.live(f)) out.set('f:' + f.id, String(inForce.has(f.id)));
  return out;
};

/** The lanes whose cell differs between two states: appeared, went, or reads differently. */
export const touched = (before: World, after: World): Set<string> => {
  const was = signs(before),
    now = signs(after),
    out = new Set<string>();
  for (const [key, sign] of now) if (was.get(key) !== sign) out.add(key);
  for (const key of was.keys()) if (!now.has(key)) out.add(key);
  return out;
};

const ALONE = new Set(['clock', 'checkpoint', 'pick']);

/** The steps of a line gathered into columns, each a run of node ids. */
export const condense = (ids: string[], tree: Tree, at: (id: string) => World): string[][] => {
  const groups: string[][] = [];
  let seen = new Set<string>();
  ids.forEach((id, n) => {
    const node = tree.nodes[id]!,
      previous = ids[n - 1],
      changes = previous ? touched(at(previous), at(id)) : new Set<string>();
    const starts =
      !previous ||
      ALONE.has(node.mutation?.type ?? '') ||
      previous === tree.cursor ||
      (tree.nodes[previous]?.children.length ?? 0) > 1 ||
      [...changes].some((key) => seen.has(key));
    if (starts) {
      groups.push([id]);
      seen = changes;
    } else {
      groups.at(-1)!.push(id);
      for (const key of changes) seen.add(key);
    }
  });
  return groups;
};
