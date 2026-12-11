import { ApiError } from '../../engine/api/http';

export const MAX_WAIT = 30;
export const MAX_LIMIT = 500;
const DEFAULT_LIMIT = 100;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string): boolean => UUID.test(value);

const whole = (name: string, raw: string | null, fallback: number, max: number): number => {
  if (raw === null || raw === '') return fallback;
  if (!/^\d{1,9}$/.test(raw)) throw new ApiError(400, 'invalid', `\`${name}\` must be a whole number.`);
  return Math.min(Number(raw), max);
};

/** The feed's query: where to read from, how long to hold when there is nothing, and how much to return. */
export const feedQuery = (url: URL): { after: bigint; wait: number; limit: number } => {
  const after = url.searchParams.get('after') ?? '0';
  if (!/^\d{1,18}$/.test(after)) throw new ApiError(400, 'invalid', '`after` must be a cursor the feed gave.');
  return {
    after: BigInt(after),
    wait: whole('wait', url.searchParams.get('wait'), 0, MAX_WAIT),
    limit: Math.max(1, whole('limit', url.searchParams.get('limit'), DEFAULT_LIMIT, MAX_LIMIT)),
  };
};

/** The port to listen on, or null when the interface is off: unset, blank or not a port. */
export const portOf = (env: { API_PORT?: string }): number | null => {
  const port = Number(env.API_PORT ?? '');
  return Number.isInteger(port) && port > 0 && port < 65536 ? port : null;
};

const SNOWFLAKE = /^\d{15,20}$/;
const KEY_LENGTH = 200;

/** A request's JSON body as an object, or a refusal: nothing else is a body here. */
const objectBody = async (request: Request): Promise<Record<string, unknown>> => {
  const body: unknown = await request.json().catch(() => null);
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'invalid', 'The body must be a JSON object.');
  }
  return body as Record<string, unknown>;
};

/**
 * What a bot asks to have said, checked for shape alone: where, the words, what it answers, and the key that
 * makes a repeat harmless. Whether it may be said there is the game's to decide.
 */
export const spokenBody = async (
  request: Request,
): Promise<{ channel: bigint; content: string; replyTo: string | null; key: string }> => {
  const key = request.headers.get('idempotency-key')?.trim() ?? '';
  if (key === '' || key.length > KEY_LENGTH) {
    throw new ApiError(400, 'invalid', `An \`Idempotency-Key\` header of up to ${KEY_LENGTH} characters is required.`);
  }

  const { channel, content, replyTo } = await objectBody(request);
  if (typeof channel !== 'string' || !SNOWFLAKE.test(channel)) {
    throw new ApiError(400, 'invalid', '`channel` must be a channel id, as a string.');
  }
  if (typeof content !== 'string') throw new ApiError(400, 'invalid', '`content` must be a string.');
  if (replyTo != null && (typeof replyTo !== 'string' || !SNOWFLAKE.test(replyTo))) {
    throw new ApiError(400, 'invalid', '`replyTo` must be a message id, as a string.');
  }
  return { channel: BigInt(channel), content, replyTo: replyTo ?? null, key };
};

const ARGUMENT_LENGTH = 400;
const VOTE_LENGTH = 150;

const textOf = (value: unknown, name: string, max: number): string => {
  if (typeof value !== 'string' || value.length > max) {
    throw new ApiError(400, 'invalid', `\`${name}\` must be a string of up to ${max} characters.`);
  }
  return value;
};

/** Whom a bot nominates (null for the Storyteller) and what it says of them. */
export const nominationBody = async (request: Request): Promise<{ target: string | null; accusation: string }> => {
  const { target, accusation } = await objectBody(request);
  if (typeof target !== 'string' || (target !== 'storyteller' && !isUuid(target))) {
    throw new ApiError(400, 'invalid', '`target` must be a seat id or "storyteller".');
  }
  return {
    target: target === 'storyteller' ? null : target,
    accusation: accusation == null ? '' : textOf(accusation, 'accusation', ARGUMENT_LENGTH),
  };
};

/** A vote's two texts. One left out is left as it is; null or an empty string clears it. */
export const voteBody = async (request: Request): Promise<{ public?: string | null; private?: string | null }> => {
  const body = await objectBody(request);
  const text: { public?: string | null; private?: string | null } = {};
  for (const name of ['public', 'private'] as const) {
    if (body[name] === undefined) continue;
    text[name] = body[name] === null ? null : textOf(body[name], name, VOTE_LENGTH);
  }
  if (Object.keys(text).length === 0) throw new ApiError(400, 'invalid', 'Give `public`, `private` or both.');
  return text;
};

/** An accusation or a defense; empty clears it. */
export const textBody = async (request: Request): Promise<string> =>
  textOf((await objectBody(request))['text'], 'text', ARGUMENT_LENGTH);

const AVATAR_LENGTH = 400;

/**
 * A picture for the bot, or null to go without. Discord fetches it itself each time the bot speaks, so
 * all that is asked is a link it could fetch: nothing here ever opens it.
 */
export const avatarBody = async (request: Request): Promise<string | null> => {
  const { url } = await objectBody(request);
  if (url === null) return null;
  const parsed = typeof url === 'string' && url.length <= AVATAR_LENGTH && URL.canParse(url) ? new URL(url) : null;
  if (parsed?.protocol !== 'https:') {
    throw new ApiError(400, 'invalid', `\`url\` must be an https link of up to ${AVATAR_LENGTH} characters, or null.`);
  }
  return parsed.href;
};

const GROUP_SIZE = 10;

const flag = (value: unknown, name: string): boolean => {
  if (value !== undefined && typeof value !== 'boolean') {
    throw new ApiError(400, 'invalid', `\`${name}\` must be true or false.`);
  }
  return value ?? false;
};

/** Whom a bot asks to whisper with, by seat, and what kind of whisper. */
export const whisperBody = async (request: Request): Promise<{ with: string[]; async: boolean; free: boolean }> => {
  const body = await objectBody(request);
  const seats = body['with'];
  if (
    !Array.isArray(seats) ||
    seats.length === 0 ||
    seats.length > GROUP_SIZE ||
    !seats.every((seat): seat is string => typeof seat === 'string' && isUuid(seat)) ||
    new Set(seats).size !== seats.length
  ) {
    throw new ApiError(400, 'invalid', '`with` must be a list of different seat ids.');
  }
  return { with: seats, async: flag(body['async'], 'async'), free: flag(body['free'], 'free') };
};

/** A yes or a no to an invitation. */
export const answerBody = async (request: Request): Promise<boolean> => {
  const { accept } = await objectBody(request);
  if (typeof accept !== 'boolean') throw new ApiError(400, 'invalid', '`accept` must be true or false.');
  return accept;
};

/** Asking for a promotion, or answering one: exactly one of `ask: true` and `accept`. */
export const promotionBody = async (request: Request): Promise<{ ask: true } | { ask: false; accept: boolean }> => {
  const { ask, accept } = await objectBody(request);
  if (ask === true && accept === undefined) return { ask: true };
  if (ask === undefined && typeof accept === 'boolean') return { ask: false, accept };
  throw new ApiError(400, 'invalid', 'Give `ask: true` to ask, or `accept` to answer, and not both.');
};
