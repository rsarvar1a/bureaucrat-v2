/** Where a bot stands in a game: its seat, and whom it shares it with. */
/**
 * Kept by the bot's member id, not its Participant row: a change of lead trades the members of two
 * rows (`swapLead`), and the bot is still the same bot. `participant` is the row it is on now, which
 * is whom its events are addressed to.
 */
export type BotMark = {
  participant: string;
  seat: string | null;
  number: number | null;
  lead: boolean;
  heads: string[];
};

export type HandMark = {
  seat: string;
  public: string | null;
  locked: boolean;
  yes: boolean | null;
  weight: number | null;
};

/** A nomination as the town sees it, which is also its shape in the snapshot. */
export type NominationMark = {
  nomination: string;
  kind: 'execution' | 'exile' | 'storyteller';
  plaintiff: string;
  defendant: string | null;
  accusation: string | null;
  defense: string | null;
  required: number;
  status: 'open' | 'passed' | 'failed';
  tally: number;
  block: boolean;
  votes: HandMark[];
};

/** A whisper as its members see it. `audience` is who that is, by participant, and is never told. */
export type WhisperMark = {
  whisper: string;
  state: 'pending' | 'accepted' | 'declined' | 'ended';
  async: boolean;
  free: boolean;
  promoting: boolean;
  /** Seat ids, null for a member with no seat now. */
  from: string | null;
  channel: string | null;
  members: { seat: string | null; accepted: boolean | null; ended: boolean; promote: boolean | null; cost: number }[];
  audience: string[];
};

/** What the feed watches of a game, read fresh from the record. */
export type Watched = {
  state: 'signups' | 'running' | 'completed';
  phase: { kind: 'night' | 'day'; on: number } | null;
  nominations: { on: number; status: 'none' | 'open' | 'closed' } | null;
  /** When the seating was last published, in milliseconds. */
  published: number | null;
  /** The current day's nominations. */
  ballots: NominationMark[];
  /** The whispers a bot's seat is in. */
  whispers: WhisperMark[];
  /** By participant id. */
  bots: Record<string, BotMark>;
};

export type Marks = Record<string, unknown>;

/** A change worth telling a bot. With no `audience` it is the whole game's. */
export type Derived = { kind: string; audience?: string[]; payload: Record<string, unknown> };

const BOT = 'bot:';
const NOMINATION = 'nom:';
const WHISPER = 'whisper:';

/** The ids of the whispers these marks hold as still waiting or open. */
export const liveWhispers = (marks: Marks): string[] =>
  Object.entries(marks)
    .filter(([key, value]) => key.startsWith(WHISPER) && ['pending', 'accepted'].includes((value as WhisperMark).state))
    .map(([key]) => key.slice(WHISPER.length));

export const marksOf = (watched: Watched): Marks => ({
  state: watched.state,
  phase: watched.phase,
  nominations: watched.nominations,
  published: watched.published,
  ...Object.fromEntries(watched.ballots.map((mark) => [NOMINATION + mark.nomination, mark])),
  ...Object.fromEntries(watched.whispers.map((mark) => [WHISPER + mark.whisper, mark])),
  ...Object.fromEntries(Object.entries(watched.bots).map(([id, mark]) => [BOT + id, mark])),
});

/** A value with its keys in one order at every depth: `jsonb` hands an object back in its own. */
const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, inner]) => [key, canonical(inner)]),
  );
};

const same = (a: unknown, b: unknown): boolean => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

const ofBot = (before: BotMark | undefined, after: BotMark): Derived[] => {
  const events: Derived[] = [];
  const participant = after.participant;
  const tell = (kind: string, payload: Record<string, unknown>) =>
    events.push({ kind, audience: [participant], payload });

  if (!before) tell('game.joined', {});
  if (after.seat === null) {
    if (before?.seat) tell('seat.released', { seat: before.seat });
    return events;
  }
  if (before?.seat !== after.seat || before.number !== after.number) {
    tell('seat.assigned', { seat: after.seat, number: after.number });
  }
  // Coming into a shared seat is told by the seat; this is for a seat the bot already held.
  if (before?.seat === after.seat && !same([before.lead, before.heads], [after.lead, after.heads])) {
    tell('hydra.changed', { lead: after.lead, shared: after.heads.length > 0 });
  }
  return events;
};

const made = (mark: NominationMark): Derived => ({
  kind: 'nomination.made',
  payload: {
    nomination: mark.nomination,
    kind: mark.kind,
    plaintiff: mark.plaintiff,
    defendant: mark.defendant,
    accusation: mark.accusation,
    required: mark.required,
  },
});

const ofNomination = (before: NominationMark, after: NominationMark): Derived[] => {
  const nomination = after.nomination;
  const events: Derived[] = [];
  const tell = (kind: string, payload: Record<string, unknown>) =>
    events.push({ kind, payload: { nomination, ...payload } });

  const finalized = before.status === 'open' && after.status !== 'open';
  const updated = {
    ...(before.accusation === after.accusation ? {} : { accusation: after.accusation }),
    ...(before.defense === after.defense ? {} : { defense: after.defense }),
    ...(before.required === after.required ? {} : { required: after.required }),
    // Finalizing says where the block went itself.
    ...(before.block === after.block || finalized ? {} : { block: after.block }),
  };
  if (Object.keys(updated).length > 0) tell('nomination.updated', updated);

  const hands = new Map(before.votes.map((hand) => [hand.seat, hand]));
  for (const hand of after.votes) {
    const was = hands.get(hand.seat);
    if (was?.public !== hand.public && (was !== undefined || hand.public !== null)) {
      tell('vote.changed', { seat: hand.seat, public: hand.public });
    }
    if (hand.locked && !(was?.locked && was.yes === hand.yes && was.weight === hand.weight)) {
      tell('vote.locked', { seat: hand.seat, yes: hand.yes, weight: hand.weight });
    }
    if (was?.locked && !hand.locked) tell('vote.unlocked', { seat: hand.seat });
  }

  if (finalized) {
    tell('nomination.finalized', { tally: after.tally, passed: after.status === 'passed', block: after.block });
  }
  if (before.status !== 'open' && after.status === 'open') tell('nomination.reopened', {});
  return events;
};

const ofWhisper = (before: WhisperMark | undefined, after: WhisperMark): Derived[] => {
  const events: Derived[] = [];
  const tell = (kind: string, payload: Record<string, unknown>) =>
    events.push({ kind, audience: after.audience, payload: { whisper: after.whisper, ...payload } });
  const seats = after.members.map((member) => member.seat);
  const was = before?.state;

  if (after.state === 'pending') {
    if (!was) {
      tell('whisper.invited', {
        from: after.from,
        members: seats,
        async: after.async,
        costs: after.members.map(({ seat, cost }) => ({ seat, cost })),
      });
    }
    after.members.forEach((member, i) => {
      if (was && member.accepted === true && before.members[i]?.accepted !== true) {
        tell('whisper.answered', { seat: member.seat, accept: true });
      }
    });
  }

  if (after.state === 'accepted' && was !== 'accepted') {
    tell('whisper.opened', { channel: after.channel, members: seats, async: after.async, free: after.free });
  }
  if (after.state === 'accepted' && before?.state === 'accepted') {
    after.members.forEach((member, i) => {
      if (member.ended && before.members[i]?.ended === false) tell('whisper.left', { seat: member.seat });
    });
    if (before.channel !== after.channel) tell('whisper.moved', { channel: after.channel });
    if (!before.async && after.async) {
      tell('whisper.promotion', { state: 'accepted' });
    } else if (!before.promoting && after.promoting) {
      tell('whisper.promotion', { state: 'asked', by: after.members.find((m) => m.promote === true)?.seat ?? null });
    } else if (before.promoting && !after.promoting) {
      tell('whisper.promotion', {
        state: 'declined',
        by: after.members.find((m) => m.promote === false)?.seat ?? null,
      });
    }
  }

  if (after.state === 'declined' && was === 'pending') {
    tell('whisper.declined', { by: after.members.find((m) => m.accepted === false)?.seat ?? null });
  }
  if (after.state === 'ended' && (was === 'pending' || was === 'accepted')) {
    tell('whisper.ended', { opened: was === 'accepted' });
  }
  return events;
};

const ofGame = (key: string, before: unknown, after: unknown): Derived[] => {
  switch (key) {
    case 'state':
      return after === 'running'
        ? [{ kind: 'game.started', payload: {} }]
        : after === 'completed'
          ? [{ kind: 'game.ended', payload: {} }]
          : [];
    case 'phase':
      return after ? [{ kind: 'phase.moved', payload: { phase: after } }] : [];
    case 'nominations': {
      const was = before as Watched['nominations'];
      const now = after as Watched['nominations'];
      if (!now) return [];
      const phase = { kind: 'day', on: now.on };
      if (now.status === 'open') return [{ kind: 'nominations.opened', payload: { phase } }];
      return now.status === 'closed' && was?.on === now.on && was.status === 'open'
        ? [{ kind: 'nominations.closed', payload: { phase } }]
        : [];
    }
    case 'published':
      return after === null ? [] : [{ kind: 'seating.published', payload: {} }];
    default:
      return [];
  }
};

/**
 * What changed between the marks kept and the game as it stands, as events,
 * and how to bring the marks up to date. A bot's own mark is told from its
 * first sight (it has joined); anything about the game is told only once it
 * has been seen before, so a bot added to a game on day 3 is not told the
 * game started.
 */
export const changes = (
  before: Marks,
  after: Marks,
): { events: Derived[]; set: [string, unknown][]; unset: string[] } => {
  const events: Derived[] = [];
  const set: [string, unknown][] = [];

  // Arrivals first, so `game.joined` is the first thing a bot reads.
  const keys = Object.keys(after).sort((a, b) => Number(b.startsWith(BOT)) - Number(a.startsWith(BOT)));
  for (const key of keys) {
    if (key in before && same(before[key], after[key])) continue;
    set.push([key, after[key]]);
    if (key.startsWith(BOT)) {
      events.push(...ofBot(before[key] as BotMark | undefined, after[key] as BotMark));
    } else if (key.startsWith(WHISPER)) {
      events.push(...ofWhisper(before[key] as WhisperMark | undefined, after[key] as WhisperMark));
    } else if (key.startsWith(NOMINATION)) {
      // One already there when the game was first watched is the snapshot's to tell.
      if (key in before) events.push(...ofNomination(before[key] as NominationMark, after[key] as NominationMark));
      else if ('state' in before) events.push(made(after[key] as NominationMark));
    } else if (key in before) {
      events.push(...ofGame(key, before[key], after[key]));
    }
  }

  const unset = Object.keys(before).filter((key) => !(key in after));
  // A nomination gone while its day goes on was taken back; one gone with its day is simply yesterday's.
  if ('phase' in after && same(before['phase'], after['phase'])) {
    for (const key of unset) {
      if (key.startsWith(NOMINATION)) {
        events.push({ kind: 'nomination.removed', payload: { nomination: key.slice(NOMINATION.length) } });
      }
    }
  }
  return { events, set, unset };
};
