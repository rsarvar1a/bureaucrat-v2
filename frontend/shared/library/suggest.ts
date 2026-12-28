// What a typed word finds among the records of a library: the best first. Pure.

export type Suggestion = { id: string; name: string; detail?: string; group?: string };

/** Lower case, with accents taken off: "rose pine" finds "Rosé Pine". */
const plain = (text: string) => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');

/**
 * The records every word of the query is found in, by name or by what is said of them. One whose
 * name begins with the query comes first, then one with a word that does, then one that has it
 * anywhere in its name, then one found only by its detail; as they were listed within each.
 */
export const suggest = <T extends Suggestion>(items: readonly T[], query: string): T[] => {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...items];
  const whole = words.join(' ');
  return items
    .flatMap((item, at) => {
      const name = plain(item.name),
        all = name + ' ' + plain(item.detail ?? '') + ' ' + plain(item.group ?? '');
      if (!words.every((word) => all.includes(word))) return [];
      const rank = name.startsWith(whole)
        ? 0
        : name.split(/[^a-z0-9]+/).some((part) => part.startsWith(words[0]!))
          ? 1
          : words.every((word) => name.includes(word))
            ? 2
            : 3;
      return [{ item, rank, at }];
    })
    .sort((a, b) => a.rank - b.rank || a.at - b.at)
    .map(({ item }) => item);
};
