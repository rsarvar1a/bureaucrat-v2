import { test, expect } from 'bun:test';
import { NAME_LENGTH, nameRefusal } from '../../../impl/bots/rules';
import { hashToken, mintToken } from '../../../impl/bots/tokens';

test('a plain name is taken', () => {
  expect(nameRefusal('Rook')).toBeNull();
  expect(nameRefusal('Old Tom 2')).toBeNull();
  expect(nameRefusal('x'.repeat(NAME_LENGTH))).toBeNull();
});

test('names Discord or the markup would mangle are refused', () => {
  expect(nameRefusal('   ')).toBe('empty');
  expect(nameRefusal('x'.repeat(NAME_LENGTH + 1))).toBe('too-long');
  expect(nameRefusal('Discordia')).toBe('reserved');
  expect(nameRefusal('clyde')).toBe('reserved');
  for (const name of ['@everyone', 'a#b', '**bold**', 'a`b', '<@1>', 'two\nlines']) {
    expect(nameRefusal(name), name).toBe('markup');
  }
});

test('a token is long, unique, and only its hash is comparable', () => {
  const a = mintToken();
  const b = mintToken();
  expect(a.token).not.toBe(b.token);
  expect(a.token.startsWith('bur_')).toBe(true);
  expect(a.token.length).toBeGreaterThanOrEqual(40);
  expect(a.hash).toBe(hashToken(a.token));
  expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
  expect(a.hash).not.toContain(a.token);
});
