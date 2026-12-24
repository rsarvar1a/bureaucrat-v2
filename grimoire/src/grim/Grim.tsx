import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { describe } from '@clocktower/characters';
import { setupCounts } from '@clocktower/setup';
import { Token } from '../components/Token';
import { Icon } from '../components/Icon';
import { dropTarget, inward, ringLayout, type Drop, type Point } from '../game/layout';
import { heldIds, wakeOrder } from '../game/night';
import {
  cycleLife,
  lifeOf,
  moveSeat,
  playerSeats,
  removeReminder,
  seatLabel,
  setNight,
  swapSeats,
  tally,
} from '../game/reduce';
import { iconsOf, scriptName } from '../game/script';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';
import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';

const DRAG_AFTER = 6;

type Drag = { index: number; pointer: number; from: Point; at: Point; moving: boolean };

/** The size of the element the ring is drawn in, kept current. */
const useSize = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
};

/**
 * The page: seats in a ring. With the grimoire shown, each seat carries its token, its reminders
 * and its place in the night; hidden, it is the town square, where a seat shows only who is
 * alive, dead, or dead with the vote spent, and nothing secret is drawn at all.
 */
export const Grim = () => {
  const { game, script, lookup } = useTable();
  const open = useUi((state) => state.open);
  const tokenScale = useSettings((state) => state.tokenScale);
  const nightBadges = useSettings((state) => state.nightBadges);
  const [ref, size] = useSize();
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragged = useRef(false);

  const shown = game.grimShown;
  const ring = useMemo(
    () => ringLayout(game.seats.length, size.width, size.height, tokenScale),
    [game.seats.length, size.width, size.height, tokenScale],
  );
  const order = useMemo(
    () => (shown && nightBadges ? wakeOrder(script, game.night, heldIds(game), lookup) : new Map<string, number>()),
    [shown, nightBadges, script, game, lookup],
  );
  const counts = tally(game, lookup);
  const setup = setupCounts(playerSeats(game, lookup).length);
  const drop: Drop | null = drag?.moving ? dropTarget(ring, drag.at, drag.index) : null;

  const local = (event: ReactPointerEvent): Point => {
    const box = ref.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const begin = (index: number, event: ReactPointerEvent) => {
    if (event.button !== 0) return;
    const at = local(event);
    setDrag({ index, pointer: event.pointerId, from: at, at, moving: false });
  };

  const move = (event: ReactPointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const at = local(event);
    const moving = drag.moving || Math.hypot(at.x - drag.from.x, at.y - drag.from.y) > DRAG_AFTER;
    if (moving && !drag.moving) ref.current?.setPointerCapture(event.pointerId);
    setDrag({ ...drag, at, moving });
  };

  const end = (event: ReactPointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (drag.moving) {
      const seat = game.seats[drag.index];
      const target = dropTarget(ring, local(event), drag.index);
      if (seat && target?.kind === 'swap') apply((g) => swapSeats(g, seat.id, g.seats[target.index]!.id));
      if (seat && target?.kind === 'move') apply((g) => moveSeat(g, seat.id, target.index));
      // The click that follows a drag is the drag letting go, not a press on the token.
      dragged.current = true;
      setTimeout(() => (dragged.current = false), 0);
    }
    setDrag(null);
  };

  const press = (action: () => void) => () => {
    if (!dragged.current) action();
  };

  // The gap a moving seat would land in, as a point on the ring between its two neighbours.
  const gap = (() => {
    if (!drag || drop?.kind !== 'move') return null;
    const before = drop.index >= drag.index ? drop.index : drop.index - 1;
    const angle = ((before + 0.5) / game.seats.length) * 2 * Math.PI;
    return { x: ring.cx + ring.rx * Math.sin(angle), y: ring.cy - ring.ry * Math.cos(angle) };
  })();

  const reminderSize = ring.token * 0.4;

  return (
    <main
      ref={ref}
      className="grim"
      data-shown={shown}
      data-dragging={drag?.moving || undefined}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={() => setDrag(null)}
      style={{ ['--token' as string]: `${ring.token}px` }}
    >
      <div className="centre" style={{ left: ring.cx, top: ring.cy }}>
        <h1>{scriptName(game.script)}</h1>
        {game.seats.length === 0 ? (
          <p className="muted">
            An empty table. Add seats to begin.
            <br />
            <button className="primary" onClick={() => open({ kind: 'seats' })}>
              Seats
            </button>
          </p>
        ) : (
          <>
            <p className="tally">
              <span title="Players">{counts.players} players</span>
              {counts.travellers > 0 && <span title="Travellers">+{counts.travellers}</span>}
              <span title="Alive">{counts.alive} alive</span>
              <span title="Votes left">{counts.votes} votes</span>
              <span title="Votes needed to execute">{counts.majority} to execute</span>
            </p>
            {setup && (
              <p className="setup" title="Townsfolk, Outsiders, Minions, Demons for this many players">
                <span data-team="townsfolk">{setup.townsfolk}</span>
                <span data-team="outsider">{setup.outsider}</span>
                <span data-team="minion">{setup.minion}</span>
                <span data-team="demon">{setup.demon}</span>
              </p>
            )}
            {shown && (
              <button
                className="ghost night"
                onClick={() => apply((g) => setNight(g, g.night === 'first' ? 'other' : 'first'))}
                title="Which night the numbers on the tokens are for"
              >
                {game.night === 'first' ? 'First night' : 'Other nights'}
              </button>
            )}
          </>
        )}
      </div>

      {game.seats.map((seat, index) => {
        const home = ring.seats[index];
        if (!home) return null;
        const moving = drag?.moving && drag.index === index;
        const at = moving ? drag.at : home;
        const character = shown ? lookup(seat.character) : null;
        const life = lifeOf(seat);
        const name = seatLabel(seat, index);
        return (
          <div key={seat.id} className="seat-layer">
            {shown &&
              !moving &&
              seat.reminders.map((reminder, n) => {
                const spot = inward(ring, home, ring.token * 0.5 + reminderSize * (n + 0.62));
                const owner = lookup(reminder.character);
                return (
                  <button
                    key={reminder.id}
                    className="reminder"
                    style={{ left: spot.x, top: spot.y, width: reminderSize, height: reminderSize }}
                    title={`${owner ? `${owner.name}: ` : ''}${reminder.text} (click to remove)`}
                    onClick={() => apply((g) => removeReminder(g, seat.id, reminder.id))}
                  >
                    {owner && <Icon sources={iconsOf(owner, null)} />}
                    <span>{reminder.text}</span>
                  </button>
                );
              })}
            <div
              className="seat"
              style={{ left: at.x, top: at.y }}
              data-life={life}
              data-moving={moving || undefined}
              data-target={(drop?.kind === 'swap' && drop.index === index) || undefined}
              onPointerDown={(event) => begin(index, event)}
            >
              {shown ? (
                <button
                  className="seat-token"
                  onClick={press(() => open({ kind: 'token', seatId: seat.id }))}
                  title={character ? (describe(character).ability ?? character.name) : 'Choose a character'}
                >
                  <Token
                    character={character}
                    alignment={seat.alignment}
                    empty="+"
                    badge={seat.character ? order.get(seat.character) : undefined}
                  />
                </button>
              ) : (
                <button
                  className="seat-token"
                  onClick={press(() => apply((g) => cycleLife(g, seat.id)))}
                  title="Alive, dead, dead with the vote used"
                >
                  <Token character={null} empty={index + 1} />
                </button>
              )}
              {life !== 'alive' && (
                <span className="shroud" aria-label={life === 'dead' ? 'Dead' : 'Dead, vote used'}>
                  {life === 'dead' && <span className="vote" title="Has a vote left" />}
                </span>
              )}
              <button
                className="nameplate"
                onClick={press(() =>
                  shown ? open({ kind: 'seat', seatId: seat.id }) : apply((g) => cycleLife(g, seat.id)),
                )}
              >
                <span className="name">{name}</span>
                {seat.pronouns && <span className="pronouns">{seat.pronouns}</span>}
              </button>
            </div>
          </div>
        );
      })}

      {gap && <span className="gap" style={{ left: gap.x, top: gap.y }} />}

      {shown && (
        <>
          <aside className="tray bluffs">
            <h4>Demon bluffs</h4>
            <div>
              {game.bluffs.map((bluff, index) => (
                <button key={index} className="seat-token" onClick={() => open({ kind: 'bluff', index })}>
                  <Token character={lookup(bluff)} size={Math.max(48, ring.token * 0.62)} empty="+" />
                </button>
              ))}
            </div>
          </aside>
          <aside className="tray npcs">
            <h4>Fabled &amp; Loric</h4>
            <div>
              {game.npcs.map((npc) => (
                <button
                  key={npc}
                  className="seat-token"
                  onClick={() => open({ kind: 'npcs' })}
                  title={describe(lookup(npc) ?? { id: npc, name: npc, team: 'unknown' }).ability ?? npc}
                >
                  <Token
                    character={lookup(npc)}
                    size={Math.max(48, ring.token * 0.62)}
                    badge={order.get(npc)}
                    empty="?"
                  />
                </button>
              ))}
              <button className="seat-token" onClick={() => open({ kind: 'npcs' })} title="Choose Fabled and Loric">
                <Token character={null} size={Math.max(48, ring.token * 0.62)} empty="+" />
              </button>
            </div>
          </aside>
        </>
      )}
    </main>
  );
};
