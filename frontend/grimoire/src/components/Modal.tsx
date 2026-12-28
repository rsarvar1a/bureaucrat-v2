import type { ReactNode } from 'react';
import { useUi } from '../store/ui';

type Props = {
  /** Left out, the pane has no header at all: it is a box of whatever is in it, closed by a click outside or the close key. */
  title?: ReactNode;
  /** In place of a title: what the head holds (the library's tabs), named by `label`. */
  head?: ReactNode;
  label?: string;
  /** `broad` is `wide` that, on a screen wider than it is tall, takes more of the width. */
  size?: 'narrow' | 'wide' | 'broad';
  footer?: ReactNode;
  children: ReactNode;
};

/** A pane over the grimoire, which stays in sight behind it. A click outside closes it. */
export const Modal = ({ title, head, label, size = 'narrow', footer, children }: Props) => {
  const close = useUi((state) => state.close);
  const kind = useUi((state) => state.pane?.kind);
  return (
    <div className="backdrop" onPointerDown={(event) => event.target === event.currentTarget && close()}>
      <section
        className="pane"
        data-pane={kind}
        data-size={size}
        data-bare={(title === undefined && head === undefined) || undefined}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        {(title !== undefined || head !== undefined) && (
          <header className="pane-head">
            {head ?? <h2>{title}</h2>}
            <button className="ghost" onClick={close} aria-label="Close">
              ✕
            </button>
          </header>
        )}
        <div className="pane-body">{children}</div>
        {footer && <footer className="pane-foot">{footer}</footer>}
      </section>
    </div>
  );
};
