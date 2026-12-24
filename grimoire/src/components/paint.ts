import type { CSSProperties } from 'react';
import { alignmentColors, typeColor } from '../pack/rules';
import type { Alignment, Rulepack } from '../pack/types';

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
