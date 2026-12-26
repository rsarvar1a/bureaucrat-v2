import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { TeamGroup } from '../game/script';
import { alignmentLabel, describe, nextAlignment } from '../pack/rules';
import type { Alignment, Character } from '../pack/types';
import { usePack } from '../store/hooks';
import { COMPACT } from '../store/screen';
import { useAbilityTip } from './Ability';
import { sideStyle, teamStyle } from './paint';
import { Token } from './Token';

/** Between two tokens of a group, and between one group and the next. */
const GAP = 14;
const BLOCK_GAP = 26;
const MIN_SIZE = 60;
const MAX_SIZE = 124;
/** A box of at least this many characters has a field to search them by; the field takes this much height. */
const SEARCH_FROM = 8;
const SEARCH_HEIGHT = 46;

/** The characters whose name has every word of what was typed, in their groups; all of them for nothing typed. */
export const searchGroups = (groups: TeamGroup[], query: string): TeamGroup[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return groups;
  return groups.map((group) => ({
    ...group,
    characters: group.characters.filter((character) => {
      const name = character.name.toLowerCase();
      return words.every((word) => name.includes(word));
    }),
  }));
};

/** The shape a box tries for, width over height. */
const ASPECT = 1.6;

/**
 * How many tokens to a row for a group of `count`, so that its rows come out as even as they can:
 * eleven that would break ten and one are laid six and five instead.
 */
export const columnsFor = (count: number, fit: number): number => {
  const most = Math.max(1, fit);
  return Math.ceil(count / Math.ceil(count / most));
};

export type BoxLayout = { size: number; columns: number[]; width: number; height: number };

/**
 * How to lay groups of `counts` tokens into a box no bigger than `width` by `height`: the widest
 * row is chosen so the whole comes nearest a pleasant rectangle, and then the tokens are drawn as
 * large as fit, so a box of few tokens is a box of big ones. Only when the smallest tokens still do
 * not fit is the box taller than `height`, and whoever draws it scrolls.
 */
export const boxLayout = (counts: number[], width: number, height: number): BoxLayout => {
  const groups = counts.length;
  let best: (BoxLayout & { score: number }) | null = null;
  for (let cap = 1; cap <= Math.max(1, ...counts); cap++) {
    const columns = counts.map((count) => columnsFor(count, cap));
    const across = Math.max(1, ...columns);
    if (across !== cap && cap !== 1) continue;
    const rows = counts.reduce((sum, count, index) => sum + Math.ceil(count / columns[index]!), 0);
    const spacing = (rows - groups) * GAP + Math.max(0, groups - 1) * BLOCK_GAP;
    const fits = Math.min((width - (across - 1) * GAP) / across, (height - spacing) / Math.max(rows, 1));
    const size = Math.floor(Math.min(MAX_SIZE, Math.max(MIN_SIZE, fits)));
    const w = across * size + (across - 1) * GAP;
    const h = rows * size + spacing;
    if (w > width && cap !== 1) continue;
    // Shape first, but not at any price: a strip of tiny tokens loses to a squarer box of big ones.
    const score =
      Math.abs(Math.log(w / h / ASPECT)) + 2 * Math.log(MAX_SIZE / size) + (2 * Math.max(0, h - height)) / height;
    if (!best || score < best.score - 1e-9 || (Math.abs(score - best.score) <= 1e-9 && size > best.size))
      best = { size, columns, width: w, height: h, score };
  }
  return best ?? { size: MIN_SIZE, columns: [], width: 0, height: 0 };
};

const subscribe = (notify: () => void) => {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
};

/** The room a pane has for a box: the window, less the toolbar, the pane's own edges and `reserve`. */
const useRoom = (reserve: number): { width: number; height: number } => {
  const key = useSyncExternalStore(subscribe, () => `${window.innerWidth}x${window.innerHeight}`);
  const [w = 0, h = 0] = key.split('x').map(Number);
  // A small screen has a dock at its foot as well, which a pane keeps clear of.
  const dock = window.matchMedia(COMPACT).matches ? 44 : 0;
  return { width: Math.min(928, w - 24) - 34, height: h - 74 - 34 - dock - reserve };
};

type Props = {
  groups: TeamGroup[];
  /** Whether a character is picked, or how many of it are. */
  picked?: (character: Character) => number | boolean;
  onPick: (character: Character, event: { shift: boolean }) => void;
  /** The alignment every token is drawn in, or one character's own answer; null is the character's own. */
  alignment?: Alignment | null | ((character: Character) => Alignment | null);
  /** A last token, in a group of its own, that means none of them. */
  none?: { label: string; onPick: () => void };
  /** Given, the box has a button that takes every choice back; null while there is nothing to take back. */
  onClear?: (() => void) | null;
  /** How much of the pane's height something else takes: a footer. */
  reserve?: number;
};

/**
 * A box of tokens to choose from and nothing else: no title and no headings. Each team is a block
 * of its own, centred and as near a rectangle as its number allows, with a gap between blocks; the
 * box as a whole keeps a pleasant shape (`boxLayout`). A token under the pointer says what it does.
 */
export const TokenBox = ({ groups, picked, onPick, alignment = null, none, onClear, reserve = 0 }: Props) => {
  const pack = usePack();
  const total = groups.reduce((sum, group) => sum + group.characters.length, 0);
  const searchable = total >= SEARCH_FROM;
  const [query, setQuery] = useState('');
  const tools = searchable || onClear !== undefined;
  const room = useRoom(reserve + (tools ? SEARCH_HEIGHT : 0));
  const { over, card } = useAbilityTip(300);
  const shown = searchGroups(groups, searchable ? query : '').filter((group) => group.characters.length > 0);
  const found = shown.flatMap((group) => group.characters);
  const sized = (of: TeamGroup[]) =>
    boxLayout([...of.map((group) => group.characters.length), ...(none ? [1] : [])], room.width, room.height);
  // While a search narrows it the box keeps the size it had whole, and its tokens theirs, so the
  // field stays under the hand that is typing in it and nothing jumps about as letters are added.
  const whole = sized(groups.filter((group) => group.characters.length > 0));
  const searching = searchable && query.trim() !== '';
  const fitted = sized(shown);
  const layout = searching
    ? { ...whole, columns: shown.map((group) => columnsFor(group.characters.length, Math.max(1, ...whole.columns))) }
    : fitted;
  const { size } = layout;
  // How tall the box stood before the search began, as it was drawn.
  const box = useRef<HTMLDivElement>(null);
  const boxHeight = useRef(0);
  useLayoutEffect(() => {
    if (!searching && box.current) boxHeight.current = box.current.offsetHeight;
  });
  const widthOf = (columns: number) => columns * size + (columns - 1) * GAP;

  return (
    <div
      ref={box}
      className="token-box"
      style={{
        gap: BLOCK_GAP,
        width: Math.max(layout.width, searchable ? 220 : 0),
        minHeight: searching ? boxHeight.current : undefined,
      }}
    >
      {tools && (
        <div className="token-tools">
          {onClear !== undefined && (
            <button
              className="ghost icon-button"
              aria-label="Clear"
              title="Clear them all"
              disabled={!onClear}
              onClick={() => onClear?.()}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
              </svg>
            </button>
          )}
          {searchable && (
            <input
              type="search"
              className="token-search"
              placeholder={`Search ${total} characters`}
              aria-label="Search the characters"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                // Esc empties the field before it closes the pane; Enter takes the one character left.
                if (event.key === 'Escape' && query) {
                  event.stopPropagation();
                  setQuery('');
                }
                if (event.key === 'Enter' && found.length === 1) onPick(found[0]!, { shift: event.shiftKey });
              }}
            />
          )}
        </div>
      )}
      {searchable && query.trim() && found.length === 0 && <p className="muted">No character is called that.</p>}
      {shown.map((group, index) => (
        <div
          key={group.team}
          className="token-group"
          data-team={group.team}
          style={{ ...teamStyle(pack, group.team), width: widthOf(layout.columns[index] ?? 1), gap: GAP }}
        >
          {group.characters.map((character) => {
            const count = picked?.(character) ?? false;
            return (
              <button
                key={character.id}
                className="token-button"
                data-picked={!!count || undefined}
                aria-label={character.name}
                {...over(character)}
                onClick={(event) => onPick(character, { shift: event.shiftKey })}
                onContextMenu={(event) => {
                  event.preventDefault();
                  onPick(character, { shift: true });
                }}
              >
                <Token
                  character={character}
                  alignment={typeof alignment === 'function' ? alignment(character) : alignment}
                  size={size}
                  setup={describe(pack, character).setup}
                  badge={typeof count === 'number' && count > 1 ? `×${count}` : undefined}
                />
              </button>
            );
          })}
        </div>
      ))}
      {none && (
        <div className="token-group" style={{ width: size }}>
          <button className="token-button" aria-label={none.label} title={none.label} onClick={none.onPick}>
            <Token character={null} size={size} empty="✕" />
          </button>
        </div>
      )}
      {card}
    </div>
  );
};

/** The height a pane's footer takes, for a box to leave free. */
export const FOOTER = 58;

/**
 * One button that goes Default, then each of the pack's alignments, and round again: the
 * alignment the tokens above are chosen in. A pack with no alignments has no such button.
 */
export const AlignmentCycle = ({
  value,
  onChange,
}: {
  value: Alignment | null;
  onChange: (alignment: Alignment | null) => void;
}) => {
  const pack = usePack();
  if (pack.alignments.length === 0) return null;
  const side = sideStyle(pack, value);
  return (
    <button
      className="cycle"
      style={side}
      data-alignment={side ? (value ?? undefined) : undefined}
      onClick={() => onChange(nextAlignment(pack, value))}
      title="Alignment"
    >
      {alignmentLabel(pack, value)}
    </button>
  );
};
