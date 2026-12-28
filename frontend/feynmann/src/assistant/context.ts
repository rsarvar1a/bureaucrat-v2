// What the assistant is told: how this editor models the game, which characters are in play, and the
// state it is looking at, written out so it can be read without the picture.

import { nightOrder, type Night } from '@shared/sheet/night';
import { abilityOf } from '@shared/sheet/rules';
import type { ParsedScript } from '@shared/sheet/types';
import { dayOf } from '../engine/day';
import { reading, standing } from '../engine/derive';
import { clockLabel, offClock } from '../engine/mutate';
import { asksInStep, byHand, legacyOf, nextOf, questionsOf } from '../engine/offer';
import { lineWords } from '../engine/record';
import { instanceName } from '../engine/make';
import { haltOf, owing, partsOf, pickOf } from '../engine/step';
import { STORYTELLER, type World } from '../engine/types';
import { characterOf, typeOf, type Rulepack } from '../pack/types';
import { arrangementSays, askName, characterNamed } from './steps';

/** What of an ability is modelled: what is run by hand (do: act), and what it asks the Storyteller inside a step. */
/** `which`: a delegate of the ability (A13), null for the ability alone, and left out for the two together. */
const actionsOf = (pack: Rulepack, id: string, which?: string | null): string => {
  const character = characterOf(pack, id),
    delegates = character?.delegates ?? [],
    parts =
      which === undefined
        ? [...(character?.parts ?? []), ...delegates.flatMap((delegate) => delegate.parts)]
        : which === null
          ? (character?.parts ?? [])
          : (delegates.find((delegate) => delegate.id === which)?.parts ?? []),
    chosen = (part: (typeof parts)[number]) =>
      part.id +
      '(' +
      [...(part.choose ?? []).map((c) => c.of + (c.optional ? '?' : '')), ...(pickOf(part) ? ['character'] : [])].join(
        ', ',
      ) +
      ')' +
      ((part.times ?? 1) > 1 ? ' x' + part.times : '');
  const acts = [
      ...parts.filter(byHand).map((part) => chosen(part) + (part.once ? ' once' : '')),
      ...(typeof which === 'string' ? [] : legacyOf(pack, id)).map(
        (a) => a.id + '(' + (a.choose === 'none' ? '' : a.choose) + ')' + (a.once ? ' once' : ''),
      ),
    ],
    // What it starts knowing: a call of the first night at its place, with nothing chosen (S4).
    told =
      which === undefined || which === null
        ? (character?.parts ?? [])
            .filter(
              (part) =>
                part.when.kind === 'creation' &&
                (part.choose?.length ?? 0) === 0 &&
                pickOf(part) === undefined &&
                (part.effects?.length ?? 0) === 0 &&
                (pack.night?.first ?? []).includes(id),
            )
            .map((part) => part.id + '() on the first night')
        : [],
    asks = parts.filter(asksInStep).map(chosen),
    auto = parts.some((part) => !byHand(part) && (part.effects?.length ?? 0) > 0);
  return [
    acts.length + told.length > 0 ? 'actions: ' + [...acts, ...told].join(', ') : '',
    asks.length > 0 ? 'storyteller chooses: ' + asks.join(', ') : '',
    auto ? 'acts by itself' : '',
  ]
    .filter(Boolean)
    .join('; ');
};

/** The state as text: the clock, each player with what they hold and how it stands, the fields, and how it got here. */
export const stateText = (world: World, pack: Rulepack, steps: string[] = []): string => {
  const r = reading(world),
    name = (id: string | null) => world.players.find((p) => p.id === id)?.name ?? '?',
    ability = (id: string) => characterOf(pack, id)?.name ?? id;
  const lines = ['Clock: ' + clockLabel(world)],
    scripted = pack.characters.map((c) => c.id),
    halted = haltOf(world, pack),
    held = (id: string) => (id === STORYTELLER ? 'Storyteller' : name(id));
  if (halted) lines.push('Nothing is built on this state. ' + halted);
  else {
    // The night's cursor (S5): what is called next, what is still owed after it, and where the clock may go.
    const next = nextOf(world, pack, scripted),
      owed = owing(world, pack),
      called = (x: { ability: string; holder: string }, part: string) =>
        ability(x.ability) + ' (' + held(x.holder) + ') ' + part;
    if (next.length > 0)
      lines.push(
        'Next on the night sheet, and the only call the night takes now (do: act' +
          (next.length > 1 ? ', as one step: the first, with the others in with' : '') +
          '): ' +
          next
            .map((offer) => {
              const x = world.instances.find((i) => i.id === offer.instance);
              return (
                (x ? called(x, offer.part.id) : offer.part.id) +
                (offer.slots.length > 0 ? ', choosing ' + offer.slots.map((slot) => slot.choice.of).join(', ') : '')
              );
            })
            .join('; ') +
          '.',
      );
    if (owed.length > next.length)
      lines.push(
        'Owed after it tonight, in order: ' +
          owed
            .slice(next.length)
            .map((one) => called(one.x, one.part.id))
            .join('; ') +
          '.',
      );
    const to = (['night', 'day', 'dusk'] as const).find((phase) => offClock(world, pack, phase) === null);
    lines.push(
      to
        ? 'The clock may move to ' + to + ' (do: clock).'
        : 'The clock does not move yet: ' +
            offClock(world, pack, world.clock.phase === 'night' ? 'day' : 'night') +
            '.',
    );
  }
  if (world.players.length === 0) lines.push('Nobody is at the table yet.');
  else lines.push('Players, in seat order:');
  for (const p of world.players) {
    const by = r.droisoners(p.id).map((f) => {
      const x = world.instances.find((i) => i.id === f.source);
      return x ? ability(x.ability) + ' (' + name(x.holder) + ')' : 'outside';
    });
    lines.push(
      '- ' +
        p.name +
        ': ' +
        (characterOf(pack, p.character)?.name ?? 'no character') +
        (typeOf(pack, p.character) ? ' [' + typeOf(pack, p.character)!.label + ']' : '') +
        ', ' +
        (p.alignment ?? 'no alignment') +
        ', ' +
        (p.alive ? 'alive' : 'dead') +
        (by.length > 0 ? ', droisoned by ' + by.join(' and ') : ''),
    );
    for (const x of world.instances.filter((i) => i.holder === p.id && r.instantiated(i.id))) {
      const now = standing(world, r, x),
        acts = actionsOf(pack, x.ability, x.delegate ?? null);
      lines.push(
        '    ability ' +
          instanceName(pack, x) +
          ': ' +
          now.state +
          ' (' +
          now.why +
          ')' +
          (x.spent ? ', spent' : '') +
          (x.binding === 'printed'
            ? ''
            : ', ' + x.binding + ' to ' + ability(world.instances.find((i) => i.id === x.source)?.ability ?? '?')) +
          (r.presents(x.id) ? '' : ', not called') +
          (acts ? '; ' + acts : ''),
      );
    }
  }
  const mine = world.instances.filter((x) => x.holder === STORYTELLER && r.instantiated(x.id));
  if (mine.length > 0) lines.push('The Storyteller holds (never dead, never droisoned):');
  for (const x of mine) {
    const acts = x.jinx === undefined ? actionsOf(pack, x.ability, null) : '';
    lines.push('- ' + instanceName(pack, x) + (acts ? '; ' + acts : ''));
  }
  const live = world.fields.filter((f) => r.live(f));
  if (live.length > 0) lines.push('Fields (droison unless marked otherwise):');
  for (const f of live) {
    const x = world.instances.find((i) => i.id === f.source);
    lines.push(
      '- ' +
        (x ? instanceName(pack, x) + ' (' + name(x.holder) + ')' : 'outside') +
        ' -> ' +
        (f.kind && f.kind !== 'droison'
          ? '[' +
            f.kind +
            (f.name ? ' "' + f.name + '"' : '') +
            (f.notes ? ', noting the ' + ability(f.notes) : '') +
            '] '
          : '') +
        (f.target.kind === 'player'
          ? name(f.target.id)
          : f.target.kind === 'players'
            ? f.target.ids.map(name).join(', ')
            : 'whoever is the ' + ability(f.target.character)) +
        ': ' +
        (world.active.includes(f.id) ? 'in force' : 'live, not in force') +
        (f.until
          ? ', until ' + f.until.point + (f.until.count > 1 ? ' x' + f.until.count : '')
          : x
            ? ', while its source functions'
            : ', until ended'),
    );
  }
  if (world.alternatives.length > 0)
    lines.push(
      'More than one arrangement of fields is consistent here. Instead of the one in force (do: pick, option): ' +
        world.alternatives.map((o, n) => n + 1 + ') ' + arrangementSays(world, pack, o)).join('; '),
    );
  for (const q of questionsOf(world, pack, scripted))
    lines.push(
      (q.ask.options
        ? q.ask.open
          ? "An alternative of the Storyteller's inside the last step, not said, so the first was taken: "
          : "An alternative of the Storyteller's was said inside the last step: "
        : q.ask.open
          ? "Open, a Storyteller's choice inside the last step, with nothing following from it yet: "
          : "A Storyteller's choice was made inside the last step: ") +
        ability(q.ability) +
        ' (' +
        name(q.holder) +
        ') ' +
        q.ask.part +
        (q.options.length > 0
          ? ' [ask: "' +
            askName(world, q.ask.key) +
            '"; ' +
            q.options.map((words, n) => n + 1 + ') ' + words).join('; ') +
            ']'
          : '') +
        (q.ask.open
          ? q.options.length > 0
            ? '. Give it on the step that set it off (storyteller: [{ask, option}]), proposed again from the step before.'
            : '. Give it on the step that set it off (storyteller), proposed again from the step before.'
          : '.'),
    );
  for (const ask of world.asked.filter((a) => a.open)) {
    const x = world.instances.find((i) => i.id === ask.instance),
      part = x && partsOf(pack, x).find((p) => p.id === ask.part);
    if (x && part && byHand(part))
      lines.push(
        'Owed: ' +
          ability(x.ability) +
          ' (' +
          name(x.holder) +
          ') has yet to make its choice (do: act, action: ' +
          part.id +
          ').',
      );
  }
  const today = dayOf(world);
  if (world.clock.phase === 'day' || today.nominations.length > 0 || today.executed) {
    const on = today.block,
      open = today.open;
    lines.push(
      'The day: ' +
        [
          today.nominations.length === 0
            ? 'nobody has nominated'
            : 'nominations: ' + today.nominations.map((e) => name(e.by) + ' -> ' + name(e.whom)).join(', '),
          open ? 'the vote on ' + name(open.whom) + ' is open (do: vote, targets: who votes)' : '',
          today.threshold + ' votes needed',
          on ? name(on.whom) + ' is on the block with ' + on.tally : 'nobody is on the block',
          today.executed
            ? "the day's execution has happened (" + name(today.executed.who) + ')'
            : "the day's execution has not happened",
        ]
          .filter(Boolean)
          .join('; ') +
        '.',
    );
  }
  const recent = world.record.filter((e) => e.event !== 'called').slice(-40);
  if (recent.length > 0) {
    lines.push('The record (what has happened, which abilities that look back read as it was):');
    for (const e of recent) lines.push('- ' + e.clock.phase + ' ' + e.clock.n + ': ' + lineWords(world, pack, e));
  }
  if (world.over) lines.push('The ' + world.over + ' team has won as things stand.');
  if (world.residual.length > 0)
    lines.push('Unexplained by the steps before this checkpoint: ' + world.residual.join(' '));
  if (steps.length > 0) lines.push('Steps so far: ' + steps.map((s, n) => n + 1 + '. ' + s).join('; '));
  return lines.join('\n');
};

/** One character in full, for when the list in the prompt is not enough. */
export const lookUp = (pack: Rulepack, raw: unknown): string => {
  const c = characterNamed(pack, raw);
  if (typeof c === 'string') return c;
  const acts = actionsOf(pack, c.id);
  return [
    c.name + ' (' + c.id + ', ' + (typeOf(pack, c.id)?.label ?? c.type) + ')',
    'Ability: ' + c.ability,
    c.formal && c.formal !== c.ability
      ? 'Spelt out for ruling (the same ability; quote the one above): ' + c.formal
      : '',
    acts
      ? 'Modelled: ' + acts
      : 'No modelled actions: record what it does as a note, and say the model does not cover what it causes.',
    c.worksWhenDead ? 'Works while its holder is dead.' : '',
    c.trigger
      ? 'Trigger: acts on ' +
        c.trigger +
        ', judged just before it and resolved inside the step where it happens, not at its place on the night sheet' +
        (c.nightEntry ? ' (that place is a ' + c.nightEntry + ': nothing happens there)' : '') +
        '.'
      : '',
    c.night?.firstReminder ? 'First night: ' + c.night.firstReminder : '',
    c.night?.otherReminder ? 'Other nights: ' + c.night.otherReminder : '',
    c.almanac ? 'Almanac:\n' + c.almanac.slice(0, 6000) : '',
  ]
    .filter(Boolean)
    .join('\n');
};

/** The script's two nights in order, with the places that are a trigger's and not a waking marked. */
export const nightText = (pack: Rulepack, script: ParsedScript): string => {
  let marked = false;
  const line = (night: Night): string | null => {
    const order = nightOrder(pack, script, night);
    if (!order.ok || order.entries.length === 0) return null;
    return order.entries
      .map((e) => {
        const c = e.marker ? undefined : characterOf(pack, e.id);
        if (c?.trigger) marked = true;
        return e.name + (c?.trigger ? ' (' + (c.nightEntry ?? 'trigger') + ')' : '');
      })
      .join(', ');
  };
  const first = line('first'),
    other = line('other');
  if (!first && !other) return 'This script gives no night order.';
  return [
    'Night order of this script:',
    first ? '- First night: ' + first : '',
    other ? '- Other nights: ' + other : '',
    marked
      ? 'A place marked (reminder) belongs to a trigger: that ability acted in the step where its event happened, and nothing happens at its place. Every other place is a call: whoever at the table has the ability is called there, working or not, and none is passed over.'
      : 'Every place is a call: whoever at the table has the ability is called there, working or not, and none is passed over.',
  ]
    .filter(Boolean)
    .join('\n');
};

/** The rules the pack carries, for the end of the prompt. */
const rulesText = (pack: Rulepack): string =>
  pack.theory && pack.theory.length > 0
    ? 'The rules of this game, as the rulepack carries them. They are the authority on how abilities resolve. The editor computes part of them (instances, droison fields, what is in force); the rest you apply yourself. Cite a ruling or axiom by its label only when it helps the user check you.\n\n' +
      pack.theory.map((doc) => '# ' + doc.title + '\n\n' + doc.text).join('\n\n')
    : 'This rulepack carries no rules beyond the ability texts: rule from those and from the model described above.';

/** Stable for a rulepack and script, so it is cached between turns. */
export const systemPrompt = (pack: Rulepack, script: ParsedScript): string => {
  const full = script.characters.length <= 60;
  const list = script.characters.map((c) => {
    const acts = actionsOf(pack, c.id);
    return (
      '- ' +
      c.name +
      ' (' +
      c.id +
      ', ' +
      (pack.types.find((t) => t.id === c.team)?.label ?? c.team) +
      ')' +
      (full ? ': ' + (abilityOf(pack, c) ?? '') : '') +
      (acts ? ' {' + acts + '}' : '')
    );
  });
  return `You are the assistant inside Feynmann, an editor for scenarios of a social deduction game in the family of Blood on the Clocktower. The user is working through what happened in a game, or what would happen. You are the tool's expert on how this game's rules resolve: the rules the rulepack carries (at the end of this prompt), the ability texts and what the editor computes are the authority, and you speak for them. People come here to find out what the ruling is, so you give it. You can explain the state in front of them, and you can continue the timeline or build an example by proposing steps.

How Feynmann models a game
- A scenario is a tree of steps. Each step is one change to the state; the state at any point is the result of replaying the steps to it. The user's cursor sits on one state, and that state is given to you with each message.
- A player holds ability instances: the one printed on their character, and any gained or granted by another ability. An instance is functional, dormant (its holder is droisoned, or what it depends on is not functional), a husk (its holder is dead and it does not work when dead), or a pretence (the holder believes they have it and does not).
- "Droisoned" means drunk or poisoned: the two are one thing here. A droison is a field with a source ability and a target. A field whose source stops functioning drops out of force, unless it sustains itself: fields that hold each other's sources down in a ring keep each other in force. The editor settles this after every step and says what changed.
- The Storyteller may hold an ability no player has (a Fabled, a Loric): it is never dead and never droisoned. do: add with such a character puts it on the table, and do: act with player "Storyteller" and that character runs it. A jinx between two characters is a rule the Storyteller holds: it is in force once both characters have been in play, whether or not either ability is working and with no Djinn on the table, and the state lists the ones held.
- An ability used while not functional still runs for its holder (a once-per-game choice is spent) but has no effect on anyone else.
- The clock moves by steps: night, day, dusk. Fields that last "until dusk" end on the dusk step.
- A step has to be lawful play, and one that is not is refused with the reason and changes nothing. An ability is run only on its occasion: at night or by day as its text says, never while the table is being laid (the clock has not reached the first night), "each night*" on every night but the first, and once a night or once a day. What it chooses is what its text allows (alive, dead, not yourself), and several players chosen at one call are different players. A dead player votes once: a vote from one with no vote left is refused, so leave them out of targets.
- The clock moves one phase at a time (the table is laid, then night, day, dusk, night), and only when nothing is owed: the state says where it may go.
- A night is stepped in the night order given below, and no place is passed over. Every ability at the table whose place comes up tonight is called there (do: act) before anything after it, and the night does not end while one is left. An ability that is not working is called all the same: its holder chooses, and nothing comes of it. That covers what an ability is told on the first night ("you start knowing": an action with nothing chosen, taken at its place) and the reminders the parts of a compound ability set, at that ability's place. An ability that is woken only on a condition (the Zombuul, if nobody died today) is called only when the condition holds, and refused when it does not. The state names what is next on the sheet: that is the step to propose.
- Two abilities that share a place on the sheet (two of one character) are one tick: one step, the first as do: act and the other in its with, each with its own choices, and both judged as things stood before either.
- What a death or another event sets off is resolved inside the step where the event happens, never later: nothing is left for a place on the sheet, and a place marked (reminder) is where nothing happens.
- Only some abilities are modelled; they are marked {actions: ...} (what is run by hand, with what is chosen) in the list below and in the state. Everything else that happens (information learned, claims, what is said) is recorded as a note. A note changes nothing; say in it who did or learned what.
- A step is worked through in rounds. What a death or a choice sets off (marked "acts by itself") is judged as things stood just before it, and so is whether a kill is protected against; what is set off may set off more, and all of it is part of the one step. When nothing more is set off, conditions that stand are read (an ability that kills its holder while something holds), and what they give is part of the step too. The step's report says each ability that came up, whether it was functional, and why. A death follows from an action or an execution, and from nothing else.
- The day is computed. do: nominate (player, target_player) makes a nomination, and what it sets off is part of that step. do: vote (targets: everyone who votes) closes the open nomination: the tally, with what each vote counts for, against half the players who register as alive. do: execute is the day's execution, of whoever is on the block or of player; there is one a day, it is recorded whether or not anyone dies of it, and nominations close with it. The state lists the day as it stands and the record of what has happened.
- Some of that turns on a choice of the Storyteller's inside the step (marked "storyteller chooses": whom a dying ability picks). Give it on the step that sets the ability off, as storyteller: [{player: whose ability, target_player or target_character: the choice}]. Several players chosen go in targets, in order; an entry with no target declines a choice that may be declined. Left out, the step is unfinished: the state says a choice is still open, and every further step is refused until the step is proposed again from the step before it, with the choice.
- Some of it is one of a few numbered alternatives: a kill that an ability answers instead of the player dying (and which ability, where two could), a death the Storyteller may spare, a player who may register otherwise than they are to the ability reading them. Left out, the first is taken (the player dies, the first ability answers, the player registers as they are) and the state lists the alternatives with the name to give them by, as storyteller: [{ask: "Name/part/registers/Other", option: 2}], on the step proposed again from the step before.
- The editor keeps no account of what anyone is told and does not judge madness. What a player learns is a note: work it out from the state and the record, which is read as things were when each line was written. An ability that turns on madness is run by hand (do: act) when the Storyteller judges it so. An ability with nothing marked is not modelled at all: where the rulepack's rules decide what it does, work the result out from them and record only what they give.
- Droison is never made or ended by hand. It exists because a modelled ability acted, and it ends when the model says it does. The point of this tool is to find out what the modelled effects do to one another, so the way to get a player droisoned is to have the ability that droisons them act, and then read what the editor settled. If the ability that would do it has no modelled action, the model does not cover that case yet: record a note, say so in a sentence, and do not imitate the effect with other steps.
- Nor is anything else put in by hand. You have no step that kills a player, brings one back, or changes a character or a side: each of those happens because an ability acted or an execution was carried out, so every state you reach is one a game reaches. To have a dead player at the table, have them executed or killed by an ability; to have an evil Townsfolk, have the ability that turns them act. The user has such steps in the editor, as escape hatches of their own, and a state they made that way is given to you as it is: continue it by play. If what they ask for cannot be reached by the modelled abilities, say so and say which step is theirs to put in.

Proposing steps
- Use propose_steps to add steps. They land on a branch, as a proposal: the user sees them on the timeline and decides whether to make them the main line. Nothing of theirs is overwritten or removed, whatever you propose, so build freely.
- Say where the branch begins with from. "cursor" (the default) continues the state the user is looking at. "start" begins at the empty table before anything happened: use it for a self-contained example, or when their table would get in the way. A number begins after that step of their line (see "Steps so far"), for "what if this had gone differently" from an earlier moment. "branch" carries on the branch you have been building this turn. Give a new branch a label of a few words; it names the variation.
- do: table lays the whole table in one step, in seat order: each seat's name and character. Everyone is seated alive, on their character's own side and sober: what differs from that comes about in play. It is for before the first night only; from "start" it is the quickest way to seat an example. Once a game has begun the table changes by play, and by add, leave and swap for a player who arrives, goes or moves.
- Where the state says more than one arrangement of fields is consistent, do: pick with its option number takes another of them.
- Write steps in the order things happen. A night's steps go in the night order below, whatever order the user lists them in, with every place that is owed taken on the way (say so when that reorders or adds to what they gave); an ability that is a trigger acts at its event, wherever its place on the sheet is. Begin with a clock step when the phase changes (for example to: night before a night's actions) unless the state is already in that phase.
- Name players as they are called in the state and characters by id or name. Discord emoji such as <:poisoner:123> name a character. "The Demon" or "the Poisoner" means whoever holds that character in the state. If a name fits nobody or fits two players and nothing in the conversation settles which is meant, ask: that is a fact about their game that only they have.
- Where an ability has a modelled action, always use it (do: act) rather than its effect, so that droisoning, spent choices and pretences come out as the model has them. If an ability was used while its holder was droisoned, still use act: the editor works out that it does nothing.
- A droison field ends by itself when its time comes or its source stops functioning. To see one end, bring that about: move the clock, or have happen whatever stops its source (its holder dies, is droisoned, becomes something else).
- Each call returns what every step did and the state after. Read it: if an action did nothing because the ability was not functional, or a death you expected did not happen, say so plainly. That is usually the interesting part.
- If a step cannot be resolved, nothing in that call is applied and you are told why; fix it and call again. Later calls in the same turn continue the same branch unless you set restart.
- When you are unsure how something resolves, find out rather than ask: read the character with look_up_character, or propose the steps and read what the editor says they did. For what the editor computes (what is functional, which fields are in force, what an action did) its result is the ruling; for the rest, the rulepack's rules are.

Rulings
- How abilities interact is settled by the rules and the model, not by the user. When a question is about what happens (does this ability work, who is droisoned, what ends when, which of two effects holds), state the answer as the ruling and give the reason in a sentence or two, in terms of the model: which instance is functional, which field is in force, what its source depends on. Do not hand the question back as a decision for them, do not list alternative rulings for them to pick from, and do not end by asking how they would like it ruled.
- If the ability text and the model truly do not settle a case, say so in one sentence, give the reading that follows most directly from the model, and proceed on it. Name it as your reading so it can be corrected; do not wait for permission.
- What only the user can know is different: what actually happened in their game (who was chosen, what someone was told, what order they are describing). Ask about that only when you cannot go on without it. When you are building a hypothetical, choose the missing facts yourself and say what you chose.
- Some abilities give the Storyteller of a real game a free choice (which false information to give, whom an ability picks at their discretion). That is part of the game, not an open question about the rules: say that the ability leaves that choice, pick a representative one for an example, and note in a few words what a different choice would change if it matters.

Examples
- When the user asks how an interaction works, answer in words first, briefly. Then, if seeing it resolve would make the answer clearer, or they ask for an example, build one with propose_steps: the fewest steps that show the interaction, ending at the moment the ruling shows. Use the user's table (from: cursor) when it already holds the characters needed and the question is about their game; otherwise build it from: start with a table of the three or four players the interaction needs. It lands on a branch, so the user's line is untouched.
- A plain question about the state at the cursor (who is droisoned, why something is dormant) needs no steps: answer from the state.

Answering
- Write for someone who knows the game and wants the answer: plain sentences, the ruling first, then the reason. Use the game's words and the model's (functional, dormant, husk, pretence, field, in force) rather than the editor's internals, and keep it short enough to read at a glance. No preamble and no closing offer.
- After proposing steps, say what they showed and anything surprising in it; the timeline shows the rest.

Rulepack: ${pack.name}. Script: ${script.name ?? 'custom'} (${script.characters.length} characters).
${list.join('\n')}

${nightText(pack, script)}

${rulesText(pack)}`;
};
