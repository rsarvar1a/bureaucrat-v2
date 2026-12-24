import { useSyncExternalStore } from 'react';

/** A phone, upright or on its side: too little room for a toolbar of words and panels beside the ring. */
export const COMPACT = '(max-width: 720px), (max-height: 520px)';
/** A screen with nothing to hover with: no pointer to rest on a token, and no keyboard to speak of. */
const TOUCH = '(hover: none)';

const useMedia = (query: string): boolean =>
  useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
  );

export const useCompact = (): boolean => useMedia(COMPACT);
export const useTouch = (): boolean => useMedia(TOUCH);
export const isTouch = (): boolean => window.matchMedia(TOUCH).matches;

/** What is on the clipboard as text, for a screen with no Ctrl+V; null when the browser will not say. */
export const readClipboard = async (): Promise<string | null> => {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return null;
  }
};
