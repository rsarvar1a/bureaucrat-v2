// The script's character sheet: the same sheet the grimoire draws (`shared/sheet`), marked with who
// holds what in the state at the cursor. Its night orders are a panel of their own (`Night.tsx`).

import { useMemo, useRef, useState } from 'react';
import { CharacterSheet, type SheetProps, type Table } from '@shared/sheet/Sheet';
import { hasNight } from '@shared/sheet/night';
import { lookupFor } from '@shared/sheet/rules';
import { LibraryPick } from '@shared/library/Pick';
import { editionOf, keptAs, scriptAuthor, scriptSize } from '@shared/library/scripts';
import type { Suggestion } from '@shared/library/suggest';
import { parseScript } from '@shared/sheet/script';
import { reading } from '../engine/derive';
import { scriptOf } from '../pack/script';
import { imageOf, toneColor } from '../pack/types';
import { useLibrary } from '../library/store';
import { useStore } from '../store';

const ALL = '',
  CUSTOM = '*',
  /** Before the id of a kept script, among the values of the select. */
  KEPT = 'kept:';

/** The script the scenario is on and what the shared sheet needs to draw it, marked with who holds what here. */
export const useSheet = () => {
  const tree = useStore((s) => s.tree),
    pack = useStore((s) => s.pack),
    at = useStore((s) => s.at),
    select = useStore((s) => s.select);
  const choice = tree.script ?? null,
    world = at(tree, tree.cursor);
  const script = useMemo(() => scriptOf(pack, choice), [pack, choice]),
    lookup = useMemo(() => lookupFor(pack, script), [pack, script]);

  // Who holds what here: every ability a player has, their own character's or one gained or granted.
  const table = useMemo<Table>(() => {
    const r = reading(world),
      holding = world.instances.filter((x) => r.instantiated(x.id));
    return {
      held: [...new Set(holding.map((x) => x.ability))],
      seated: (id) =>
        holding
          .filter((x) => x.ability === id)
          .flatMap((x) => {
            const player = world.players.find((p) => p.id === x.holder);
            return player
              ? [
                  {
                    key: x.id,
                    label:
                      player.name +
                      (r.functional(x.id)
                        ? ''
                        : x.phantom !== 'no'
                          ? ' (pretence)'
                          : player.alive
                            ? ' (not functional)'
                            : ''),
                    dead: !player.alive,
                  },
                ]
              : [];
          }),
    };
  }, [world]);
  const sheet: SheetProps = {
    pack,
    script,
    lookup,
    table,
    pictures: (character) =>
      [imageOf(pack, character.id), ...(character.image ?? [])].filter((source): source is string => !!source),
    teamStyle: (team) => ({ ['--team' as string]: toneColor(pack.types.find((type) => type.id === team)) }),
    onPick: (id) => {
      const instance = world.instances.find((x) => x.ability === id && !x.gone);
      if (instance) select({ kind: 'instance', id: instance.id });
    },
  };
  return { pack, choice, script, world, sheet, nights: hasNight(pack, script) };
};

export const Script = () => {
  const { pack, choice, script, sheet } = useSheet(),
    setScript = useStore((s) => s.setScript);
  const kept = useLibrary((s) => s.scripts.files),
    keepScript = useLibrary((s) => s.keepScript);
  const [problem, setProblem] = useState(''),
    input = useRef<HTMLInputElement>(null);
  // The kept script this scenario is on, if what it is on is kept.
  const mine = choice?.kind === 'custom' ? keptAs(kept, choice.raw) : undefined,
    // What the field suggests: the pack's own scripts, then the library's, by name.
    options: Suggestion[] = [
      { id: ALL, name: 'Every character', group: pack.name },
      ...(pack.scripts ?? []).map((s) => ({ id: s.id, name: s.name, detail: s.author, group: pack.name })),
      // A kept copy of one of the pack's own is the line above it: only the rest are listed.
      ...Object.values(kept)
        .filter((one) => !editionOf(one, pack.id, pack.scripts ?? []))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((one) => ({
          id: KEPT + one.id,
          name: one.name,
          detail: [scriptAuthor(one.raw), scriptSize(one.raw) + ' characters'].filter(Boolean).join(' · '),
          group: 'Kept scripts',
        })),
      ...(choice?.kind === 'custom' && !mine
        ? [{ id: CUSTOM, name: script.name ?? 'A script of its own', detail: 'not kept', group: 'This scenario' }]
        : []),
    ];

  const load = async (file: File | undefined) => {
    if (!file) return;
    try {
      const raw: unknown = JSON.parse(await file.text());
      const parsed = parseScript(raw, pack);
      if (!parsed.ok) return setProblem(parsed.reason);
      const missing = parsed.script.characters.filter((c) => !pack.characters.some((own) => own.id === c.id));
      setProblem(
        missing.length > 0
          ? 'Not in this rulepack, so listed but not playable: ' + missing.map((c) => c.name).join(', ') + '.'
          : '',
      );
      // A script loaded is a script kept: it is in the library for the next scenario.
      keepScript(raw as unknown[], parsed.script.name ?? file.name.replace(/\.json$/i, ''));
      setScript({ kind: 'custom', raw: raw as unknown[] });
    } catch {
      setProblem('That file is not JSON.');
    }
  };

  return (
    <div className="script">
      <div className="script-head">
        <div className="row">
          <LibraryPick
            label="Script"
            placeholder="Type to find a script…"
            none="No script kept is called that"
            items={options}
            value={
              choice?.kind === 'custom'
                ? mine
                  ? KEPT + mine.id
                  : CUSTOM
                : choice?.kind === 'edition' && pack.scripts?.some((s) => s.id === choice.edition)
                  ? choice.edition
                  : ALL
            }
            onPick={(picked) => {
              setProblem('');
              if (picked.startsWith(KEPT)) {
                const one = kept[picked.slice(KEPT.length)];
                if (one) setScript({ kind: 'custom', raw: one.raw });
              } else if (picked !== CUSTOM) setScript(picked === ALL ? null : { kind: 'edition', edition: picked });
            }}
          />
          {choice?.kind === 'custom' && !mine && (
            <button
              data-action="keep-script"
              title="This scenario came with a script the library does not have: keep it there"
              onClick={() => keepScript(choice.raw, script.name)}
            >
              Keep
            </button>
          )}
          <button data-action="script" onClick={() => input.current?.click()}>
            Load…
          </button>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              void load(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
        {problem && <p className="error small">{problem}</p>}
      </div>
      <div className="script-body">
        <CharacterSheet {...sheet} />
      </div>
    </div>
  );
};
