// What the engine makes and records as it goes: instances, fields, lines of the record.

import { characterOf, type Rulepack } from '../pack/types';
import { reading, type Read } from './derive';
import {
  STORYTELLER,
  type Binding,
  type DeathCause,
  type Field,
  type Happening,
  type Instance,
  type Phantom,
  type Seen,
  type Target,
  type Until,
  type World,
} from './types';

export const nameOf = (world: World, player: string) =>
  player === STORYTELLER ? 'the Storyteller' : (world.players.find((p) => p.id === player)?.name ?? '?');
export const abilityName = (pack: Rulepack, id: string) => characterOf(pack, id)?.name ?? id;
/** A jinx by name: the two characters it is about. */
export const jinxName = (pack: Rulepack, id: string): string => {
  const about = pack.jinxes?.find((j) => j.id === id)?.characters ?? id.split('/');
  return about.map((character) => abilityName(pack, character)).join(' and ') + ' jinx';
};
/** An instance by name: its ability's, and which delegate of it this is (A13), or the jinx it is (J1). */
export const instanceName = (pack: Rulepack, x: Pick<Instance, 'ability' | 'delegate' | 'jinx'>): string =>
  x.jinx !== undefined
    ? jinxName(pack, x.jinx)
    : abilityName(pack, x.ability) +
      (x.delegate === undefined
        ? ''
        : ' (' +
          (characterOf(pack, x.ability)?.delegates?.find((d) => d.id === x.delegate)?.label ?? x.delegate) +
          ')');

/**
 * What one application makes is named after the application (the tree gives its node), not counted
 * from the start of the game: a step put in earlier then leaves every later name as it was.
 */
export type Ctx = {
  world: World;
  pack: Rulepack;
  was: Read;
  created: string[];
  /** Executions an ability or a vote has left due: each is a happening of its own, after the step that caused it (D4a). */
  executions: { player: string; day: boolean }[];
  say: (line: string) => void;
  mint: (prefix: string) => string;
};

/**
 * A step is asked for what the rules or an ability's words do not allow (P15, P16, D1 to D4): it is
 * said, kept on the state, and not done.
 */
export const refuse = (ctx: Ctx, why: string): void => {
  ctx.say(why);
  ctx.world.refused ??= why;
};

export const instance = (
  ctx: Ctx,
  ability: string,
  holder: string,
  source: string | null,
  binding: Binding,
  more: {
    phantom?: Phantom;
    ignoresOwnDroison?: boolean;
    via?: string;
    delegate?: string;
    jinx?: string;
    /** A name of its own, where it must not take a number from the step that makes it. */
    id?: string;
  } = {},
): Instance => {
  // What has a name of its own takes no number either: the steps after it are named as they would have been.
  if (more.id === undefined) ctx.world.serial += 1;
  const made: Instance = {
    id: more.id ?? ctx.mint('x'),
    ability,
    holder,
    source,
    binding,
    worksWhenDead: characterOf(ctx.pack, ability)?.worksWhenDead ?? false,
    ignoresOwnDroison: more.ignoresOwnDroison ?? characterOf(ctx.pack, ability)?.ignoresOwnDroison ?? false,
    phantom: more.phantom ?? 'no',
    gone: false,
    spent: false,
    born: ctx.world.serial,
    made: { ...ctx.world.clock },
    ...(more.via ? { via: more.via } : {}),
    ...(more.delegate ? { delegate: more.delegate } : {}),
    ...(more.jinx ? { jinx: more.jinx } : {}),
  };
  ctx.world.instances.push(made);
  return made;
};
export const field = (
  ctx: Ctx,
  source: string | null,
  target: Target,
  until: Until | null,
  more: Partial<Field> = {},
): Field => {
  if (more.id === undefined) ctx.world.serial += 1;
  const made: Field = {
    id: more.id ?? ctx.mint('e'),
    source,
    target,
    until: until ? { ...until } : null,
    expired: false,
    born: ctx.world.serial,
    ...more,
  };
  ctx.world.fields.push(made);
  ctx.created.push(made.id);
  return made;
};
const involved = (line: Happening): (string | null | undefined)[] => {
  switch (line.event) {
    case 'died':
    case 'survived':
      return [line.who];
    case 'executed':
      return [line.who, line.by];
    case 'nominated':
    case 'closed':
      return [line.by, line.whom];
    case 'voted':
      return [line.by, line.on];
    case 'chose':
      return [line.by, line.player];
    case 'called':
      return [line.by];
  }
};
/**
 * Adds a line to the record, stamped with the step it is of and with how the players in it are at
 * this moment: a look back reads them as they were (D6).
 */
export const record = (world: World, line: Happening): void => {
  const r = reading(world),
    was: Record<string, Seen> = {};
  for (const id of involved(line)) {
    const p = world.players.find((q) => q.id === id);
    if (!p) continue;
    const fields = r.on(p.id, 'mayRegister'),
      may = fields.filter((f) => !f.must).flatMap((f) => f.as ?? []);
    was[p.id] = {
      character: p.character,
      alignment: p.alignment,
      alive: p.alive,
      ...(may.length > 0 ? { may } : {}),
      ...(fields.some((f) => f.must) ? { seems: true } : {}),
    };
  }
  world.record.push({ ...line, tick: world.tick, clock: { ...world.clock }, was });
};
export const died = (world: World, who: string, cause: DeathCause = { by: 'outside' }): void =>
  record(world, { event: 'died', who, cause });

/**
 * A dead player lives again (E4): every husk they hold is replaced, so what was gained through one
 * goes with it, and a printed one gives way to a fresh instance that has done nothing yet. Answers
 * how many husks there were, or null if the player was not dead.
 */
export const revive = (ctx: Ctx, player: string): number | null => {
  const p = ctx.world.players.find((q) => q.id === player);
  if (!p || p.alive) return null;
  const husks = ctx.world.instances.filter((x) => x.holder === p.id && !x.gone && !x.worksWhenDead);
  for (const x of husks) x.gone = true;
  p.alive = true;
  delete p.voteSpent;
  if (husks.some((x) => x.binding === 'printed') && p.character) instance(ctx, p.character, p.id, null, 'printed');
  return husks.length;
};

const printedOf = (world: World, player: string) =>
  world.instances.find((x) => x.holder === player && x.binding === 'printed' && !x.gone);
/** A player becomes a character: the old printed ability is replaced, alignment is left alone (E5, N1). */
export const become = (ctx: Ctx, player: string, character: string): void => {
  const p = ctx.world.players.find((q) => q.id === player);
  if (!p) return;
  const old = printedOf(ctx.world, p.id);
  if (old) old.gone = true;
  p.character = character;
  instance(ctx, character, p.id, null, 'printed');
};
