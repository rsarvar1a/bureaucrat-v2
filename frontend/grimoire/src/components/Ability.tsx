import { type ReactNode } from 'react';
import { Ability } from '@shared/sheet/Sheet';
import { useTip, type TipHandlers } from '@shared/ui/Tip';
import { isTouch } from '../store/screen';
import { alignmentOf, describe, iconsOf } from '../pack/rules';
import type { Character } from '../pack/types';
import { usePack } from '../store/hooks';
import { Icon } from './Icon';

export { Ability };

/**
 * A character's card, beside the token the pointer is on: its picture, name and ability
 * (`shared/ui/Tip.tsx`, which Feynmann's timeline uses too). Spread `over(character)` on each token
 * and draw `card` once. A finger has nothing to rest on a token with, so a touch screen shows none.
 */
export const useAbilityTip = (
  delay = 0,
): { over: (character: Character | null) => TipHandlers | undefined; card: ReactNode } => {
  const pack = usePack();
  return useTip<Character>(
    (character) => {
      const ability = describe(pack, character).ability;
      return {
        icon: <Icon sources={iconsOf(pack, character, alignmentOf(pack, character, null))} />,
        name: character.name,
        body: ability ? <Ability text={ability} /> : undefined,
      };
    },
    delay,
    () => !isTouch(),
  );
};
