// Putting a theme on the page.

import { useEffect } from 'react';
import { fontHref, themeVars, type BaseTheme, type CustomTheme } from './theme';

export type Theme = BaseTheme | 'custom';

/**
 * The page wears the theme. The tokens are light as they come; the root says when it is to be dark,
 * and a theme of the user's own is its base with its colours laid over as custom properties. A font
 * of the user's is a stylesheet from Google Fonts, asked for only while their theme is on. With
 * `stylesheet`, the theme's own CSS comes last on the page, so it has the last word.
 */
export const useTheme = (theme: Theme, custom: CustomTheme, { stylesheet = true } = {}): void => {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset['theme'] = theme === 'custom' ? custom.base : theme;
    const vars = theme === 'custom' ? themeVars(custom) : {};
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(vars)) root.style.removeProperty(name);
    };
  }, [theme, custom]);
  const sheet = stylesheet && theme === 'custom' ? custom.css : '';
  useEffect(() => {
    if (!sheet.trim()) return;
    const style = document.createElement('style');
    style.dataset['theme'] = 'custom';
    style.textContent = sheet;
    document.head.append(style);
    return () => style.remove();
  }, [sheet]);
  const display = theme === 'custom' ? custom.fonts.display : undefined;
  const body = theme === 'custom' ? custom.fonts.body : undefined;
  useEffect(() => {
    const links = [...new Set([display, body])]
      .filter((name) => name !== undefined)
      .map((name) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = fontHref(name);
        // A family with no bold is refused when asked for one: ask again for what it has.
        link.onerror = () => {
          link.onerror = null;
          link.href = fontHref(name, true);
        };
        document.head.append(link);
        return link;
      });
    return () => links.forEach((link) => link.remove());
  }, [display, body]);
};
