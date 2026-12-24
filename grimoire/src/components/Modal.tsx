import type { ReactNode } from 'react';
import { useUi } from '../store/ui';

type Props = {
  title: ReactNode;
  subtitle?: ReactNode;
  size?: 'narrow' | 'wide';
  footer?: ReactNode;
  children: ReactNode;
};

/** A pane over the grimoire, which stays in sight behind it. A click outside closes it. */
export const Modal = ({ title, subtitle, size = 'narrow', footer, children }: Props) => {
  const close = useUi((state) => state.close);
  return (
    <div className="backdrop" onPointerDown={(event) => event.target === event.currentTarget && close()}>
      <section className="pane" data-size={size} role="dialog" aria-modal="true">
        <header className="pane-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          <button className="ghost" onClick={close} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="pane-body">{children}</div>
        {footer && <footer className="pane-foot">{footer}</footer>}
      </section>
    </div>
  );
};
