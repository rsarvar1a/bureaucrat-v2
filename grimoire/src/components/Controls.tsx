import type { ReactNode } from 'react';
import { lifeOf, setAlignment, setLife, type Life } from '../game/reduce';
import type { Alignment, Seat } from '../game/types';
import { apply } from '../store/games';

type Option<T> = { value: T; label: ReactNode };

/** A row of buttons of which one is on. */
export const Segmented = <T,>({
  options,
  value,
  onChange,
  label,
}: {
  options: Option<NoInfer<T>>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) => (
  <div className="segmented" role="radiogroup" aria-label={label}>
    {options.map((option, index) => (
      <button
        key={index}
        role="radio"
        aria-checked={option.value === value}
        data-on={option.value === value || undefined}
        onClick={() => onChange(option.value)}
      >
        {option.label}
      </button>
    ))}
  </div>
);

const LIVES: Option<Life>[] = [
  { value: 'alive', label: 'Alive' },
  { value: 'dead', label: 'Dead' },
  { value: 'spent', label: 'Dead, vote used' },
];

export const LifeControl = ({ seat }: { seat: Seat }) => (
  <Segmented
    label="Alive or dead"
    options={LIVES}
    value={lifeOf(seat)}
    onChange={(life) => apply((game) => setLife(game, seat.id, life))}
  />
);

const ALIGNMENTS: Option<Alignment | null>[] = [
  { value: null, label: 'As the character' },
  { value: 'good', label: 'Good' },
  { value: 'evil', label: 'Evil' },
];

export const AlignmentControl = ({ seat }: { seat: Seat }) => (
  <Segmented
    label="Alignment"
    options={ALIGNMENTS}
    value={seat.alignment}
    onChange={(alignment) => apply((game) => setAlignment(game, seat.id, alignment))}
  />
);

/** A labelled row of a form. */
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="field">
    <span className="field-label">{label}</span>
    {children}
  </div>
);

/** A key, drawn as one. Nothing when the action has no key. */
export const Kbd = ({ children }: { children: string }) => (children ? <kbd>{children}</kbd> : null);
