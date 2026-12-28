// Which arrows the timeline draws. Every arrow of every state at once cannot be read, so by default
// only those of what is selected are drawn: the ones that begin or end at something of its own.
// A player's own are the player, their abilities, and the fields those abilities are the source of
// (so a Poisoner chosen shows the poison all the way to its target). An ability's are itself and
// its fields; a field's is itself. Pure.

export type Laned = { kind: 'player' | 'instance' | 'field'; id: string };

export const laneKey = (kind: Laned['kind'], id: string): string => kind + ':' + id;

/** The lanes that are the selection's own, as keys. Nothing chosen, none. */
export const reach = (
  selected: Laned | null,
  instances: Iterable<{ id: string; holder: string }>,
  fields: Iterable<{ id: string; source: string | null }>,
): Set<string> => {
  const own = new Set<string>();
  if (!selected) return own;
  own.add(laneKey(selected.kind, selected.id));
  if (selected.kind === 'field') return own;
  const abilities = new Set<string>(selected.kind === 'instance' ? [selected.id] : []);
  if (selected.kind === 'player')
    for (const x of instances)
      if (x.holder === selected.id) {
        abilities.add(x.id);
        own.add(laneKey('instance', x.id));
      }
  for (const f of fields) if (f.source !== null && abilities.has(f.source)) own.add(laneKey('field', f.id));
  return own;
};

/** Whether an arrow between two lanes is drawn: always when all are, else when either end is the selection's own. */
export const drawn = (own: Set<string>, from: string, to: string, all = false): boolean =>
  all || own.has(from) || own.has(to);
