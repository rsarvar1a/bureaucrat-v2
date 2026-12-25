import type { CSSProperties } from 'react';
import { CURVED_UP_TO } from '../game/reminders';
import { alignmentOf, iconsOf } from '../pack/rules';
import type { Character } from '../pack/types';
import { usePack } from '../store/hooks';
import { Icon } from './Icon';

/** Body type in its own casing runs narrower than the token names' capitals, so it can stand larger. */
const sizeFor = (length: number): number =>
  length <= 6 ? 19 : length <= 9 ? 17 : length <= 12 ? 14.5 : length <= 16 ? 12 : length <= 20 ? 10 : 8.6;

/**
 * A reminder token: a small disc with its character's picture in the middle and the words round
 * the bottom edge. A custom one has no picture; short, it is written the same way, and long, the
 * words fill the disc instead.
 */
export const ReminderToken = ({
  character,
  text,
  size,
}: {
  character: Character | null;
  text: string;
  size?: number;
}) => {
  const pack = usePack();
  const curved = character !== null || text.length <= CURVED_UP_TO;
  return (
    <span
      className="rtoken"
      style={size ? ({ '--rtoken': `${size}px` } as CSSProperties) : undefined}
      data-custom={character === null || undefined}
      data-character={character?.id}
      data-team={character?.team}
    >
      {character && <Icon sources={iconsOf(pack, character, alignmentOf(pack, character, null))} />}
      {curved ? (
        <svg className="token-name rtoken-name" viewBox="0 0 100 100" aria-hidden="true">
          <text style={{ fontSize: sizeFor(text.length) }}>
            <textPath href="#reminder-arc" startOffset="50%" textAnchor="middle">
              {text}
            </textPath>
          </text>
        </svg>
      ) : (
        <span className="rtoken-text" style={{ fontSize: `calc(var(--rtoken) * ${text.length > 40 ? 0.11 : 0.14})` }}>
          {text}
        </span>
      )}
    </span>
  );
};
