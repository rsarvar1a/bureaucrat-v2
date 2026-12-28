import { normalizeId, type Team } from '../../../../../frontend/shared/clocktower/characters';
import { parseScript } from '../../../../../frontend/shared/clocktower/parse';

/** A character as a bot is told it. `ability` is there only where the script's own JSON states one. */
export type ShownCharacter = { id: string; name: string; team: Team | 'unknown'; ability?: string };

type Stored = { name: string | null; author: string | null; link: string | null; json: unknown };

// A homebrew character carries its ability in the script; an official one leaves
// it to whoever reads the id, so nothing is guessed here.
const abilitiesIn = (json: unknown): Map<string, string> => {
  const stated = new Map<string, string>();
  if (!Array.isArray(json)) return stated;

  for (const entry of json) {
    if (!entry || typeof entry !== 'object') continue;
    const { id, ability } = entry as Record<string, unknown>;
    if (typeof id !== 'string' || typeof ability !== 'string' || !ability.trim()) continue;
    stated.set(normalizeId(id), ability.trim());
  }
  return stated;
};

/** The characters a script's JSON lists, in its order. None where there is no JSON, or it does not parse. */
export const charactersIn = (json: unknown): ShownCharacter[] => {
  if (json === null || json === undefined) return [];
  const parsed = parseScript(json);
  if (!parsed.ok) return [];

  const stated = abilitiesIn(json);
  return parsed.script.characters.map(({ id, name, team }) => {
    const ability = stated.get(id);
    return ability ? { id, name, team, ability } : { id, name, team };
  });
};

/** The snapshot's `script`: what the game is played on, for a seat that cannot open the PDF. */
export const scriptShown = (script: Stored | undefined) =>
  script
    ? { name: script.name, author: script.author, link: script.link, characters: charactersIn(script.json) }
    : null;
