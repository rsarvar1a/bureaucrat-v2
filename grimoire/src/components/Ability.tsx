import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { isTouch } from '../store/screen';
import { createPortal } from 'react-dom';
import { alignmentOf, describe, iconsOf } from '../pack/rules';
import type { Character } from '../pack/types';
import { usePack } from '../store/hooks';
import { Icon } from './Icon';

/**
 * An ability as it is written everywhere: its `[setup text]` in bold. A `b` and not a `strong`,
 * which is what a name is and is styled as one wherever it stands: this is only its sentence, heavier.
 */
export const Ability = ({ text }: { text: string }) => (
  <>
    {text.split(/(\[[^\]]*\])/).map((part, index) =>
      index % 2 ? (
        <b key={index} className="stress">
          {part}
        </b>
      ) : (
        <Fragment key={index}>{part}</Fragment>
      ),
    )}
  </>
);

type Tip = { character: Character; x: number; top: number; bottom: number };

/** How long a card takes to go, so it can be seen going. */
const TIP_OUT = 130;

/**
 * A character's card, beside the token the pointer is on: its picture, name and ability. Drawn on
 * the page, not in whatever holds the token, so nothing clips it.
 */
const AbilityCard = ({ tip, leaving }: { tip: Tip; leaving: boolean }) => {
  const pack = usePack();
  const info = describe(pack, tip.character);
  const above = tip.top > 190;
  return createPortal(
    <div
      className="tip"
      role="tooltip"
      data-above={above || undefined}
      data-leaving={leaving || undefined}
      style={{
        left: Math.min(Math.max(tip.x, 200), window.innerWidth - 200),
        top: above ? tip.top - 10 : tip.bottom + 10,
      }}
    >
      <span className="tip-icon">
        <Icon sources={iconsOf(pack, tip.character, alignmentOf(pack, tip.character, null))} />
      </span>
      <div>
        <strong>{tip.character.name}</strong>
        {info.ability && (
          <p>
            <Ability text={info.ability} />
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
};

type Handlers = {
  onPointerEnter: (event: { currentTarget: HTMLElement }) => void;
  onPointerLeave: () => void;
  onPointerDown: () => void;
  onFocus: (event: { currentTarget: HTMLElement }) => void;
  onBlur: () => void;
};

/**
 * The card for whichever token the pointer is on. Spread `over(character)` on each token and draw
 * `card` once. It comes in when the pointer does (after `delay`, where tokens are passed over on
 * the way to somewhere else) and goes when it goes, or when the token is pressed.
 */
export const useAbilityTip = (
  delay = 0,
): { over: (character: Character | null) => Handlers | undefined; card: ReactNode } => {
  const [tip, setTip] = useState<Tip | null>(null);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const hide = () => {
    clearTimeout(timer.current);
    setLeaving(true);
    timer.current = window.setTimeout(() => setTip(null), TIP_OUT);
  };
  const over = (character: Character | null): Handlers | undefined => {
    // A finger has nothing to rest on a token with: a tap would leave the card up over whatever it opened.
    if (!character || isTouch()) return undefined;
    const show = ({ currentTarget }: { currentTarget: HTMLElement }) => {
      clearTimeout(timer.current);
      const reveal = () => {
        const box = currentTarget.getBoundingClientRect();
        setLeaving(false);
        setTip({ character, x: box.left + box.width / 2, top: box.top, bottom: box.bottom });
      };
      if (delay > 0) timer.current = window.setTimeout(reveal, delay);
      else reveal();
    };
    return { onPointerEnter: show, onPointerLeave: hide, onPointerDown: hide, onFocus: show, onBlur: hide };
  };
  return { over, card: tip ? <AbilityCard tip={tip} leaving={leaving} /> : null };
};
