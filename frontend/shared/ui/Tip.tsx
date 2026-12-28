// A card beside whatever the pointer is resting on: a picture, a name and a few words (`useTip`), or
// anything else (`useCard`). Drawn on the page, not in whatever holds the thing, so nothing clips it.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export type TipCard = { icon: ReactNode; name: string; body?: ReactNode };
type Tip<T> = { subject: T; x: number; top: number; bottom: number };

/** How long a card takes to go, so it can be seen going. */
const TIP_OUT = 130;

export type TipHandlers = {
  onPointerEnter: (event: { currentTarget: Element }) => void;
  onPointerLeave: () => void;
  onPointerDown: () => void;
  onFocus: (event: { currentTarget: Element }) => void;
  onBlur: () => void;
};

export type CardOptions = {
  /** How long the pointer rests before the card comes, where things are passed over on the way elsewhere. */
  delay?: number;
  /** Whether there is a pointer to rest at all: a finger has none, and a tap would leave the card up over what it opened. */
  live?: () => boolean;
  /** A class of its own beside `tip`, for a card that is not a picture and a name. */
  look?: string;
  /** Half the widest the card gets, which is how far its middle is kept from the window's edges. */
  half?: number;
  /** Always under the thing, never over it: for a card that may be tall. */
  below?: boolean;
};

/**
 * A card for whichever thing the pointer is on, holding whatever `draw` gives. Spread
 * `over(subject)` on each and draw `card` once. It comes in when the pointer does and goes when it
 * goes, or when the thing is pressed. `draw` is told the height there is for it (`room`), so a
 * list can stop short of the window's edge.
 */
export const useCard = <T,>(
  draw: (subject: T, room: number) => ReactNode,
  { delay = 0, live = () => true, look, half = 200, below = false }: CardOptions = {},
): { over: (subject: T | null | undefined) => TipHandlers | undefined; card: ReactNode } => {
  const [tip, setTip] = useState<Tip<T> | null>(null);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const hide = () => {
    clearTimeout(timer.current);
    setLeaving(true);
    timer.current = window.setTimeout(() => setTip(null), TIP_OUT);
  };
  const over = (subject: T | null | undefined): TipHandlers | undefined => {
    if (subject === null || subject === undefined || !live()) return undefined;
    const show = ({ currentTarget }: { currentTarget: Element }) => {
      clearTimeout(timer.current);
      const reveal = () => {
        const box = currentTarget.getBoundingClientRect();
        setLeaving(false);
        setTip({ subject, x: box.left + box.width / 2, top: box.top, bottom: box.bottom });
      };
      if (delay > 0) timer.current = window.setTimeout(reveal, delay);
      else reveal();
    };
    return { onPointerEnter: show, onPointerLeave: hide, onPointerDown: hide, onFocus: show, onBlur: hide };
  };

  let card: ReactNode = null;
  if (tip) {
    const above = !below && tip.top > 190,
      room = (above ? tip.top : window.innerHeight - tip.bottom) - 20;
    card = createPortal(
      <div
        className={'tip' + (look ? ' ' + look : '')}
        role="tooltip"
        data-above={above || undefined}
        data-leaving={leaving || undefined}
        style={{
          left: Math.min(Math.max(tip.x, half), window.innerWidth - half),
          top: above ? tip.top - 10 : tip.bottom + 10,
        }}
      >
        {draw(tip.subject, room)}
      </div>,
      document.body,
    );
  }
  return { over, card };
};

/**
 * The card of a picture, a name and a few words. It comes in after `delay`; `live` says whether
 * there is a pointer to rest at all.
 */
export const useTip = <T,>(
  draw: (subject: T) => TipCard,
  delay = 0,
  live: () => boolean = () => true,
): { over: (subject: T | null | undefined) => TipHandlers | undefined; card: ReactNode } =>
  useCard<T>(
    (subject) => {
      const drawn = draw(subject);
      return (
        <>
          <span className="tip-icon">{drawn.icon}</span>
          <div>
            <strong>{drawn.name}</strong>
            {drawn.body && <p>{drawn.body}</p>}
          </div>
        </>
      );
    },
    { delay, live },
  );
