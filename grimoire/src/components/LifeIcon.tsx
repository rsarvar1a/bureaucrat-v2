import { useState, type ReactNode } from 'react';
import type { Life } from '../game/reduce';
import { usePack } from '../store/hooks';

/**
 * What the town square shows for a seat: the rulepack's picture for alive, dead, or dead with the
 * vote spent. A change of state closes in over the old picture from the rim to the middle. A
 * pack that does not have all three has none, and `fallback` is drawn instead.
 */
export const LifeIcon = ({ life, fallback }: { life: Life; fallback: ReactNode }) => {
  const pack = usePack();
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(life);
  const [under, setUnder] = useState<Life | null>(null);
  // The state changed: keep the old picture beneath while the new one closes over it.
  if (life !== shown) {
    setUnder(shown);
    setShown(life);
  }
  const source = (state: Life): string | undefined => {
    const ref = pack.life?.[state];
    return ref === undefined ? undefined : pack.images[ref];
  };
  if (failed || !source('alive') || !source('dead') || !source('spent')) return <>{fallback}</>;
  return (
    <span className="life">
      {under && <img key={`under-${under}`} className="life-icon" src={source(under)} alt="" draggable={false} />}
      <img
        key={shown}
        className="life-icon"
        data-arriving={under ? true : undefined}
        src={source(shown)}
        alt=""
        draggable={false}
        onError={() => setFailed(true)}
        onAnimationEnd={() => setUnder(null)}
      />
    </span>
  );
};
