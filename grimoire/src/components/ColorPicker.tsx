import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { hexToHsv, hsvToHex, parseHex, type Hsv } from '../game/color';

type Props = { label: string; value: string; onChange: (hex: string) => void };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const WIDTH = 232;
const HEIGHT = 236;

/**
 * A colour, shown as a swatch that opens its own picker beside it: a field of saturation and
 * value, a strip of hue, and the code to type. The picker lies over everything (a pane would cut
 * it off at its edge), so it is drawn on the page and placed by the swatch.
 */
export const ColorPicker = ({ label, value, onChange }: Props) => {
  const swatch = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  // Hue is kept here and not read back from the colour, or it would be lost on the way through grey.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [typed, setTyped] = useState(value);
  const open = at !== null;

  // A colour changed from outside (a theme loaded, a reset) is the picker's too.
  useEffect(() => {
    if (hsvToHex(hsv) !== value) setHsv(hexToHsv(value));
    setTyped(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `hsv` follows `value`, not the other way
  }, [value]);

  const close = () => setAt(null);
  const toggle = () => {
    if (open) return close();
    const rect = swatch.current!.getBoundingClientRect();
    const below = rect.bottom + 6 + HEIGHT <= window.innerHeight;
    setAt({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - WIDTH - 8)),
      top: below ? rect.bottom + 6 : Math.max(8, rect.top - 6 - HEIGHT),
    });
  };

  // It closes on a press anywhere else, and when what it hangs from moves under it.
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => {
      const target = event.target as Node;
      if (!box.current?.contains(target) && !swatch.current?.contains(target)) close();
    };
    const moved = (event: Event) => !box.current?.contains(event.target as Node) && close();
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('scroll', moved, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      document.removeEventListener('scroll', moved, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (open) box.current?.querySelector<HTMLElement>('.color-field')?.focus();
  }, [open]);

  const pick = (next: Hsv) => {
    setHsv(next);
    onChange(hsvToHex(next));
  };

  /** A drag across one of the two surfaces: `place` is told where on it the pointer is, 0 to 1 each way. */
  const drag = (place: (x: number, y: number) => void) => ({
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      const rect = event.currentTarget.getBoundingClientRect();
      place(clamp((event.clientX - rect.left) / rect.width), clamp((event.clientY - rect.top) / rect.height));
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const rect = event.currentTarget.getBoundingClientRect();
      place(clamp((event.clientX - rect.left) / rect.width), clamp((event.clientY - rect.top) / rect.height));
    },
  });

  const arrows = (step: (dx: number, dy: number) => void) => (event: KeyboardEvent) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!move) return;
    event.preventDefault();
    step(move[0]! * (event.shiftKey ? 5 : 1), move[1]! * (event.shiftKey ? 5 : 1));
  };

  return (
    <>
      <button
        ref={swatch}
        type="button"
        className="color-swatch"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-open={open || undefined}
        style={{ background: value }}
        onClick={toggle}
      />
      {at &&
        createPortal(
          <div
            ref={box}
            className="color-picker"
            role="dialog"
            aria-label={`${label} colour`}
            style={{ left: at.left, top: at.top, width: WIDTH }}
            // The close key is the picker's while it is open, not the pane's behind it.
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              event.stopPropagation();
              close();
              swatch.current?.focus();
            }}
          >
            <div
              className="color-field"
              role="slider"
              tabIndex={0}
              aria-label="Saturation and brightness"
              aria-valuetext={`${Math.round(hsv.s * 100)}% saturation, ${Math.round(hsv.v * 100)}% brightness`}
              style={{ ['--hue' as string]: hsv.h }}
              {...drag((x, y) => pick({ ...hsv, s: x, v: 1 - y }))}
              onKeyDown={arrows((dx, dy) => pick({ ...hsv, s: clamp(hsv.s + dx / 100), v: clamp(hsv.v - dy / 100) }))}
            >
              <span style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: value }} />
            </div>
            <div
              className="color-hue"
              role="slider"
              tabIndex={0}
              aria-label="Hue"
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(hsv.h)}
              {...drag((x) => pick({ ...hsv, h: Math.min(359.9, x * 360) }))}
              onKeyDown={arrows((dx, dy) => pick({ ...hsv, h: Math.min(359.9, Math.max(0, hsv.h + (dx || dy) * 2)) }))}
            >
              <span style={{ left: `${(hsv.h / 360) * 100}%`, background: `hsl(${hsv.h} 100% 50%)` }} />
            </div>
            <label className="color-hex">
              <span>Hex</span>
              <input
                type="text"
                spellCheck={false}
                autoComplete="off"
                maxLength={7}
                value={typed}
                data-invalid={parseHex(typed) === null || undefined}
                onChange={(event) => {
                  setTyped(event.target.value);
                  const hex = parseHex(event.target.value);
                  // Six digits are a colour; three might be the start of six, so they wait for the field to be left.
                  if (hex && event.target.value.replace('#', '').length === 6) {
                    setHsv(hexToHsv(hex));
                    onChange(hex);
                  }
                }}
                onBlur={() => {
                  const hex = parseHex(typed);
                  if (hex && hex !== value) {
                    setHsv(hexToHsv(hex));
                    onChange(hex);
                  }
                  setTyped(hex ?? value);
                }}
                onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
              />
            </label>
          </div>,
          document.body,
        )}
    </>
  );
};
