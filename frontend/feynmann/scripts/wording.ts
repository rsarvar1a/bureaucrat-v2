// Holds each ability's parts to its own words, where the words are plain enough to read by rule: when
// it is used ("each night", "each night*", "on your 1st night", "once per game"), how many players it
// chooses, and whom they may be (alive, dead, not yourself). An encoding that says otherwise is a
// fault, unless it is listed below with the reason. The kernel archive is not written while there is
// one (scripts/kernel.ts): a scenario is only as right as the parts it runs.
import type { Part } from '../src/pack/ability';
import type { Rulepack } from '../src/pack/types';

type Check = 'nights' | 'unscheduled' | 'once' | 'unsaid-once' | 'count' | 'unchosen' | 'whom';

/** Where the words and the parts differ for a reason: each is said. A reason nothing needs is a fault too. */
const EXCEPT: Record<string, Partial<Record<Check, string>>> = {
  dreamer: { unchosen: 'What is chosen only decides what is learned, which is a telling.' },
  fortuneteller: { unchosen: 'What is chosen only decides what is learned, which is a telling.' },
  ravenkeeper: {
    unchosen: 'What is chosen only decides what is learned, which is a telling.',
    unscheduled: 'It comes up on the death, as a trigger.',
  },
  barber: { unchosen: "The Demon's swap is carried out by hand." },
  mayor: { unscheduled: 'It answers a kill at night, as a trigger.' },
  poppygrower: { unscheduled: 'It comes up on the death, as a trigger.' },
  farmer: { unscheduled: 'It comes up on the death, as a trigger.' },
  goon: { unscheduled: 'It comes up on being chosen, as a trigger.' },
  lunatic: { unscheduled: 'The night is in what the Demon learns, which is a telling.' },
  spy: { unscheduled: 'Seeing the Grimoire is a telling; how it registers stands.' },
  wraith: { unscheduled: 'Waking with the others is a telling.' },
  apprentice: { unscheduled: 'The ability is gained as the Apprentice is made.' },
  juggler: { nights: '"That night" is the night after the first day, never the first night.' },
  mezepheles: { 'unsaid-once': '"The 1st good player" is once.' },
  deusexfiasco: { once: '"At least once": a note.' },
  doomsayer: { once: 'Once for each player, kept as a mark on whoever has called.' },
  fibbin: { once: 'A note.' },
  toymaker: { once: '"At least once": a permission, kept as a note.' },
  knaves: { once: 'A note.' },
};

const COUNT: Record<string, number> = { a: 1, an: 1, '1': 1, '2': 2, '3': 3 };
const scheduled = (part: Part): boolean =>
  part.when.kind === 'night' || (part.when.kind === 'may' && part.when.nights !== undefined);
const nightsOf = (part: Part): string =>
  (part.when.kind === 'night' || part.when.kind === 'may' ? part.when.nights : undefined) ?? 'every';

export const wordingFaults = (pack: Rulepack): { faults: string[]; read: number } => {
  const faults: string[] = [],
    used = new Set<string>();
  let read = 0;
  for (const c of pack.characters) {
    const text = c.ability ?? '',
      parts = c.parts ?? [],
      all = [...parts, ...(c.delegates ?? []).flatMap((d) => d.parts)];
    if (text === '' || all.length === 0) continue;
    read += 1;
    const fault = (check: Check, words: string) => {
      if (EXCEPT[c.id]?.[check] !== undefined) used.add(c.id + '/' + check);
      else faults.push(c.id + ' (' + check + '): ' + words + ' Its words: ' + text);
    };
    const star = /night\*/.test(text),
      plain = /(Each|at) night([^*]|$)/.test(text),
      first = /your 1st night/i.test(text),
      called = parts.filter(scheduled);
    for (const part of called) {
      const nights = nightsOf(part);
      if (star && !plain && !first && nights !== 'later')
        fault('nights', '"night*" is every night but the first, and ' + part.id + ' is used ' + nights + '.');
      if (plain && !star && !first && nights === 'later')
        fault('nights', 'It is used every night, and ' + part.id + ' leaves out the first.');
      if (first && !star && !plain && nights !== 'first')
        fault('nights', 'It is used on its first night, and ' + part.id + ' is used ' + nights + '.');
    }
    if ((star || plain || first) && called.length === 0)
      fault('unscheduled', 'It speaks of the night and has no part used at night.');
    if (/once per game/i.test(text) && !all.some((part) => part.once))
      fault('once', 'It is used once per game, and no part is.');
    const once = parts.filter((part) => part.once && (part.when.kind === 'night' || part.when.kind === 'day'));
    if (!/once per game|1st night|\(once\)|1st time/i.test(text) && once.length > 0)
      fault('unsaid-once', once.map((part) => part.id).join(', ') + ' is used once, and the words do not say so.');
    const chooses =
      /choose (an?|\d) (alive |living |dead |good |evil )?(alive |living )?players?( \(not yourself\))?/i.exec(text);
    if (!chooses) continue;
    const count = COUNT[chooses[1]!.toLowerCase()] ?? 0,
      kind = ((chooses[2] ?? '') + (chooses[3] ?? '')).trim().toLowerCase(),
      notSelf = chooses[4] !== undefined,
      choosing = parts
        .filter((part) => part.when.kind !== 'creation')
        .map((part) => ({
          part,
          players: (part.choose ?? []).filter((choice) => choice.by === 'holder' && choice.of === 'player'),
        }))
        .find((one) => one.players.length > 0);
    if (!choosing) {
      fault('unchosen', 'It chooses ' + count + ', and no part has its holder choose a player.');
      continue;
    }
    const given = choosing.players.length * (choosing.part.times ?? 1);
    if (given !== count)
      fault('count', 'It chooses ' + count + ', and ' + choosing.part.id + ' chooses ' + given + '.');
    for (const choice of choosing.players) {
      const among = JSON.stringify(choice.among ?? {}),
        alive = among.includes('"alive":true'),
        dead = among.includes('"alive":false'),
        other = among.includes('"same":["it","holder"]');
      if (/alive|living/.test(kind) !== alive)
        fault(
          'whom',
          choosing.part.id +
            (alive
              ? ' chooses among the living, and the words do not.'
              : ' may choose the dead, and the words say alive.'),
        );
      if ((kind === 'dead') !== dead)
        fault(
          'whom',
          choosing.part.id +
            (dead
              ? ' chooses among the dead, and the words do not.'
              : ' may choose the living, and the words say dead.'),
        );
      if (notSelf !== other)
        fault(
          'whom',
          choosing.part.id +
            (other
              ? ' leaves its holder out, and the words do not.'
              : ' may choose its holder, and the words say not yourself.'),
        );
    }
  }
  for (const [id, checks] of Object.entries(EXCEPT))
    for (const check of Object.keys(checks))
      if (!used.has(id + '/' + check) && pack.characters.some((c) => c.id === id && (c.ability ?? '') !== ''))
        faults.push(id + ' (' + check + '): excepted, and nothing of it differs from its words any longer.');
  return { faults, read };
};
