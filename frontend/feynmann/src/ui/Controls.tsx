// The small controls, which are the grimoire's (`shared/ui/Controls.tsx`), and a box to tick.

import type { ReactNode } from 'react';

export { Field, Kbd, Segmented } from '@shared/ui/Controls';

/** A box to tick, with its words. */
export const Check = ({
  checked,
  onChange,
  children,
  title,
  role,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  title?: string;
  role?: string;
}) => (
  <label className="check" title={title}>
    <input type="checkbox" data-role={role} checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{children}</span>
  </label>
);
