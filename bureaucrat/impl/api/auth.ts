import { ApiError } from '../../engine/api/http';
import { getBotByTokenHash } from '../../drizzle/bots';
import { hashToken, TOKEN_SHAPE } from '../bots/tokens';

const unauthorized = () =>
  new ApiError(401, 'unauthorized', 'A valid bot token is required.', { 'www-authenticate': 'Bearer' });

/** The token a request carries, or null when it carries none shaped like one: nothing else reaches the database. */
export const bearerOf = (request: Request): string | null => {
  const [scheme, token, ...rest] = (request.headers.get('authorization') ?? '').trim().split(/\s+/);
  return scheme?.toLowerCase() === 'bearer' && token && rest.length === 0 && TOKEN_SHAPE.test(token) ? token : null;
};

/** The bot a request speaks for. */
export const botOf = async (request: Request) => {
  const token = bearerOf(request);
  const bot = token ? await getBotByTokenHash(hashToken(token)) : undefined;
  if (!bot) throw unauthorized();
  return bot;
};
