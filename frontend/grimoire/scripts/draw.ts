/**
 * A picture for a pack, drawn from one line: an SVG path on a 24 by 24 grid, stroked in `ink`
 * with a wash of it inside, as a `data:` address. It carries a margin round it, as a token's
 * picture does: the page draws them a little over size.
 */
export const drawn = (path: string, ink: string): string =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g transform="translate(20 17) scale(2.5)" fill="${ink}26" stroke="${ink}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></g></svg>`,
  );
