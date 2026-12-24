import { useState, type ReactNode } from 'react';
import type { Life } from '../game/reduce';

const BASE = import.meta.env.BASE_URL;

/** The picture for each state, named as the bot's emotes are: `public/life/<name>.png` (or .webp). */
const NAME: Record<Life, string> = { alive: 'alive', dead: 'dead', spent: 'novote' };
const TYPES = ['png', 'webp'];

/**
 * What the town square shows for a seat: the picture for alive, dead, or dead with the vote spent.
 * A change of state closes in over the old picture from the rim to the middle. If a picture is not
 * in `public/life/`, `fallback` is drawn instead.
 */
export const LifeIcon = ({ life, fallback }: { life: Life; fallback: ReactNode }) => {
  const [failed, setFailed] = useState(0);
  const [shown, setShown] = useState(life);
  const [under, setUnder] = useState<Life | null>(null);
  // The state changed: keep the old picture beneath while the new one closes over it.
  if (life !== shown) {
    setUnder(shown);
    setShown(life);
  }
  const type = TYPES[failed];
  if (!type) return <>{fallback}</>;
  const source = (state: Life) => `${BASE}life/${NAME[state]}.${type}`;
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
        onError={() => setFailed(failed + 1)}
        onAnimationEnd={() => setUnder(null)}
      />
    </span>
  );
};
