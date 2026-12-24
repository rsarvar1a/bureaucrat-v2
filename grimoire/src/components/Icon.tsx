import { useState } from 'react';

const BASE = import.meta.env.BASE_URL;

const urlOf = (source: string): string =>
  /^(https?:|data:|blob:)/.test(source) ? source : `${BASE}icons/${source}.webp`;

const Chain = ({ sources }: { sources: string[] }) => {
  const [at, setAt] = useState(0);
  const source = sources[at];
  if (!source) return null;
  return <img className="icon" src={urlOf(source)} alt="" draggable={false} onError={() => setAt(at + 1)} />;
};

/** A character's picture: the first of `sources` that loads (see `iconsOf`), or nothing. */
export const Icon = ({ sources }: { sources: string[] }) => <Chain key={sources.join('|')} sources={sources} />;
