import { createHash, randomBytes } from 'node:crypto';

const PREFIX = 'bur_';

/** What `mintToken` makes: the prefix and 32 bytes in base64url. */
export const TOKEN_SHAPE = /^bur_[A-Za-z0-9_-]{43}$/;

/** Fast on purpose: the token is 256 random bits, so there is nothing for a slow hash to protect. */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

/** A new token and what to store of it. The token itself is shown once and kept nowhere. */
export const mintToken = (): { token: string; hash: string } => {
  const token = PREFIX + randomBytes(32).toString('base64url');
  return { token, hash: hashToken(token) };
};
