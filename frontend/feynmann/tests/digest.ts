// What of a world the Kernel verification archive holds a scenario to: who is at the table and how,
// what is held and by whom, which fields there are and which are in force, the clock, and who has won.
// Pure, so that the tests that lay a table and the script that replays it read the same thing.

import type { World } from '../src/engine/types';

export const digest = (world: World): string =>
  JSON.stringify({
    players: world.players.map((p) => [p.name, p.character, p.alignment, p.alive]),
    instances: world.instances.map((x) => [x.id, x.ability, x.holder, x.gone, x.phantom]),
    fields: world.fields.map((f) => [f.id, f.kind ?? 'droison', f.source, f.expired]),
    active: [...world.active].sort(),
    clock: world.clock,
    over: world.over,
  });
