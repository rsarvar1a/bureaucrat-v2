import type { CSSProperties } from 'react';
import { alignmentColors, alignmentOf, defaultAlignment, typeColor } from '../pack/rules';
import type { Alignment, Character, Rulepack } from '../pack/types';

/** The colour of a type, for whatever is drawn inside: `--team`. Nothing for a type with no colour. */
export const teamStyle = (pack: Rulepack, team: string | null | undefined): CSSProperties | undefined => {
  const color = typeColor(pack, team);
  return color ? ({ '--team': color } as CSSProperties) : undefined;
};

/** An alignment's colours, for whatever is drawn inside: `--side` is its own, `--side-tone` the theme's for it. */
export const sideStyle = (pack: Rulepack, alignment: Alignment | null | undefined): CSSProperties | undefined => {
  const colors = alignmentColors(pack, alignment);
  return colors ? ({ '--side': colors.own, '--side-tone': colors.tone } as CSSProperties) : undefined;
};

/**
 * What a character is, said on whatever is drawn for it, for a stylesheet of the user's own to
 * key on: which it is, its type, the side it is on and whether that is not the side it starts on
 * (`alignment` is a seat's override; left out, the character is as it comes). Nothing for no
 * character. These say what the element already shows, so put them only where the character is
 * shown: never on a seat while the grimoire is hidden.
 */
const NONE: {
  'data-character'?: string;
  'data-team'?: string;
  'data-alignment'?: string;
  'data-turned'?: true;
  'data-setup'?: true;
} = {};

export const marks = (pack: Rulepack, character: Character | null | undefined, alignment: Alignment | null = null) => {
  if (!character) return NONE;
  const side = alignmentOf(pack, character, alignment);
  return {
    'data-character': character.id,
    'data-team': character.team,
    'data-alignment': side ?? undefined,
    'data-turned': side !== defaultAlignment(pack, character.team) || undefined,
    'data-setup': character.setup || undefined,
  };
};
