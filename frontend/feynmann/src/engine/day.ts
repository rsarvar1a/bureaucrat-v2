// The day (theory section 17), read off the record: who may nominate, what a vote counts for, what a
// tally needs, who is on the block. Nothing of the day is kept apart from the record; these read it.

import { reading, type Read } from './derive';
import { nameOf, record, refuse, type Ctx } from './make';
import { happened } from './record';
import { partsOf, type Wave } from './step';
import type { Entry, World } from './types';

type Line<E extends Entry['event']> = Extract<Entry, { event: E }>;

/** G7: the public mechanics of the day read how a life registers. One who must register as dead is dead to them. */
export const registersAlive = (world: World, r: Read, player: string): boolean =>
  (world.players.find((p) => p.id === player)?.alive ?? false) && !r.on(player, 'mayRegister').some((f) => f.must);

/** D3c: half of those whose life registers as alive, rounded up. */
export const threshold = (world: World, r: Read): number =>
  Math.ceil(world.players.filter((p) => registersAlive(world, r, p.id)).length / 2);

/** D3a: a vote counts once, or for the product of the weights in force on the voter. */
export const weightOf = (r: Read, player: string): number =>
  r.on(player, 'voteWeight').reduce((weight, f) => weight * (f.weight ?? 1), 1);

/** The day's execution, if it has happened (D4): there is one a day. */
export const dayExecution = (world: World): Line<'executed'> | undefined =>
  happened(world, 'today').find((e): e is Line<'executed'> => e.event === 'executed' && e.day === true);

/** The nomination being voted on: the last of today that nothing has closed, a vote or an execution. */
export const openNomination = (world: World): Line<'nominated'> | null => {
  if (world.clock.phase !== 'day') return null;
  const today = happened(world, 'today'),
    at = today.findLastIndex((e) => e.event === 'nominated'),
    last = today[at];
  if (!last || last.event !== 'nominated') return null;
  return today.slice(at + 1).some((e) => e.event === 'closed' || e.event === 'executed') ? null : last;
};

/** D3c: the nomination closed today with the greatest tally among those that reached their threshold, if one alone has it. */
export const onBlock = (world: World): Line<'closed'> | null => {
  const passed = happened(world, 'today').filter(
      (e): e is Line<'closed'> => e.event === 'closed' && !e.again && e.tally >= e.threshold,
    ),
    most = Math.max(...passed.map((e) => e.tally)),
    top = passed.filter((e) => e.tally === most);
  return top.length === 1 ? top[0]! : null;
};

/** The day as it stands, for whoever offers its steps: what is open, who may vote on it, who is on the block. */
export type Day = {
  nominations: Line<'nominated'>[];
  open: Line<'nominated'> | null;
  /** Who may vote on what is open: those who register as alive, and the dead with their vote left (V4). */
  voters: string[];
  threshold: number;
  block: Line<'closed'> | null;
  executed: Line<'executed'> | undefined;
};
export const dayOf = (world: World): Day => {
  const r = reading(world);
  return {
    nominations: happened(world, 'today').filter((e): e is Line<'nominated'> => e.event === 'nominated'),
    open: openNomination(world),
    voters: world.players.filter((p) => registersAlive(world, r, p.id) || !p.voteSpent).map((p) => p.id),
    threshold: threshold(world, r),
    block: onBlock(world),
    executed: dayExecution(world),
  };
};

/** Closes the nomination being voted on with these votes (D2, D3): each is recorded, and the tally fixed. */
const close = (ctx: Ctx, voters: string[]): void => {
  const { world, say } = ctx,
    open = openNomination(world);
  if (!open) return;
  const r = reading(world);
  let tally = 0;
  for (const id of [...new Set(voters)]) {
    const voter = world.players.find((p) => p.id === id);
    if (!voter) continue;
    if (!registersAlive(world, r, id)) {
      if (voter.voteSpent) {
        say(voter.name + ' is dead and has no vote left (V4).');
        continue;
      }
      voter.voteSpent = true;
    }
    record(world, { event: 'voted', by: id, on: open.whom });
    tally += weightOf(r, id);
  }
  const need = threshold(world, r);
  record(world, {
    event: 'closed',
    by: open.by,
    whom: open.whom,
    tally,
    threshold: need,
    ...(open.again ? { again: true } : {}),
  });
  const block = onBlock(world);
  say(
    'The vote on ' +
      nameOf(world, open.whom) +
      ' closes with a tally of ' +
      tally +
      ', of ' +
      need +
      ' needed (D3). ' +
      (open.again
        ? tally >= need
          ? 'It passes (D4c).'
          : 'It fails.'
        : block
          ? nameOf(world, block.whom) + ' is on the block.'
          : 'Nobody is on the block.'),
  );
  // A nomination an ability gave after the day's execution needs only the threshold, and its execution follows (D4c).
  if (open.again && tally >= need) ctx.executions.push({ player: open.whom, day: false });
};

/** D1: a nomination, if it may be made. What it opens is the round it gives. */
export const nominate = (ctx: Ctx, by: string, whom: string): Wave | null => {
  const { world, pack, say } = ctx,
    r = reading(world),
    p = world.players.find((q) => q.id === by),
    q = world.players.find((one) => one.id === whom);
  if (!p || !q) {
    refuse(ctx, 'No such player.');
    return null;
  }
  if (world.clock.phase !== 'day') {
    refuse(ctx, 'Nominations are open only by day (D1).');
    return null;
  }
  const today = happened(world, 'today');
  let again = false;
  if (dayExecution(world)) {
    // D4c: one more, for whoever holds a working ability that gives it, once.
    const may = world.instances.some(
        (x) =>
          x.holder === by &&
          r.functional(x.id) &&
          partsOf(pack, x).some((part) => (part.effects ?? []).some((effect) => effect.do === 'nominateAgain')),
      ),
      used = today.some((e) => e.event === 'nominated' && e.again && e.by === by);
    if (!may || used) {
      refuse(ctx, "Nominations have closed: the day's execution has happened (D4a).");
      return null;
    }
    again = true;
  } else if (!registersAlive(world, r, by)) {
    refuse(ctx, p.name + ' is dead, and the dead do not nominate (D1).');
    return null;
  } else if (today.some((e) => e.event === 'nominated' && e.by === by)) {
    refuse(ctx, p.name + ' has already nominated today (D1).');
    return null;
  } else if (today.some((e) => e.event === 'nominated' && e.whom === whom)) {
    refuse(ctx, q.name + ' has already been nominated today (D1).');
    return null;
  }
  close(ctx, []);
  record(world, { event: 'nominated', by, whom, ...(again ? { again: true } : {}) });
  say(p.name + ' nominates ' + q.name + (again ? ", after the day's execution (D4c)." : '.'));
  return { hits: [], due: [], events: [{ kind: 'nominates', subject: whom, actor: by }] };
};

/** D2, D3: the votes a nomination got, which close it. */
export const vote = (ctx: Ctx, voters: string[]): void => {
  const { world } = ctx;
  if (!openNomination(world)) {
    refuse(ctx, 'No nomination is open.');
    return;
  }
  // A vote that may not be cast is not a vote (D2): nothing of the tally is taken, and nothing is
  // recorded for what reads who voted (the Flowergirl, the Town Crier) to see.
  const r = reading(world);
  for (const id of new Set(voters)) {
    const voter = world.players.find((p) => p.id === id);
    if (!voter) {
      refuse(ctx, 'No such player.');
      return;
    }
    if (!registersAlive(world, r, id) && voter.voteSpent) {
      refuse(ctx, voter.name + ' is dead and has no vote left (D2, V4).');
      return;
    }
  }
  close(ctx, voters);
};

/** D4: the day's execution by the rule of the day, of the player named or of whoever is on the block. It is left due. */
export const execute = (ctx: Ctx, player: string | undefined): void => {
  const { world, say } = ctx;
  if (world.clock.phase !== 'day') {
    refuse(ctx, "The day's execution happens by day, at its end (D4).");
    return;
  }
  if (dayExecution(world)) {
    refuse(ctx, "The day's execution has already happened (D4).");
    return;
  }
  close(ctx, []);
  const target = player ?? onBlock(world)?.whom;
  if (target === undefined || !world.players.some((p) => p.id === target)) {
    say('Nobody is on the block: there is no execution today.');
    return;
  }
  ctx.executions.push({ player: target, day: true });
};
