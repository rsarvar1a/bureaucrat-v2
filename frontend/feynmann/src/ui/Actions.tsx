// Everything that can be done to the state at the cursor, laid out for the actions window: time, a new
// player and a note along the top, the table to pick from, then the picked player's state and abilities
// side by side, with what the night's sheet asks for next and the day's nominations beneath the table
// when there are any. Each press is one mutation, and so one new column. A step the rules do not allow
// is not offered: its control is shut, and says why.

import { useState } from 'react';
import { dayOf, weightOf } from '../engine/day';
import { reading } from '../engine/derive';
import { instanceName } from '../engine/make';
import { offClock } from '../engine/mutate';
import {
  answerAt,
  legacyOf,
  nextOf,
  offersOf,
  questionsOf,
  roomAt,
  runOf,
  sharersOf,
  standingAt,
  type Offer,
  type Places,
  type Slot,
} from '../engine/offer';
import { haltOf } from '../engine/step';
import { STORYTELLER, type Answer, type Choice, type Instance, type Mutation, type Until } from '../engine/types';
import { characterOf, jinxWords, typeOf, type Action } from '../pack/types';
import { useStore } from '../store';
import { Art } from './Art';
import { Picker, type Item } from './Picker';

const UNTIL: Record<string, Until | null> = {
  dusk: { point: 'dusk', count: 1 },
  'three dusks': { point: 'dusk', count: 3 },
  'next night': { point: 'night', count: 1 },
  'it is ended': null,
};

export const Actions = ({ done }: { done?: () => void }) => {
  const tree = useStore((s) => s.tree),
    pack = useStore((s) => s.pack),
    at = useStore((s) => s.at),
    step = useStore((s) => s.play),
    answer = useStore((s) => s.answer),
    refusal = useStore((s) => s.refusal),
    selected = useStore((s) => s.selected),
    select = useStore((s) => s.select);
  // The window is told of each step taken, to close or to stay. A step refused leaves it as it is.
  const play = (mutation: Mutation) => {
    if (step(mutation)) done?.();
  };
  const world = at(tree, tree.cursor),
    r = reading(world);
  const [name, setName] = useState(''),
    [character, setCharacter] = useState(pack.characters[0]?.id ?? '');
  const [choices, setChoices] = useState<Record<string, string>>({}),
    [until, setUntil] = useState('dusk'),
    [from, setFrom] = useState(''),
    [note, setNote] = useState(''),
    [votes, setVotes] = useState<string[]>([]);
  const first = pack.characters[0]?.id ?? '',
    known = pack.characters.some((c) => c.id === character) ? character : first;
  const chosenPlayer =
    selected?.kind === 'player'
      ? selected.id
      : selected?.kind === 'instance'
        ? world.instances.find((x) => x.id === selected.id)?.holder
        : undefined;
  const player = world.players.find((p) => p.id === chosenPlayer);
  const nameOf = (id: string | undefined) => world.players.find((p) => p.id === id)?.name ?? '?';
  const characterItems: Item[] = pack.types.flatMap((type) =>
    pack.characters
      .filter((c) => c.type === type.id)
      .map((c) => ({ id: c.id, label: c.name, art: c.id, group: type.label })),
  );
  const playerItems: Item[] = world.players.map((p) => ({
    id: p.id,
    label: p.name,
    sub: characterOf(pack, p.character)?.name ?? '',
    art: p.character,
  }));
  const sourceItems: Item[] = [
    { id: '', label: 'from outside' },
    ...world.instances
      .filter((x) => r.instantiated(x.id))
      .map((x) => ({
        id: x.id,
        label: instanceName(pack, x),
        sub: '(' + nameOf(x.holder) + ')',
        art: x.ability,
      })),
  ];
  const set = (key: string) => (value: string) => setChoices({ ...choices, [key]: value });
  const add = () => {
    // A character the Storyteller holds is put on the table as it is: nobody is seated.
    if (typeOf(pack, known)?.storyteller) play({ type: 'hold', character: known });
    else
      play({
        type: 'addPlayer',
        name: name.trim() || 'Player ' + (world.players.length + 1),
        character: known || null,
      });
    setName('');
  };
  const run = (instance: string, action: Action) => {
    const picked =
      choices[instance + action.id] ??
      (action.choose === 'player' ? world.players[0]?.id : action.choose === 'character' ? first : '') ??
      '';
    const choice: Choice =
      action.choose === 'player' ? { player: picked } : action.choose === 'character' ? { character: picked } : {};
    play({ type: 'act', instance, action: action.id, choice });
  };

  // What a choice stands at before anything is picked: the first it may be of, or nobody where it may be declined.
  const pickedAt = (key: string, places: Places): string[] =>
    standingAt(
      world,
      pack,
      places,
      places.slots.map((_, n) => choices[key + ':' + n]),
    );
  const answersOf = (slots: Slot[], picked: string[]): Answer[] => slots.map((slot, n) => answerAt(slot, picked[n]));
  // What a place may be of with the others as they stand: never a player chosen at another (P16).
  const itemsAt = (places: Places, picked: string[], n: number): Item[] => {
    const slot = places.slots[n]!;
    if (slot.choice.of !== 'player') return characterItems.filter((item) => slot.characters.includes(item.id));
    const room = roomAt(world, pack, places, picked, n);
    return playerItems.filter((item) => room.includes(item.id));
  };
  const lawful = (places: Places, picked: string[]): boolean =>
    places.slots.every((_, n) => !picked[n] || itemsAt(places, picked, n).some((item) => item.id === picked[n]));
  const keyOf = (offer: Offer) => offer.instance + '/' + offer.part.id;
  const fit = (offer: Offer): boolean => {
    const picked = pickedAt(keyOf(offer), offer);
    return (
      !offer.spent &&
      offer.barred === null &&
      !r.husk(offer.instance) &&
      lawful(offer, picked) &&
      offer.slots.every((slot, n) => slot.choice.optional || !!picked[n])
    );
  };
  // The calls of one place are one step (S1): each with its own choices.
  const runCalls = (offers: Offer[]) => {
    const mutation = runOf(
      offers.map((offer) => ({
        offer,
        choices: answersOf(offer.slots, pickedAt(keyOf(offer), offer)),
        ...(offer.options.length > 0 ? { either: Number(choices[keyOf(offer) + ':either'] ?? 0) } : {}),
      })),
    );
    if (mutation) play(mutation);
  };
  const whose = (offer: Offer): string => {
    const x = world.instances.find((i) => i.id === offer.instance);
    return x ? instanceName(pack, x) + ' (' + (x.holder === STORYTELLER ? 'Storyteller' : nameOf(x.holder)) + ')' : '?';
  };
  // One step as it is given: a row for each call of the place, and the press that takes them together.
  const calls = (offers: Offer[], named: boolean) =>
    offers.map((offer, at) => {
      const key = keyOf(offer),
        picked = pickedAt(key, offer),
        first = offers[0]!,
        shut = offers.find((one) => one.barred !== null)?.barred;
      return (
        <div
          key={key}
          className="row"
          {...(at === 0 ? { 'data-part': offer.part.id } : { 'data-with': offer.part.id })}
        >
          {(named || at > 0) && (
            <span className="named">
              <Art pack={pack} id={world.instances.find((i) => i.id === offer.instance)?.ability} size={22} />
              {whose(offer)}
            </span>
          )}
          {offer.slots.map((slot, n) => (
            <Picker
              key={n}
              pack={pack}
              items={itemsAt(offer, picked, n)}
              value={picked[n] ?? ''}
              onChange={set(key + ':' + n)}
              placeholder={slot.choice.optional ? 'nobody' : 'choose…'}
            />
          ))}
          {offer.options.length > 0 && (
            <select value={choices[key + ':either'] ?? '0'} onChange={(e) => set(key + ':either')(e.target.value)}>
              {offer.options.map((words, n) => (
                <option key={n} value={n}>
                  {words}
                </option>
              ))}
            </select>
          )}
          {at === offers.length - 1 && (
            <button
              className={named ? 'primary' : undefined}
              disabled={!offers.every(fit)}
              title={shut ?? undefined}
              onClick={() => runCalls(offers)}
            >
              {first.label}
              {offers.length > 1 ? ', together' : ''}
              {named ? '' : first.owed ? ' (owed)' : first.spent ? ' (used)' : ''}
            </button>
          )}
        </div>
      );
    });
  const every = pack.characters.map((c) => c.id),
    questions = questionsOf(world, pack, every),
    halted = haltOf(world, pack),
    next = nextOf(world, pack, every),
    today = dayOf(world),
    byDay = world.clock.phase === 'day';
  // Only those who may vote on what is open count, whatever was ticked for the nomination before it.
  const voting = votes.filter((id) => today.voters.includes(id)),
    tally = voting.reduce((sum, id) => sum + weightOf(r, id), 0);
  const nominator = choices['nominator'] ?? player?.id ?? world.players[0]?.id ?? '',
    nominee = choices['nominee'] ?? '';

  const say = () => {
    if (!note.trim()) return;
    play({ type: 'note', text: note.trim(), character: player?.character ?? null });
    setNote('');
  };

  // One ability, with what of it is run by hand: a player's, or one the Storyteller holds (A14).
  const well = (x: Instance) => {
    const actions = x.delegate === undefined ? legacyOf(pack, x.ability) : [],
      offers = offersOf(world, pack, x, every);
    const state = r.functional(x.id)
      ? 'functional'
      : x.phantom !== 'no'
        ? 'phantom'
        : r.husk(x.id)
          ? 'husk'
          : 'dormant';
    return (
      <div key={x.id} className="well ability" data-ability={x.ability}>
        <div className="named">
          <Art pack={pack} id={x.ability} size={30} />
          <b>{instanceName(pack, x)}</b>
          <span className={'chip ' + state}>
            {state}
            {x.spent ? ' · spent' : ''}
          </span>
          {x.holder === STORYTELLER && x.jinx === undefined && (
            <button data-action="release" onClick={() => play({ type: 'release', instance: x.id })}>
              Put away
            </button>
          )}
        </div>
        {x.jinx !== undefined && <p className="small">{jinxWords(pack, x.jinx)}</p>}
        {/* What shares its place tonight is called in the same step (S1). */}
        {offers.map((offer) => calls([offer, ...sharersOf(world, pack, offer, every)], false))}
        {actions.map((action) => (
          <div key={action.id} className="row" data-action={action.id}>
            {action.choose === 'player' && (
              <Picker
                pack={pack}
                items={playerItems}
                value={choices[x.id + action.id] ?? world.players[0]?.id ?? ''}
                onChange={set(x.id + action.id)}
              />
            )}
            {action.choose === 'character' && (
              <Picker
                pack={pack}
                items={characterItems}
                value={choices[x.id + action.id] ?? first}
                onChange={set(x.id + action.id)}
              />
            )}
            <button
              disabled={(action.once && x.spent) || r.husk(x.id) || halted !== null}
              title={halted ?? undefined}
              onClick={() => run(x.id, action)}
            >
              {action.label}
            </button>
          </div>
        ))}
      </div>
    );
  };
  const held = world.instances.filter((x) => x.holder === STORYTELLER && r.instantiated(x.id));

  return (
    <div className="actions">
      {refusal && (
        <p className="error" data-role="refusal">
          {refusal}
        </p>
      )}
      <div className="act-top">
        <section>
          <h4>Time</h4>
          <div className="row">
            {/* The phases follow one another, and a night is not left while a place of it is owed (S5). */}
            {(['night', 'day', 'dusk'] as const).map((to) => {
              const off = halted ?? offClock(world, pack, to);
              return (
                <button
                  key={to}
                  data-clock={to}
                  disabled={off !== null}
                  title={off ?? undefined}
                  onClick={() => play({ type: 'clock', to })}
                >
                  {to === 'night' ? 'Night' : to === 'day' ? 'Day' : 'Dusk'}
                </button>
              );
            })}
            {world.over && <span className="chip">The {world.over} team has won</span>}
          </div>
        </section>
        <section>
          <h4>Add a player</h4>
          <div className="row" data-role="add">
            <input
              className="grow"
              value={name}
              placeholder={'Player ' + (world.players.length + 1)}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') add();
              }}
            />
            <Picker pack={pack} items={characterItems} value={known} onChange={setCharacter} />
            <button className="primary" onClick={add}>
              Add
            </button>
          </div>
        </section>
        <section>
          <h4>Note</h4>
          <div className="row" data-role="note">
            <input
              className="grow"
              value={note}
              placeholder={player ? 'What ' + player.name + ' learns, says or claims…' : 'Something said or learned…'}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') say();
              }}
            />
            <button disabled={!note.trim()} onClick={say}>
              Note
            </button>
          </div>
        </section>
      </div>

      <section>
        <h4>Players</h4>
        <div className="seat-grid" data-role="player">
          {world.players.map((p) => (
            <button
              key={p.id}
              className="seat-chip"
              aria-pressed={p.id === player?.id}
              data-dead={!p.alive || undefined}
              onClick={() => select({ kind: 'player', id: p.id })}
            >
              <Art pack={pack} id={p.character} size={30} />
              <span>
                <b>{p.name}</b>
                <small>
                  {characterOf(pack, p.character)?.name ?? 'no character'}
                  {p.alive ? '' : ' · dead'}
                  {r.droisoners(p.id).length > 0 ? ' · droisoned' : ''}
                </small>
              </span>
            </button>
          ))}
        </div>
      </section>

      {next.length > 0 && (
        <section data-role="next">
          <h4>Next on the night sheet</h4>
          {calls(next, true)}
        </section>
      )}

      {held.length > 0 && (
        <section data-role="storyteller">
          <h4>Storyteller</h4>
          {held.map(well)}
        </section>
      )}

      {byDay && (
        <section data-role="day">
          <h4>The day</h4>
          <div className="row">
            <Picker pack={pack} items={playerItems} value={nominator} onChange={set('nominator')} />
            <span className="muted">nominates</span>
            <Picker pack={pack} items={playerItems} value={nominee} onChange={set('nominee')} placeholder="whom…" />
            <button
              disabled={!nominator || !nominee}
              onClick={() => {
                setVotes([]);
                play({ type: 'nominate', by: nominator, whom: nominee });
              }}
            >
              Nominate
            </button>
          </div>
          {today.open && (
            <>
              <p className="muted small">
                {nameOf(today.open.by)} has nominated {nameOf(today.open.whom)}. Who votes: {tally} of {today.threshold}{' '}
                needed.
              </p>
              <div className="seat-grid" data-role="votes">
                {world.players
                  .filter((p) => today.voters.includes(p.id))
                  .map((p) => (
                    <button
                      key={p.id}
                      className="seat-chip"
                      aria-pressed={voting.includes(p.id)}
                      data-dead={!p.alive || undefined}
                      onClick={() =>
                        setVotes(voting.includes(p.id) ? voting.filter((id) => id !== p.id) : [...voting, p.id])
                      }
                    >
                      <Art pack={pack} id={p.character} size={30} />
                      <span>
                        <b>{p.name}</b>
                        <small>
                          {p.alive ? 'votes' : 'dead: one vote left'}
                          {weightOf(r, p.id) === 1 ? '' : ' · counts ' + weightOf(r, p.id)}
                        </small>
                      </span>
                    </button>
                  ))}
              </div>
              <div className="row">
                <button
                  className="primary"
                  onClick={() => {
                    play({ type: 'vote', voters: voting });
                    setVotes([]);
                  }}
                >
                  Close the vote
                </button>
              </div>
            </>
          )}
          <div className="row">
            <span className="chip">
              {today.executed
                ? nameOf(today.executed.who) + ' has been executed today'
                : today.block
                  ? nameOf(today.block.whom) + ' is on the block with ' + today.block.tally
                  : 'Nobody is on the block'}
            </span>
            <button
              disabled={!!today.executed || (!today.block && !today.open)}
              onClick={() => play({ type: 'execute' })}
            >
              Execute the block
            </button>
          </div>
        </section>
      )}

      {player && (
        <div className="act-player">
          <section>
            <h3>{player.name}</h3>
            <div className="row">
              {player.alive ? (
                <button
                  title="A death put in by hand: nothing protects from it or answers it."
                  onClick={() => play({ type: 'kill', player: player.id })}
                >
                  Kill
                </button>
              ) : (
                <button onClick={() => play({ type: 'revive', player: player.id })}>Revive</button>
              )}
              {/* By day it is the day's execution, of anyone, dead or not; at any other time a death by one. */}
              {(byDay || player.alive) && (
                <button
                  disabled={byDay && !!today.executed}
                  title={
                    byDay
                      ? "The day's execution: there is one a day, and it happens whether or not anyone dies of it."
                      : "A death by execution outside the day's own."
                  }
                  onClick={() =>
                    play(
                      byDay
                        ? { type: 'execute', player: player.id }
                        : { type: 'kill', player: player.id, cause: { by: 'execution' } },
                    )
                  }
                >
                  Execute
                </button>
              )}
              <button
                onClick={() =>
                  play({
                    type: 'setAlignment',
                    player: player.id,
                    alignment: player.alignment === 'evil' ? 'good' : 'evil',
                  })
                }
              >
                Turn {player.alignment === 'evil' ? 'good' : 'evil'}
              </button>
              <button
                onClick={() => {
                  play({ type: 'leave', player: player.id });
                  select(null);
                }}
              >
                Leaves
              </button>
            </div>
            <div className="field">
              <span className="field-label">Becomes</span>
              <div className="row">
                <Picker
                  pack={pack}
                  items={characterItems}
                  value={choices['change'] ?? known}
                  onChange={set('change')}
                />
                <button
                  onClick={() =>
                    play({ type: 'setCharacter', player: player.id, character: choices['change'] ?? known })
                  }
                >
                  Becomes
                </button>
              </div>
            </div>
            <div className="field">
              <span className="field-label">Droisoned</span>
              <div className="row">
                <Picker
                  pack={pack}
                  items={sourceItems}
                  value={world.instances.some((x) => x.id === from) ? from : ''}
                  onChange={setFrom}
                />
                <select value={until} onChange={(e) => setUntil(e.target.value)}>
                  {Object.keys(UNTIL).map((k) => (
                    <option key={k} value={k}>
                      until {k}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    play({
                      type: 'droison',
                      target: player.id,
                      source: world.instances.some((x) => x.id === from) ? from : null,
                      until: UNTIL[until] ?? null,
                    })
                  }
                >
                  Droison
                </button>
              </div>
            </div>
            {world.players.length > 1 && (
              <div className="field">
                <span className="field-label">Swap seats</span>
                <div className="row">
                  <Picker
                    pack={pack}
                    items={playerItems.filter((p) => p.id !== player.id)}
                    value={choices['swap'] ?? ''}
                    onChange={set('swap')}
                    placeholder="with…"
                  />
                  <button
                    disabled={!choices['swap']}
                    onClick={() => play({ type: 'swapSeats', a: player.id, b: choices['swap']! })}
                  >
                    Swap
                  </button>
                </div>
              </div>
            )}
          </section>
          <section>
            <h4>Abilities</h4>
            {world.instances.filter((x) => x.holder === player.id && r.instantiated(x.id)).map(well)}
          </section>
        </div>
      )}

      {world.fields.some((f) => r.live(f)) && <h4>Fields</h4>}
      {world.fields
        .filter((f) => r.live(f))
        .map((f) => {
          const source = world.instances.find((x) => x.id === f.source);
          return (
            <div key={f.id} className="row field-row">
              <span className="named">
                <Art pack={pack} id={source?.ability} size={22} />
                {source ? instanceName(pack, source) : 'outside'} →{' '}
                {f.target.kind === 'player' ? (
                  nameOf(f.target.id)
                ) : f.target.kind === 'players' ? (
                  f.target.ids.map(nameOf).join(', ')
                ) : (
                  <>
                    <Art pack={pack} id={f.target.character} size={22} />
                    {characterOf(pack, f.target.character)?.name}
                  </>
                )}
                {f.kind === 'mark' && (
                  <span className="chip" data-role="mark">
                    {f.name ?? 'mark'}
                    {f.notes ? ': ' + (characterOf(pack, f.notes)?.name ?? f.notes) : ''}
                  </span>
                )}
              </span>
              <button onClick={() => play({ type: 'endField', field: f.id })}>End</button>
            </div>
          );
        })}
      {questions.length > 0 && (
        <>
          <h4>Storyteller's choice in this step</h4>
          {questions.map((q) => {
            const key = 'ask:' + q.ask.key,
              places: Places = { instance: q.ask.instance, part: { id: q.ask.part }, slots: q.slots },
              picked = pickedAt(key, places),
              ready = lawful(places, picked) && q.slots.every((slot, n) => slot.choice.optional || picked[n]);
            return (
              <div key={q.ask.key} className="row" data-ask={q.ask.part}>
                <span className="named">
                  <Art pack={pack} id={q.ability} size={22} />
                  {characterOf(pack, q.ability)?.name} ({nameOf(q.holder)}): {q.label}
                </span>
                {q.slots.map((slot, n) => (
                  <Picker
                    key={n}
                    pack={pack}
                    items={itemsAt(places, picked, n)}
                    value={picked[n] ?? ''}
                    onChange={set(key + ':' + n)}
                    placeholder={slot.choice.optional ? 'nobody' : 'choose…'}
                  />
                ))}
                {q.options.length > 0 && (
                  <select
                    value={choices[key + ':either'] ?? '0'}
                    onChange={(e) => set(key + ':either')(e.target.value)}
                  >
                    {q.options.map((words, n) => (
                      <option key={n} value={n}>
                        {words}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  className={q.ask.open ? 'primary' : undefined}
                  disabled={!ready}
                  title={
                    q.ask.open
                      ? 'The choice is made inside this step, and what follows from it is part of the step.'
                      : 'A different choice here is a variation beside this step.'
                  }
                  onClick={() => {
                    answer(
                      q.ask.key,
                      q.options.length > 0 ? Number(choices[key + ':either'] ?? 0) : answersOf(q.slots, picked),
                    );
                    done?.();
                  }}
                >
                  {q.ask.open ? 'Choose' : 'Choose differently'}
                </button>
              </div>
            );
          })}
        </>
      )}
      {world.alternatives.length > 0 && (
        <>
          <h4>Storyteller's choice</h4>
          {world.alternatives.map((active, n) => (
            <div key={n} className="row">
              <button onClick={() => play({ type: 'pick', active })}>
                Use arrangement {n + 2} ({active.length} in force)
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  );
};
