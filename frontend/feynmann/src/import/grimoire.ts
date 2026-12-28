// Reading a table out of the grimoire: the state its State pane copies (one packed line, or the JSON
// behind it), or a whole exported game. The grimoire keeps no history, so what comes of it is one
// sighting of the table, a checkpoint, and the steps that led there are put in by hand.
//
// Feynmann imports nothing of the grimoire, so the few lines of its format that matter are read here.

import { parseScript } from '@shared/sheet/script';
import type { ScriptChoice } from '../engine/tree';
import type { CheckpointSeat } from '../engine/types';
import type { Rulepack } from '../pack/types';

const MAX = 8 * 1024 * 1024;

/** What was pasted, as JSON: plain, or deflated and written in URL-safe base64 behind `grim1.`. Null if it is neither. */
export const unpack = async (text: string): Promise<unknown> => {
  const trimmed = text.trim();
  try {
    if (trimmed.startsWith('{')) return JSON.parse(trimmed) as unknown;
    if (!/^grim1\.[A-Za-z0-9_-]+$/.test(trimmed)) return null;
    const binary = atob(trimmed.slice(6).replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      size += value.length;
      if (size > MAX) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const out = new Uint8Array(size);
    let at = 0;
    for (const chunk of chunks) {
      out.set(chunk, at);
      at += chunk.length;
    }
    return JSON.parse(new TextDecoder().decode(out)) as unknown;
  } catch {
    return null;
  }
};

export type Sighting =
  | {
      ok: true;
      label: string;
      game: string | null;
      seats: CheckpointSeat[];
      /** characters this rulepack does not have */ unknown: string[];
      /** The script the table was played on, when this rulepack can read it, and what it is called. */
      script: ScriptChoice | null;
      scriptName: string | null;
    }
  | { ok: false; reason: string };

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const DROISON = /drunk|poison/i;

const scriptIn = (raw: unknown, pack: Rulepack): { script: ScriptChoice | null; scriptName: string | null } => {
  const choice = raw as { kind?: unknown; edition?: unknown; raw?: unknown } | null;
  if (choice?.kind === 'edition') {
    const own = pack.scripts?.find((s) => s.id === choice.edition);
    return own
      ? { script: { kind: 'edition', edition: own.id }, scriptName: own.name }
      : { script: null, scriptName: null };
  }
  if (choice?.kind === 'custom' && Array.isArray(choice.raw)) {
    const parsed = parseScript(choice.raw, pack);
    if (parsed.ok)
      return { script: { kind: 'custom', raw: choice.raw }, scriptName: parsed.script.name ?? 'Custom script' };
  }
  return { script: null, scriptName: null };
};

/** The table in a state, in this rulepack's terms. A character the pack lacks is left out of its seat and named. */
export const readState = (raw: unknown, pack: Rulepack): Sighting => {
  if (!raw || typeof raw !== 'object')
    return {
      ok: false,
      reason: 'That is not a grimoire state: paste the line its State pane copies, or open an exported game.',
    };
  const record = raw as { format?: unknown; game?: unknown };
  const body = (record.format === 'grimoire.state' ? record.game : raw) as {
    name?: unknown;
    pack?: unknown;
    seats?: unknown;
    script?: unknown;
  } | null;
  if (!body || typeof body !== 'object' || !Array.isArray(body.seats))
    return { ok: false, reason: 'There are no seats in that.' };
  const byId = new Map(
    pack.characters.flatMap(
      (c) =>
        [
          [plain(c.id), c.id],
          [plain(c.name), c.id],
        ] as [string, string][],
    ),
  );
  const unknown = new Set<string>(),
    names = new Map<string, number>();
  const seats = body.seats
    .filter((seat): seat is Record<string, unknown> => !!seat && typeof seat === 'object')
    .map((seat, n): CheckpointSeat => {
      const given = typeof seat['character'] === 'string' && seat['character'] ? seat['character'] : null,
        character = given ? (byId.get(plain(given)) ?? null) : null;
      if (given && !character) unknown.add(given);
      // A checkpoint knows a seat by its name, so two of one name are told apart.
      const base = typeof seat['name'] === 'string' && seat['name'].trim() ? seat['name'].trim() : 'Seat ' + (n + 1),
        count = (names.get(base) ?? 0) + 1;
      names.set(base, count);
      const reminders = Array.isArray(seat['reminders']) ? seat['reminders'] : [];
      return {
        name: count > 1 ? base + ' (' + count + ')' : base,
        character,
        alignment: typeof seat['alignment'] === 'string' && seat['alignment'] ? seat['alignment'] : null,
        alive: seat['dead'] !== true,
        droisoned: reminders.some(
          (r) => !!r && typeof r === 'object' && DROISON.test(String((r as { text?: unknown }).text ?? '')),
        ),
      };
    });
  if (seats.length === 0) return { ok: false, reason: 'There are no seats in that.' };
  const game = typeof body.name === 'string' && body.name ? body.name : null;
  const { script, scriptName } = scriptIn(body.script, pack);
  return {
    ok: true,
    label: game ?? 'grimoire',
    game: typeof body.pack === 'string' ? body.pack : null,
    seats,
    unknown: [...unknown],
    script,
    scriptName,
  };
};
