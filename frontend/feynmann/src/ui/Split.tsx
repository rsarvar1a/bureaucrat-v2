// The bar a dock is resized by.

/** A bar that is dragged: `move` is told where the pointer is, until it is let go. */
export const Handle = ({
  way,
  move,
  done,
  label,
}: {
  way: 'row' | 'column';
  move: (event: PointerEvent) => void;
  done: () => void;
  label: string;
}) => (
  <div
    className={'handle ' + way}
    role="separator"
    aria-label={label}
    aria-orientation={way === 'row' ? 'vertical' : 'horizontal'}
    onPointerDown={(down) => {
      down.preventDefault();
      const stop = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', stop);
        document.body.classList.remove('dragging');
        done();
      };
      document.body.classList.add('dragging');
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', stop);
    }}
  />
);
