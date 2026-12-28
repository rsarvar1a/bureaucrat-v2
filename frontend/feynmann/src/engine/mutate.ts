// One mutation applied to a world gives the next world: the event, then settling (theory E2).

import { characterOf, typeOf, type Effect, type Rulepack } from '../pack/types';
import { dayExecution, execute, nominate, vote } from './day';
import { read, reading } from './derive';
import { abilityName, died, field, instance, nameOf, record, refuse, revive, type Ctx } from './make';
import { happened } from './record';
import { byHand } from './offer';
import {
  apart,
  call,
  haltOf,
  judgeWin,
  misChosen,
  noWave,
  owesOnMaking,
  owing,
  partsOf,
  resettle,
  saturate,
  takings,
  untimely,
  type Wave,
} from './step';
import {
  STORYTELLER,
  type Answers,
  type CheckpointSeat,
  type Instance,
  type Mutation,
  type Target,
  type World,
} from './types';

const clone = (world: World): World => structuredClone(world);
const printed = (world: World, player: string) =>
  world.instances.find((x) => x.holder === player && x.binding === 'printed' && !x.gone);

export const clockLabel = (world: World): string =>
  world.clock.phase === 'setup' ? 'setup' : world.clock.phase + ' ' + world.clock.n;

const perform = (ctx: Ctx, mutation: Mutation): void => {
  const { world, pack, was, say } = ctx,
    player = (id: string) => world.players.find((p) => p.id === id);
  switch (mutation.type) {
    case 'addPlayer': {
      world.serial += 1;
      const id = ctx.mint('p');
      world.players.push({
        id,
        name: mutation.name,
        character: mutation.character,
        alignment: typeOf(pack, mutation.character)?.alignment ?? null,
        alive: true,
      });
      if (mutation.character) instance(ctx, mutation.character, id, null, 'printed');
      say(
        mutation.name + ' joins' + (mutation.character ? ' as the ' + abilityName(pack, mutation.character) : '') + '.',
      );
      return;
    }
    case 'leave': {
      for (const x of world.instances)
        if (x.holder === mutation.player) {
          x.gone = true;
          for (const f of world.fields) if (f.source === x.id) f.expired = true;
        }
      say(nameOf(world, mutation.player) + ' leaves; their abilities and fields go with them (T4).');
      world.players = world.players.filter((p) => p.id !== mutation.player);
      return;
    }
    case 'hold': {
      if (!characterOf(pack, mutation.character)) {
        refuse(ctx, 'There is no such character to hold.');
        return;
      }
      instance(ctx, mutation.character, STORYTELLER, null, 'printed');
      say(
        'The Storyteller holds the ' +
          abilityName(pack, mutation.character) +
          ' ability: never dead, never droisoned (A14).',
      );
      return;
    }
    case 'release': {
      const x = world.instances.find((i) => i.id === mutation.instance && i.holder === STORYTELLER && !i.gone);
      if (!x || x.jinx !== undefined) {
        refuse(ctx, 'That is not something the Storyteller can put away.');
        return;
      }
      x.gone = true;
      x.lost = 'the Storyteller put it away';
      for (const f of world.fields) if (f.source === x.id) f.expired = true;
      say('The Storyteller puts the ' + abilityName(pack, x.ability) + ' away; its fields go with it.');
      return;
    }
    case 'setCharacter': {
      const p = player(mutation.player);
      if (!p) return;
      const old = printed(world, p.id);
      if (old) old.gone = true;
      p.character = mutation.character;
      instance(ctx, mutation.character, p.id, null, 'printed');
      say(p.name + ' becomes the ' + abilityName(pack, mutation.character) + '; alignment is unchanged (E5, N1).');
      return;
    }
    case 'setAlignment': {
      const p = player(mutation.player);
      if (p) {
        p.alignment = mutation.alignment;
        say(p.name + ' turns ' + mutation.alignment + ' (N1).');
      }
      return;
    }
    case 'revive': {
      const husks = revive(ctx, mutation.player);
      if (husks !== null)
        say(
          nameOf(world, mutation.player) +
            ' is revived; ' +
            husks +
            ' husk' +
            (husks === 1 ? ' is' : 's are') +
            ' replaced (E4).',
        );
      return;
    }
    case 'swapSeats': {
      const a = world.players.findIndex((p) => p.id === mutation.a),
        b = world.players.findIndex((p) => p.id === mutation.b);
      if (a >= 0 && b >= 0) {
        const hold = world.players[a]!;
        world.players[a] = world.players[b]!;
        world.players[b] = hold;
        say(nameOf(world, mutation.a) + ' and ' + nameOf(world, mutation.b) + ' swap seats (T4).');
      }
      return;
    }
    case 'droison': {
      field(ctx, mutation.source, { kind: 'player', id: mutation.target }, mutation.until);
      say(nameOf(world, mutation.target) + ' is droisoned' + (mutation.source ? '' : ' from outside') + '.');
      return;
    }
    case 'endField': {
      const f = world.fields.find((e) => e.id === mutation.field);
      if (f) {
        f.expired = true;
        say('A field ends.');
      }
      return;
    }
    case 'clock': {
      world.clock = { phase: mutation.to, n: mutation.to === 'night' ? world.clock.n + 1 : Math.max(1, world.clock.n) };
      say('It is ' + clockLabel(world) + '.');
      for (const f of world.fields)
        if (!f.expired && f.until && f.until.point === mutation.to) {
          f.until.count -= 1;
          if (f.until.count <= 0) {
            f.expired = true;
            say('A field runs out at ' + mutation.to + '.');
          }
        }
      // A lapsing phantom ends the first time it would be called while its source works; a night stands for a call here.
      if (mutation.to === 'night')
        for (const x of world.instances)
          if (x.phantom === 'lapsing' && !x.gone && x.source && was.functional(x.source)) {
            x.gone = true;
            say('The pretended ' + abilityName(pack, x.ability) + ' ability lapses: its maker is working (P3).');
          }
      return;
    }
    case 'pick': {
      world.active = mutation.active;
      say('The Storyteller chooses which fields hold (A10).');
      return;
    }
    case 'checkpoint': {
      reconcile(ctx, mutation.label, mutation.seats);
      return;
    }
    case 'note': {
      say(mutation.text);
      return;
    }
    case 'kill':
    case 'run':
    case 'followUp':
    case 'nominate':
    case 'vote':
    case 'execute':
      // Happenings a step is made of: `apply` gives them their rounds.
      return;
    case 'act': {
      const x = world.instances.find((i) => i.id === mutation.instance),
        action = x && characterOf(pack, x.ability)?.actions?.find((a) => a.id === mutation.action);
      if (!x || !action) {
        refuse(ctx, 'No such action here.');
        return;
      }
      const who = nameOf(world, x.holder),
        works = was.functional(x.id);
      if (action.once && x.spent) {
        say(who + ' has already used this.');
        return;
      }
      if (!was.presents(x.id)) {
        refuse(ctx, 'The ' + abilityName(pack, x.ability) + ' ability is not called, so nothing happens (A6).');
        return;
      }
      if (action.once) x.spent = true;
      record(world, {
        event: 'chose',
        by: x.holder,
        instance: x.id,
        part: action.id,
        ...(mutation.choice.player ? { player: mutation.choice.player } : {}),
        ...(mutation.choice.character ? { character: mutation.choice.character } : {}),
      });
      say(
        who +
          ' uses ' +
          action.label +
          (works
            ? '.'
            : ', but the ability is not functional: the protocol runs' +
              (action.once ? ', it is spent,' : '') +
              ' and the effects below do not happen unless said (P1, P3).'),
      );
      for (const effect of action.effects) effectOf(ctx, x, effect, mutation.choice, works);
      return;
    }
  }
};

/**
 * Brings the table to what a later sighting of it shows, seat by seat and by name. Whatever it has to
 * change is unexplained: nothing before it in the line did it. Steps put in before the checkpoint
 * take those changes over, and the list shrinks.
 */
const reconcile = (ctx: Ctx, label: string, seats: CheckpointSeat[]): void => {
  const { world, pack, say } = ctx,
    setup = world.players.length === 0,
    residual: string[] = [];
  const note = (line: string) => {
    if (!setup) residual.push(line);
    say((setup ? '' : 'Unexplained: ') + line);
  };
  say('Checkpoint: ' + label + '.');
  const taken = new Set<string>(),
    seated: string[] = [];
  for (const seat of seats) {
    let p = world.players.find((q) => q.name === seat.name && !taken.has(q.id));
    if (!p) {
      perform({ ...ctx, say: () => undefined }, { type: 'addPlayer', name: seat.name, character: seat.character });
      p = world.players.at(-1)!;
      note(
        seat.name + ' is at the table' + (seat.character ? ' as the ' + abilityName(pack, seat.character) : '') + '.',
      );
    } else if (seat.character && p.character !== seat.character) {
      const from = p.character;
      perform({ ...ctx, say: () => undefined }, { type: 'setCharacter', player: p.id, character: seat.character });
      note(
        seat.name +
          ' is the ' +
          abilityName(pack, seat.character) +
          (from ? ', and was the ' + abilityName(pack, from) : '') +
          '.',
      );
    }
    taken.add(p.id);
    seated.push(p.id);
    const side = seat.alignment ?? typeOf(pack, p.character)?.alignment ?? null;
    if (side && p.alignment !== side) {
      const had = p.alignment;
      p.alignment = side;
      if (had || seat.alignment) note(seat.name + ' is ' + side + (had ? ', and was ' + had : '') + '.');
    }
    if (p.alive && !seat.alive) {
      p.alive = false;
      died(world, p.id);
      note(seat.name + ' is dead.');
    } else if (!p.alive && seat.alive) {
      perform({ ...ctx, say: () => undefined }, { type: 'revive', player: p.id });
      note(seat.name + ' is alive again.');
    }
  }
  for (const p of [...world.players])
    if (!taken.has(p.id)) {
      perform({ ...ctx, say: () => undefined }, { type: 'leave', player: p.id });
      note(p.name + ' is no longer at the table.');
    }
  const order = world.players.map((p) => p.id).join(',');
  world.players.sort((a, b) => seated.indexOf(a.id) - seated.indexOf(b.id));
  if (!setup && order !== world.players.map((p) => p.id).join(',')) note('The seating order is different.');
  // Marked drunk or poisoned on the table, and nothing here is doing it: a field from outside stands in.
  const now = read(world, new Set([...world.active, ...ctx.created]));
  seats.forEach((seat, at) => {
    const id = seated[at]!;
    if (seat.droisoned && now.droisoners(id).length === 0) {
      field(ctx, null, { kind: 'player', id }, null);
      note(seat.name + ' is marked drunk or poisoned, by nothing here.');
    }
  });
  world.residual = residual;
  if (!setup && residual.length === 0) say('Everything in it is accounted for.');
};

/** Applies one mutation. Pure: the world given is not changed. A mutation that cannot apply leaves a note in the log. */
export const apply = (before: World, mutation: Mutation, pack: Rulepack, stamp?: string): World => {
  const world = clone(before),
    created: string[] = [];
  world.log = [];
  world.refused = null;
  world.rounds = 0;
  world.asked = [];
  world.tick = before.tick + 1;
  world.alternatives = [];
  world.unsettled = false;
  world.residual = [];
  let minted = 0;
  const base = stamp ?? 's' + before.serial;
  const ctx: Ctx = {
    world,
    pack,
    was: reading(before),
    created,
    executions: [],
    // A line may open with a name that is no proper noun ("the Storyteller").
    say: (line) => world.log.push(line.charAt(0).toUpperCase() + line.slice(1)),
    mint: (prefix) => prefix + base + '.' + (minted += 1),
  };
  // A death and a part that is run are happenings a step is made of (theory E2): what they set off is
  // judged on the state before them. Everything else is put in by hand, and the step is what follows.
  const answers = mutation.answers ?? {};
  let wave = noWave(),
    start = before;
  // A step whose choice is still open is not finished (E6): nothing is built on it. It is given
  // again with the choice, from the step before.
  const halted = haltOf(before, pack);
  if (halted) {
    refuse(ctx, halted);
    world.asked = before.asked;
    return world;
  }
  if (mutation.type === 'clock') {
    const stays = offClock(before, pack, mutation.to);
    if (stays) {
      refuse(ctx, stays);
      return world;
    }
  }
  switch (mutation.type) {
    case 'kill':
      wave.hits.push({ player: mutation.player, cause: mutation.cause ?? { by: 'outside' } });
      break;
    case 'run': {
      // The calls of one place are one tick (S1): each is judged as things stood before any of them.
      // A part run several times at one call is that many steps, each judged when it is taken (P13).
      const calls = [mutation, ...(mutation.with ?? [])].map((one) => {
        const x = before.instances.find((i) => i.id === one.instance),
          part = x && partsOf(pack, x).find((p) => p.id === one.part);
        return { run: { instance: one.instance, part: one.part }, x, part, turns: takings(part, one.choices) };
      });
      let wrong: string | null = null;
      for (const one of calls)
        if (one.x && one.part && byHand(one.part))
          wrong ??= untimely(before, pack, one.x, one.part) ?? misChosen(before, pack, one.x, one.part, one.turns);
      wrong ??= apart(
        before,
        pack,
        calls.flatMap((one) => (one.x && one.part ? [{ x: one.x, part: one.part }] : [])),
      );
      if (wrong) {
        refuse(ctx, wrong);
        break;
      }
      const most = Math.max(...calls.map((one) => one.turns.length));
      for (let at = 0; at < most; at += 1) {
        const from = at === 0 ? before : clone(world);
        let any = false;
        for (const one of calls) {
          if (at >= one.turns.length) continue;
          const called = call(ctx, from, { ...one.run, choices: one.turns[at] }, answers);
          if (!called) continue;
          wave = any
            ? {
                hits: [...wave.hits, ...called.wave.hits],
                due: [...wave.due, ...called.wave.due],
                events: [...wave.events, ...called.wave.events],
              }
            : called.wave;
          start = called.start;
          any = true;
        }
        if (!any) break;
        if (at < most - 1) {
          resettle(ctx, world.active);
          saturate(ctx, start, answers, wave);
          wave = noWave();
          start = clone(world);
        }
      }
      break;
    }
    case 'followUp':
      // A step of an older scenario. What a trigger does it does in the tick of its event (P11).
      refuse(
        ctx,
        'Nothing is left for a place on the sheet: what a trigger does, it does in the tick of its event (P11).',
      );
      break;
    case 'nominate':
      wave = nominate(ctx, mutation.by, mutation.whom) ?? noWave();
      break;
    case 'vote':
      vote(ctx, mutation.voters);
      break;
    case 'execute':
      execute(ctx, mutation.player);
      break;
    default:
      perform(ctx, mutation);
  }
  resettle(ctx, world.active, mutation.type !== 'pick');
  const settled = { alternatives: world.alternatives, unsettled: world.unsettled };
  saturate(ctx, start, answers, wave);
  // An execution left due is a happening of its own, after everything else its cause set off (D4a, P14).
  for (let n = 0; ctx.executions.length > 0 && n < 8; n += 1) carry(ctx, answers, ctx.executions.shift()!);
  judgeWin(ctx, before.over);
  world.asked = world.asked.filter((ask, at) => world.asked.findLastIndex((other) => other.key === ask.key) === at);
  if (settled.alternatives.length > 0)
    ctx.say('More than one arrangement of fields is consistent; the nearest to before was kept (A10).');
  if (settled.unsettled) ctx.say('No consistent arrangement of fields was found.');
  const now = reading(world),
    inForce = new Set(world.active),
    wasInForce = new Set(before.active);
  for (const f of world.fields)
    if (inForce.has(f.id) !== wasInForce.has(f.id) && !created.includes(f.id) && now.live(f))
      ctx.say('A field ' + (inForce.has(f.id) ? 'comes back into force' : 'drops out of force') + ' (A9).');
  return world;
};

/**
 * Why the clock does not move there, or null. The phases follow one another (the table is laid, then
 * night, day, dusk, night); a night is not left while a place on its sheet is still owed (S5); and
 * nothing moves while an ability made owes the choice of its making (S4).
 */
export const offClock = (world: World, pack: Rulepack, to: 'night' | 'day' | 'dusk'): string | null => {
  const { phase } = world.clock,
    next = phase === 'night' ? 'day' : phase === 'day' ? 'dusk' : 'night';
  if (to !== next)
    return (
      (phase === 'setup' ? 'The table is laid' : 'It is ' + clockLabel(world)) +
      ': what comes next is ' +
      (next === 'night' && phase === 'setup' ? 'the first night' : next) +
      ', not ' +
      to +
      '.'
    );
  const making = owesOnMaking(world, pack);
  if (making)
    return (
      nameOf(world, making.x.holder) +
      "'s " +
      abilityName(pack, making.x.ability) +
      ' ability owes a choice of its making (' +
      (making.part.label ?? making.part.id) +
      '), and the clock does not move until it is made (S4).'
    );
  const left = owing(world, pack)[0];
  if (left)
    return (
      'The night is not over: ' +
      nameOf(world, left.x.holder) +
      "'s " +
      abilityName(pack, left.x.ability) +
      ' ability has not been used (S5).'
    );
  return null;
};

/**
 * An execution (D4, D5): recorded whether or not it kills, and carrying a kill if the player is
 * alive. The day's is the one there may be only one of; an ability's further one is beside it (D4b).
 */
const carry = (ctx: Ctx, answers: Answers, due: { player: string; day: boolean }): void => {
  const { world, say } = ctx,
    p = world.players.find((q) => q.id === due.player);
  if (!p) return;
  if (due.day && (world.clock.phase !== 'day' || dayExecution(world))) {
    say(
      p.name +
        ' is not executed: ' +
        (world.clock.phase === 'day' ? "the day's execution has already happened" : 'it is not day') +
        ' (D4).',
    );
    return;
  }
  const nominated = happened(world, 'today').findLast((e) => e.event === 'nominated' && e.whom === p.id);
  record(world, {
    event: 'executed',
    who: p.id,
    by: nominated?.event === 'nominated' ? nominated.by : null,
    day: due.day,
  });
  say(
    p.name +
      ' is executed' +
      (due.day ? ": the day's execution, and nominations close (D4, D4a)." : ", beside the day's execution (D4b).") +
      (p.alive ? '' : ' They were dead already: nothing follows (D5).'),
  );
  const wave: Wave = { hits: p.alive ? [{ player: p.id, cause: { by: 'execution' } }] : [], due: [], events: [] };
  saturate(ctx, clone(world), answers, wave);
};

const effectOf = (
  ctx: Ctx,
  x: Instance,
  effect: Effect,
  choice: { player?: string; character?: string },
  works: boolean,
) => {
  const { world, pack, say } = ctx,
    who = nameOf(world, x.holder);
  switch (effect.do) {
    case 'droison': {
      if (!works) return;
      const target: Target | null =
        effect.on === 'self'
          ? { kind: 'player', id: x.holder }
          : effect.on === 'chosen'
            ? choice.player
              ? { kind: 'player', id: choice.player }
              : null
            : choice.character
              ? { kind: 'character', character: choice.character }
              : null;
      if (!target) return;
      field(ctx, x.id, target, effect.until ?? null);
      say(
        target.kind === 'player'
          ? nameOf(world, target.id) + ' is droisoned.'
          : 'Whoever is the ' + abilityName(pack, target.character) + ' is droisoned, for as long as this functions.',
      );
      return;
    }
    case 'kill': {
      if (!works || !choice.player) return;
      const p = world.players.find((q) => q.id === choice.player);
      if (p?.alive) {
        p.alive = false;
        say(p.name + ' dies.');
      }
      return;
    }
    case 'gain': {
      if (!choice.character) return;
      instance(ctx, choice.character, x.holder, x.id, effect.binding, { phantom: works ? 'no' : 'lapsing' });
      say(
        works
          ? who + ' gains the ' + abilityName(pack, choice.character) + ' ability.'
          : who +
              ' gains nothing, and only appears to have the ' +
              abilityName(pack, choice.character) +
              ' ability (P3).',
      );
      return;
    }
    case 'grant': {
      if (!choice.character) return;
      const to =
        effect.to === 'self'
          ? x.holder
          : world.players.find((p) => p.alive && typeOf(pack, p.character)?.id === (effect.to as { type: string }).type)
              ?.id;
      const held = world.instances.filter((y) => y.source === x.id && !y.gone && y.binding === effect.binding);
      if (!works) {
        if (effect.to !== 'self' || !to) {
          say('The grant is not made; nobody else is shown anything (P5b).');
          return;
        }
        for (const y of held) y.gone = true;
        instance(ctx, choice.character, to, x.id, effect.binding, {
          phantom: 'pending',
          ignoresOwnDroison: effect.ignoresOwnDroison,
        });
        say(
          who +
            ' is told they have the ' +
            abilityName(pack, choice.character) +
            ' ability. It is a pretence; the grant is still owed (P5b).',
        );
        return;
      }
      if (!to) {
        say('Nobody fits the grant.');
        return;
      }
      const pretence = held.find((y) => y.phantom === 'pending' && y.ability === choice.character && y.holder === to);
      for (const y of held) if (y !== pretence) y.gone = true;
      if (pretence) {
        pretence.phantom = 'no';
        say(
          'The grant is made: the pretended ' +
            abilityName(pack, choice.character) +
            ' ability becomes real, and what it has done stands (P5c).',
        );
        return;
      }
      instance(ctx, choice.character, to, x.id, effect.binding, { ignoresOwnDroison: effect.ignoresOwnDroison });
      say(
        'The grant is made: ' +
          nameOf(world, to) +
          ' has the ' +
          abilityName(pack, choice.character) +
          ' ability (P5).',
      );
      return;
    }
  }
};

/** A short name for a mutation, for a column heading. */
export const describe = (world: World, mutation: Mutation, pack: Rulepack): string => {
  const n = (id: string) => nameOf(world, id),
    c = (id: string | undefined) => (id ? abilityName(pack, id) : '?');
  switch (mutation.type) {
    case 'addPlayer':
      return '+ ' + mutation.name + (mutation.character ? ' (' + c(mutation.character) + ')' : '');
    case 'leave':
      return n(mutation.player) + ' leaves';
    case 'hold':
      return 'Storyteller: + ' + c(mutation.character);
    case 'release':
      return 'Storyteller: − ' + c(world.instances.find((i) => i.id === mutation.instance)?.ability);
    case 'setCharacter':
      return n(mutation.player) + ' becomes ' + c(mutation.character);
    case 'setAlignment':
      return n(mutation.player) + ' turns ' + mutation.alignment;
    case 'kill':
      return n(mutation.player) + (mutation.cause?.by === 'execution' ? ' is executed' : ' dies');
    case 'run': {
      const x = world.instances.find((i) => i.id === mutation.instance),
        part = x && partsOf(pack, x).find((p) => p.id === mutation.part),
        chosen = (mutation.choices ?? []).flatMap((choice) =>
          choice?.player ? [n(choice.player)] : choice?.character ? [c(choice.character)] : [],
        );
      return (
        (x ? (x.holder === STORYTELLER ? 'Storyteller' : n(x.holder)) : '?') +
        ': ' +
        (part?.label ?? mutation.part) +
        (chosen.length > 0 ? ' → ' + chosen.join(', ') : '') +
        (mutation.with ?? [])
          .map((one) => {
            const y = world.instances.find((i) => i.id === one.instance),
              theirs = (one.choices ?? []).flatMap((choice) =>
                choice?.player ? [n(choice.player)] : choice?.character ? [c(choice.character)] : [],
              );
            return (
              '; ' +
              (y ? (y.holder === STORYTELLER ? 'Storyteller' : n(y.holder)) : '?') +
              (theirs.length > 0 ? ' → ' + theirs.join(', ') : '')
            );
          })
          .join('')
      );
    }
    case 'followUp': {
      const x = world.instances.find((i) => i.id === mutation.instance);
      return (x ? c(x.ability) : '?') + ': what was left for the sheet';
    }
    case 'nominate':
      return n(mutation.by) + ' nominates ' + n(mutation.whom);
    case 'vote':
      return mutation.voters.length === 0 ? 'nobody votes' : mutation.voters.map(n).join(', ') + ' vote';
    case 'execute':
      return mutation.player ? n(mutation.player) + ' is executed' : 'the execution';
    case 'revive':
      return n(mutation.player) + ' is revived';
    case 'swapSeats':
      return n(mutation.a) + ' ⇄ ' + n(mutation.b);
    case 'droison':
      return 'droison ' + n(mutation.target);
    case 'endField':
      return 'a field ends';
    case 'clock':
      return mutation.to;
    case 'pick':
      return 'Storyteller picks';
    case 'checkpoint':
      return 'checkpoint: ' + mutation.label;
    case 'note':
      return mutation.text;
    case 'act': {
      const x = world.instances.find((i) => i.id === mutation.instance),
        action = x && characterOf(pack, x.ability)?.actions?.find((a) => a.id === mutation.action);
      return (
        (x ? (x.holder === STORYTELLER ? 'Storyteller' : n(x.holder)) : '?') +
        ': ' +
        (action?.label ?? mutation.action) +
        (mutation.choice.player
          ? ' → ' + n(mutation.choice.player)
          : mutation.choice.character
            ? ' → ' + c(mutation.choice.character)
            : '')
      );
    }
  }
};
