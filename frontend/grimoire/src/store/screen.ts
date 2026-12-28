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
/** Whether the system asks for more contrast than a page has of itself. */
export const useMoreContrast = (): boolean => useMedia('(prefers-contrast: more)');
export const isTouch = (): boolean => window.matchMedia(TOUCH).matches;

/**
 * Whether what moves should be still: the setting says so on the root (`data-still`, which the
 * stylesheet obeys), or the system does. Asked by the few things that move by a timer and not by a style.
 */
export const motionReduced = (): boolean =>
  'still' in document.documentElement.dataset || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** What is on the clipboard as text, for a screen with no Ctrl+V; null when the browser will not say. */
export const readClipboard = async (): Promise<string | null> => {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return null;
  }
};
