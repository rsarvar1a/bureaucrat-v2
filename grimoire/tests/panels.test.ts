import { expect, test } from 'bun:test';
import { clampWidth, MIN_PANEL_WIDTH } from '../src/grim/panels';

test('a dragged width is kept between the least and what the page has room for', () => {
  expect(clampWidth(400.4, 1440)).toBe(400);
  expect(clampWidth(20, 1440)).toBe(MIN_PANEL_WIDTH);
  expect(clampWidth(5000, 1000)).toBe(976);
});
