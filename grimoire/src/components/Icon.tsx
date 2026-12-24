import { useState } from 'react';

const Chain = ({ sources }: { sources: string[] }) => {
  const [at, setAt] = useState(0);
  const source = sources[at];
  if (!source) return null;
  return <img className="icon" src={source} alt="" draggable={false} onError={() => setAt(at + 1)} />;
};

/** A character's picture: the first of `sources` that loads (see `iconsOf`), or nothing. Each is an address. */
export const Icon = ({ sources }: { sources: string[] }) => <Chain key={sources.join('|')} sources={sources} />;
