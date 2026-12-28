// A pane over the timeline, which stays in sight behind it: the grimoire's, class for class. A click
// outside or Escape closes it.

import { useEffect, type ReactNode } from 'react';

type Props = {
  title?: ReactNode;
  /** In place of the title: a pane whose head is something to type in. */
  head?: ReactNode;
  label: string;
  size?: 'narrow' | 'wide' | 'broad';
  kind?: string;
  footer?: ReactNode;
  close: () => void;
  children: ReactNode;
};

export const Modal = ({ title, head, label, size = 'narrow', kind, footer, close, children }: Props) => {
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [close]);
  return (
    <div className="backdrop" onPointerDown={(event) => event.target === event.currentTarget && close()}>
      <section className="pane" data-pane={kind} data-size={size} role="dialog" aria-modal="true" aria-label={label}>
        <header className="pane-head">
          {head ?? <h2>{title}</h2>}
          <button className="ghost" onClick={close} aria-label="Close" title="Close (Esc)">
            ✕
          </button>
        </header>
        <div className="pane-body">{children}</div>
        {footer && <footer className="pane-foot">{footer}</footer>}
      </section>
    </div>
  );
};
