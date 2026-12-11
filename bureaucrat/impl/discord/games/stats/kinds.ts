import { isVirtual } from '../../../../utilities/virtual';

/** Who is counted: people, and the bots that hold seats (ADR-008). */
export const KINDS = ['human', 'bot'] as const;
export type Kind = (typeof KINDS)[number];

/** A stored choice of kinds, or both when it holds none: a filter that shows nobody is no filter. */
export const parseKinds = (held: unknown): Kind[] => {
  const kinds = Array.isArray(held) ? KINDS.filter((kind) => held.includes(kind)) : [];
  return kinds.length > 0 ? kinds : [...KINDS];
};

export const kindOf = (member: bigint): Kind => (isVirtual(member) ? 'bot' : 'human');

export const ofKinds = <R extends { member: bigint }>(rows: R[], kinds: Kind[]): R[] =>
  kinds.length === KINDS.length ? rows : rows.filter((row) => kinds.includes(kindOf(row.member)));
