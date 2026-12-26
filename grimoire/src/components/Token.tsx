import type { CSSProperties, ReactNode } from 'react';
import { alignmentOf, iconsOf } from '../pack/rules';
import type { Alignment, Character } from '../pack/types';
import { usePack } from '../store/hooks';
import { Icon } from './Icon';
import { marks, sideNumber, sideStyle } from './paint';
import { TypeMark } from './TypeMark';

/** The arc every token writes its name along; drawn once, at the root, and referred to by id. */
export const TokenDefs = () => (
  <svg className="token-defs" aria-hidden="true">
    <defs>
      <path id="token-arc" d="M 13 50 A 37 37 0 0 0 87 50" />
      {/* A reminder is small, so its words run nearer the edge and get more of it. */}
      <path id="reminder-arc" d="M 9 50 A 41 41 0 0 0 91 50" />
    </defs>
  </svg>
);

type Props = {
  character: Character | null;
  /** The seat's override; the character's own alignment when null. */
  alignment?: Alignment | null;
  size?: number;
  /** A number in the corner: a place in the night order, or how many are in the bag. */
  badge?: ReactNode;
  /** A marker for a character that changes the setup. */
  setup?: boolean;
  empty?: ReactNode;
  children?: ReactNode;
};

/** A character token: a disc, the character's picture and its name round the bottom edge. */
export const Token = ({ character, alignment = null, size, badge, setup, empty, children }: Props) => {
  const pack = usePack();
  const shown = alignmentOf(pack, character, alignment);
  const side = sideStyle(pack, shown);
  const state = marks(pack, character, alignment);
  const style = {
    ...side,
    ...(size ? ({ '--token': `${size}px` } as CSSProperties) : {}),
  };
  return (
    <span
      className="token"
      style={style}
      data-empty={!character || undefined}
      data-alignment={side ? (shown ?? undefined) : undefined}
      data-character={character?.id}
      data-team={character?.team}
      data-side-n={side ? sideNumber(pack, shown) : undefined}
      data-turned={state['data-turned']}
      data-setup={state['data-setup']}
    >
      {character ? (
        <>
          <Icon sources={iconsOf(pack, character, shown)} />
          <svg className="token-name" viewBox="0 0 100 100" aria-hidden="true">
            <text style={{ fontSize: character.name.length > 15 ? 10 : character.name.length > 11 ? 11.5 : 13.5 }}>
              <textPath href="#token-arc" startOffset="50%" textAnchor="middle">
                {character.name}
              </textPath>
            </text>
          </svg>
        </>
      ) : (
        <span className="token-empty">{empty}</span>
      )}
      {/* Its type's mark: drawn only where Settings asks for more than colour to tell types apart. */}
      {character && <TypeMark team={character.team} />}
      {setup && <span className="token-setup" title="Changes the setup" />}
      {badge !== undefined && badge !== null && <span className="token-badge">{badge}</span>}
      {children}
    </span>
  );
};
