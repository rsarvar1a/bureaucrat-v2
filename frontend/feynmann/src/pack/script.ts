import { listedScript } from '@shared/sheet/rules';
import { parseScript } from '@shared/sheet/script';
import type { ParsedScript } from '@shared/sheet/types';
import type { ScriptChoice } from '../engine/tree';
import type { Rulepack } from './types';

const scripted = new WeakMap<Rulepack, Map<string, Rulepack>>();
/**
 * The rulepack as a scenario on that script is played with it: a jinx is in force for the jinxed
 * pairs of the script (theory J2), so the jinxes of a pair not both on it are left out, and with them
 * what they alter in an ability (J3). With no script chosen, or none left out, it is the pack itself.
 */
export const onScript = (pack: Rulepack, choice: ScriptChoice | null | undefined): Rulepack => {
  if (!choice || !pack.jinxes?.length) return pack;
  const key = JSON.stringify(choice),
    kept = scripted.get(pack) ?? new Map<string, Rulepack>();
  scripted.set(pack, kept);
  const known = kept.get(key);
  if (known) return known;
  const listed = new Set(scriptOf(pack, choice).characters.map((c) => c.id)),
    jinxes = pack.jinxes.filter((jinx) => jinx.characters.every((id) => listed.has(id))),
    made = jinxes.length === pack.jinxes.length ? pack : { ...pack, jinxes };
  kept.set(key, made);
  return made;
};

/** The script a scenario is on: one of the pack's, a loaded file, or with none chosen every character there is. */
export const scriptOf = (pack: Rulepack, choice: ScriptChoice | null | undefined): ParsedScript => {
  if (choice?.kind === 'custom') {
    const parsed = parseScript(choice.raw, pack);
    if (parsed.ok) return { ...parsed.script, name: parsed.script.name ?? 'Custom script' };
  }
  const own = choice?.kind === 'edition' ? pack.scripts?.find((s) => s.id === choice.edition) : undefined;
  return own
    ? listedScript(pack, own.name, own.characters, own.author ?? null)
    : listedScript(
        pack,
        'Every character',
        pack.characters.map((c) => c.id),
      );
};
