// A character's picture on a small token, as the grimoire draws one. A character with no picture
// gets its initial, so every name still has a mark beside it.

import type { ReactNode } from 'react';
import { useTip, type TipHandlers } from '@shared/ui/Tip';
import { characterOf, imageOf, toneColor, typeOf, type Character, type Rulepack } from '../pack/types';

type Props = {
  pack: Rulepack;
  id: string | null | undefined;
  size?: number;
  /** What brings the character's card up, where there is one (`useCharacterTip`); else its name is the tooltip. */
  tip?: (character: Character) => TipHandlers | undefined;
};

export const Art = ({ pack, id, size = 28, tip }: Props) => {
  const character = characterOf(pack, id ?? null);
  if (!character) return null;
  const picture = imageOf(pack, character.id);
  return (
    <span
      className="art"
      style={{ width: size, height: size, fontSize: size * 0.5, borderColor: toneColor(typeOf(pack, character.id)) }}
      title={tip ? undefined : character.name}
      {...tip?.(character)}
    >
      {picture ? <img src={picture} alt="" /> : character.name.slice(0, 1)}
    </span>
  );
};

/**
 * A character's card, shown when the pointer has rested on its token: the grimoire's
 * (`shared/ui/Tip.tsx`). Spread `over(character)` on a token, or hand `over` to an `Art`, and draw
 * `card` once.
 */
export const useCharacterTip = (
  pack: Rulepack,
  delay = 450,
): { over: (character: Character | null | undefined) => TipHandlers | undefined; card: ReactNode } =>
  useTip<Character>(
    (character) => ({
      icon: <Art pack={pack} id={character.id} size={54} />,
      name: character.name,
      body: character.ability || undefined,
    }),
    delay,
  );
