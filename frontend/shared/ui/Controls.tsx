// The small controls both sites draw their forms with.

import type { ReactNode } from 'react';

export type Option<T> = { value: T; label: ReactNode };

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

/** A labelled row of a form. */
export const Field = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <div className="field">
    <span className="field-label">{label}</span>
    {children}
  </div>
);

/** A key, drawn as one. Nothing when the action has no key. */
export const Kbd = ({ children }: { children: ReactNode }) => (children ? <kbd>{children}</kbd> : null);
