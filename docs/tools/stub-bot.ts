/**
 * A stub player for the bot interface (docs/interactions/bot-interface.md). It knows nothing of
 * Clocktower: it exists to exercise the interface end to end and to be the skeleton a real bot
 * grows from. It prints everything its seat is told, and does four things on its own:
 *
 *   - answers a message addressed to its seat (a reply, a ping, a ping of every player);
 *   - accepts a whisper it is invited to and says hello in it;
 *   - writes a public vote on every nomination that is not its own;
 *   - withdraws from a game it was added to when it is already in `STUB_MAX_GAMES` others.
 *
 *   STUB_TOKEN=bur_… bun docs/tools/stub-bot.ts
 *
 * STUB_URL        the interface's base, default https://api.bureaucrat.app/v1
 * STUB_MAX_GAMES  how many games it will stay in at once, default 2
 * STUB_QUIET=1    read and print only; never act
 *
 * Where it has read to is kept in `.stub-bot.json` beside where it is run, so a restart carries
 * on from there and says nothing twice.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const BASE = (process.env['STUB_URL'] ?? 'https://api.bureaucrat.app/v1').replace(/\/$/, '');
const TOKEN = process.env['STUB_TOKEN'] ?? '';
const MAX_GAMES = Number(process.env['STUB_MAX_GAMES'] ?? 2);
const QUIET = process.env['STUB_QUIET'] === '1';
const STATE_FILE = '.stub-bot.json';
const LOOK_EVERY = 15_000;

if (!TOKEN) {
  console.error('Set STUB_TOKEN to the bot token a Manager was shown in /admin config (Bots).');
  process.exit(64);
}

type Game = { game: string; name: string; state: string; seat: string | null; number: number | null };
type Event = { seq: string; at: string; kind: string; origin: string; channel?: string; data: Record<string, unknown> };
type Snapshot = { seq: string; self: { seat: string | null; name: string | null } };

class Refused extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAfter: number | null,
  ) {
    super(message);
  }
}

/** One request. A refusal is thrown with its code; the caller decides which ones it expected. */
const call = async <T>(method: string, path: string, body?: unknown, key?: string): Promise<T> => {
  const response = await fetch(BASE + path, {
    method,
    headers: {
      authorization: `Bearer ${TOKEN}`,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(key === undefined ? {} : { 'idempotency-key': key }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    // A held events request answers within thirty seconds; anything slower is a dead connection.
    signal: AbortSignal.timeout(60_000),
  });
  if (response.status === 204) return undefined as T;
  const parsed = (await response.json().catch(() => null)) as { error?: { code: string; message: string } } | null;
  if (!response.ok) {
    const retry = Number(response.headers.get('retry-after'));
    throw new Refused(
      response.status,
      parsed?.error?.code ?? String(response.status),
      parsed?.error?.message ?? response.statusText,
      Number.isFinite(retry) && retry > 0 ? retry : null,
    );
  }
  return parsed as T;
};

const cursors: Record<string, string> = existsSync(STATE_FILE)
  ? (JSON.parse(readFileSync(STATE_FILE, 'utf8')) as Record<string, string>)
  : {};
const remember = (game: string, seq: string) => {
  cursors[game] = seq;
  writeFileSync(STATE_FILE, JSON.stringify(cursors, null, 2));
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (game: string, ...words: unknown[]) => console.log(`[${game}]`, ...words);

/** Acts, and says so. A refusal is the game answering, not a failure: it is printed and passed over. */
const attempt = async (game: Game, what: string, action: () => Promise<unknown>): Promise<void> => {
  if (QUIET) return;
  try {
    await action();
    log(game.name, `-> ${what}`);
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    log(game.name, `-> ${what}: refused (${error.code}) ${error.message}`);
  }
};

const say = (game: Game, channel: string, content: string, replyTo?: string) =>
  attempt(game, `said "${content}"`, () =>
    call(
      'POST',
      `/games/${game.game}/messages`,
      { channel, content, ...(replyTo ? { replyTo } : {}) },
      crypto.randomUUID(),
    ),
  );

const describe = (event: Event): string => {
  const { data } = event;
  if (event.kind === 'message.created') {
    const author = data['author'] as { kind: string; name: string; number?: number; self: boolean };
    const who =
      author.kind === 'seat' ? `seat ${author.number ?? '?'} (${author.name})` : `${author.kind} ${author.name}`;
    return `${who}${author.self ? ' [me]' : ''} in ${event.channel}: ${String(data['content']).replace(/\n/g, ' / ')}`;
  }
  return JSON.stringify(data);
};

/** What the stub does about one event. Everything a real bot decides would go here. */
const react = async (game: Game, mySeat: string | null, event: Event): Promise<void> => {
  const { data } = event;
  switch (event.kind) {
    case 'message.created': {
      const author = data['author'] as { self: boolean };
      if (data['addressed'] === true && !author.self && event.channel) {
        await say(game, event.channel, 'I am only a stub, but I heard that.', String(data['message']));
      }
      return;
    }
    case 'whisper.invited':
      if (data['from'] !== mySeat) {
        await attempt(game, 'accepted the whisper', () =>
          call('POST', `/games/${game.game}/whispers/${String(data['whisper'])}/answer`, { accept: true }),
        );
      }
      return;
    case 'whisper.opened':
      if (typeof data['channel'] === 'string') await say(game, data['channel'], 'Hello. I have nothing to tell you.');
      return;
    case 'nomination.made':
      if (data['plaintiff'] !== mySeat) {
        await attempt(game, 'voted', () =>
          call('PUT', `/games/${game.game}/nominations/${String(data['nomination'])}/vote`, {
            public: 'no',
            private: 'a stub votes no on everything',
          }),
        );
      }
      return;
    default:
  }
};

const following = new Set<string>();

/** Reads one game's feed until the game is no longer the bot's to read. */
const follow = async (game: Game): Promise<void> => {
  try {
    // First sight of a game: start from how it stands now, and leave its history unread.
    if (cursors[game.game] === undefined) {
      const snapshot = await call<Snapshot>('GET', `/games/${game.game}`);
      remember(game.game, snapshot.seq);
      log(game.name, `joined the feed at ${snapshot.seq}, seated as ${snapshot.self.name ?? 'nobody yet'}`);
    }

    for (;;) {
      try {
        const page = await call<{ events: Event[]; next: string }>(
          'GET',
          `/games/${game.game}/events?after=${cursors[game.game]}&wait=30`,
        );
        if (page.events.length === 0) continue;
        const { self } = await call<Snapshot>('GET', `/games/${game.game}`);
        for (const event of page.events) {
          log(game.name, event.seq, event.kind, describe(event));
          await react(game, self.seat, event);
          // After acting, so a crash in between has the event read again rather than lost.
          remember(game.game, event.seq);
          if (event.kind === 'game.ended') return;
        }
      } catch (error) {
        if (error instanceof Refused && error.status === 403) {
          log(game.name, 'no longer in this game.');
          return;
        }
        if (error instanceof Refused && error.status === 401) throw error;
        const wait = error instanceof Refused && error.retryAfter ? error.retryAfter * 1000 : 5000;
        log(game.name, `read failed (${(error as Error).message}); trying again in ${wait / 1000}s`);
        await sleep(wait);
      }
    }
  } finally {
    following.delete(game.game);
  }
};

/** The owner's guardrail: a Storyteller may add the bot anywhere, and it decides what it stays for. */
const tooMany = (games: Game[], game: Game): boolean =>
  game.seat === null &&
  games.filter((other) => other.game !== game.game && following.has(other.game)).length >= MAX_GAMES;

console.log(`Stub bot reading ${BASE}${QUIET ? ' (quiet: it will not act)' : ''}.`);

for (;;) {
  try {
    const { games } = await call<{ games: Game[] }>('GET', '/games');
    for (const game of games) {
      if (following.has(game.game)) continue;
      if (!QUIET && tooMany(games, game)) {
        await attempt(game, `withdrew: already in ${MAX_GAMES} game(s)`, () =>
          call('DELETE', `/games/${game.game}/membership`),
        );
        continue;
      }
      following.add(game.game);
      void follow(game).catch((error: unknown) => {
        console.error(`[${game.name}] stopped:`, (error as Error).message);
        if (error instanceof Refused && error.status === 401) process.exit(1);
      });
    }
  } catch (error) {
    if (error instanceof Refused && error.status === 401) {
      console.error('The token was refused. Was it retired, or mistyped?');
      process.exit(1);
    }
    console.error('Could not list games:', (error as Error).message);
  }
  await sleep(LOOK_EVERY);
}
