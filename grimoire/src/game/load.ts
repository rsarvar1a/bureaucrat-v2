import { parseScript, type ParsedScript } from '../pack/script';
import type { Rulepack } from '../pack/types';

export type Loaded = { ok: true; raw: unknown[]; script: ParsedScript } | { ok: false; reason: string };

/** A script from the text of a file, a paste or a fetched page, read against the rulepack in use. */
export const readScript = (text: string, pack: Rulepack): Loaded => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'That is not JSON. A script is a .json file: a list of characters.' };
  }
  const parsed = parseScript(raw, pack);
  if (!parsed.ok) return parsed;
  if (parsed.script.characters.length === 0) return { ok: false, reason: 'That script has no characters on it.' };
  return { ok: true, raw: raw as unknown[], script: parsed.script };
};

/**
 * A script from a URL, fetched by the browser itself. A host that does not allow other sites to
 * read it fails here in a way the browser will not explain, so the refusal says what to do next.
 */
export const fetchScript = async (url: string, pack: Rulepack): Promise<Loaded> => {
  let target: URL;
  try {
    target = new URL(url.trim());
  } catch {
    return { ok: false, reason: 'That is not a web address.' };
  }
  if (target.protocol !== 'https:' && target.protocol !== 'http:') {
    return { ok: false, reason: 'Only http and https addresses can be loaded.' };
  }
  let response: Response;
  try {
    response = await fetch(target, { headers: { Accept: 'application/json' } });
  } catch {
    return {
      ok: false,
      reason:
        'The browser could not read that address. The site may be down, or may not let other sites fetch from it; download the file and upload it, or paste its contents.',
    };
  }
  if (!response.ok) return { ok: false, reason: `That address answered ${response.status}.` };
  return readScript(await response.text(), pack);
};
