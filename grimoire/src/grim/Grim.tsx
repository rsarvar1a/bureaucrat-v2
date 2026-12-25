import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ReminderToken } from '../components/ReminderToken';
import { useAbilityTip } from '../components/Ability';
import { LifeIcon } from '../components/LifeIcon';
import { marks, sideStyle, teamStyle } from '../components/paint';
import { Token } from '../components/Token';
import {
  dropTarget,
  reminderDrop,
  reminderHover,
  reminderSpot,
  ringLayout,
  stackPreview,
  type Point,
} from '../game/layout';
import { hasNight, heldIds, wakeOrder } from '../game/night';
import {
  cycleLife,
  lifeOf,
  moveReminder,
  moveSeat,
  playerSeats,
  removeReminder,
  seatLabel,
  setNight,
  swapSeats,
  tally,
} from '../game/reduce';
import { flip, onTable, surfaceOf, turnUp } from '../game/reveal';
import { scriptName } from '../game/script';
import { alignmentLabel, setupCounts, typesOf } from '../pack/rules';
import { apply } from '../store/games';
import { useTable } from '../store/hooks';
import { useCompact } from '../store/screen';
import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';

const DRAG_AFTER = 6;

/** What is being dragged: a seat round the ring, or a reminder from one stack to a place in any. */
type Drag = { pointer: number; from: Point; at: Point; moving: boolean } & (
  | { kind: 'seat'; index: number }
  | { kind: 'reminder'; seat: number; index: number; id: string }
);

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
 * alive, dead, or dead with the vote spent, and nothing secret is drawn at all. In the reveal it
 * is the reveal's table, dimmed: tokens face down until pressed, no summary, nobody dead, and a
 * token still down is not drawn as what it is.
 */
export const Grim = () => {
  const { game, pack, script, lookup } = useTable();
  const open = useUi((state) => state.open);
  const pane = useUi((state) => state.pane);
  const tokenScale = useSettings((state) => state.tokenScale);
  const reminderScale = useSettings((state) => state.reminderScale);
  const tokenSpacing = useSettings((state) => state.tokenSpacing);
  const reminderGap = useSettings((state) => state.reminderGap);
  const nightBadges = useSettings((state) => state.nightBadges) && hasNight(pack, script);
  const [ref, size] = useSize();
  const compact = useCompact();
  const strips = compact && size.height > size.width;
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragged = useRef(false);

  const reveal = game.reveal?.on ? game.reveal : null;
  const table = useMemo(() => (reveal ? surfaceOf(game) : game), [reveal, game]);
  const shown = game.grimShown || reveal !== null;

  // The ring is always in the middle of the page, whatever the side panels are doing: they lie
  // over the room a circle leaves at the sides.
  // On the ring a token is passed over on the way to another, so its card waits a moment.
  const tip = useAbilityTip(450);
  const ring = useMemo(
    () =>
      ringLayout(game.seats.length, size.width, size.height, {
        scale: tokenScale,
        reminders: reminderScale,
        spacing: tokenSpacing,
        gap: reminderGap,
        // Upright on a small screen the table's summary is written above the ring and the night below it.
        ...(strips ? { top: 62, bottom: 58 } : {}),
      }),
    [game.seats.length, size.width, size.height, tokenScale, reminderScale, tokenSpacing, reminderGap, strips],
  );
  const order = useMemo(
    () =>
      shown && !reveal && nightBadges
        ? wakeOrder(pack, script, game.night, heldIds(game), lookup)
        : new Map<string, number>(),
    [shown, reveal, nightBadges, pack, script, game, lookup],
  );
  const counts = tally(game, pack, lookup);
  const setup = setupCounts(pack, playerSeats(game, pack, lookup).length);
  const dealt = typesOf(pack, 'dealt');
  const guests = typesOf(pack, 'seated')
    .map((type) => type.plural)
    .join(', ');
  const stacks = table.seats.map((seat) => seat.reminders.length);
  const reminderSize = ring.reminder;

  // What the table comes to. In the middle of the ring where there is room; on a small screen
  // above and below it, so the middle is left to the reminders.
  const tallyLine = (
    <p className="tally">
      <span title="Players">{counts.players} players</span>
      {counts.travellers > 0 && <span title={guests}>+{counts.travellers}</span>}
      <span title="Alive">{counts.alive} alive</span>
      <span title="Votes left">{counts.votes} votes</span>
      <span title="Votes needed to execute">{counts.majority} to execute</span>
    </p>
  );
  const setupLine = setup && (
    <p className="setup" title={`${dealt.map((type) => type.plural).join(', ')} for this many players`}>
      {dealt.map((type) => (
        <span key={type.id} data-team={type.id} style={teamStyle(pack, type.id)}>
          {setup[type.id] ?? 0}
        </span>
      ))}
    </p>
  );
  const nightButton = shown && !reveal && nightBadges && (
    <button
      className="ghost night"
      onClick={() => apply((g) => setNight(g, g.night === 'first' ? 'other' : 'first'), false)}
      title="Which night the numbers on the tokens are for"
    >
      {game.night === 'first' ? 'First night' : 'Other nights'}
    </button>
  );

  const seatDrop = drag?.moving && drag.kind === 'seat' ? dropTarget(ring, drag.at, drag.index) : null;
  // While a reminder is dragged the stacks are drawn as they would stand were it let go here: its
  // own closes up behind it, and the one it hangs over opens a place.
  const carried = drag?.moving && drag.kind === 'reminder' ? drag : null;
  const reminderOver = carried ? reminderHover(ring, stacks, carried.at, carried) : null;

  const local = (event: ReactPointerEvent): Point => {
    const box = ref.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const begin =
    (what: { kind: 'seat'; index: number } | { kind: 'reminder'; seat: number; index: number; id: string }) =>
    (event: ReactPointerEvent) => {
      if (event.button !== 0 || (event.target as HTMLElement).closest('[data-nodrag]')) return;
      // The seats are the game's, and the reveal moves nothing of the game.
      if (reveal && what.kind === 'seat') return;
      event.stopPropagation();
      const at = local(event);
      setDrag({ ...what, pointer: event.pointerId, from: at, at, moving: false });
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
      const at = local(event);
      if (drag.kind === 'seat') {
        const seat = game.seats[drag.index];
        const target = dropTarget(ring, at, drag.index);
        if (seat && target?.kind === 'swap') apply((g) => swapSeats(g, seat.id, g.seats[target.index]!.id));
        if (seat && target?.kind === 'move') apply((g) => moveSeat(g, seat.id, target.index));
      } else {
        const from = table.seats[drag.seat];
        const target = reminderDrop(ring, stacks, at, drag);
        const to = target && table.seats[target.seat];
        if (from && target && to) apply(onTable((g) => moveReminder(g, from.id, drag.id, to.id, target.index)));
      }
      // The click that follows a drag is the drag letting go, not a press on what was dragged.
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
    if (drag?.kind !== 'seat' || seatDrop?.kind !== 'move') return null;
    const before = seatDrop.index >= drag.index ? seatDrop.index : seatDrop.index - 1;
    // Halfway between the two, pushed back out onto the ring.
    const one = ring.seats[before]!;
    const two = ring.seats[(before + 1) % game.seats.length]!;
    const x = (one.x + two.x) / 2 - ring.cx;
    const y = (one.y + two.y) / 2 - ring.cy;
    const out = Math.hypot(x / ring.rx, y / ring.ry) || 1;
    return { x: ring.cx + x / out, y: ring.cy + y / out };
  })();
  const slot =
    carried && reminderOver
      ? reminderSpot(
          ring,
          ring.seats[reminderOver.seat]!,
          reminderOver.index,
          stackPreview(stacks[reminderOver.seat] ?? 0, reminderOver.seat, carried, reminderOver).count,
        )
      : null;

  return (
    <main
      ref={ref}
      className="grim"
      data-shown={shown}
      data-reveal={reveal ? '' : undefined}
      data-dragging={drag?.moving || undefined}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={() => setDrag(null)}
      style={{ ['--token' as string]: `${ring.token}px`, ['--rtoken' as string]: `${reminderSize}px` }}
    >
      {/* Over a picture, the middle of the ring is blurred (the stylesheet shows it only then). */}
      {!compact && !reveal && game.seats.length > 0 && (
        <div
          className="ring-blur"
          style={{
            left: ring.cx,
            top: ring.cy,
            width: Math.max(0, ring.rx - ring.token * 0.5) * 2,
            height: Math.max(0, ring.ry - ring.token * 0.5) * 2,
          }}
        >
          <i />
          <i />
          <i />
        </div>
      )}
      {reveal ? (
        reveal.result && (
          <div
            key={reveal.result}
            className="verdict"
            data-side={reveal.result}
            style={{
              ...sideStyle(pack, reveal.result),
              left: ring.cx,
              top: ring.cy,
              fontSize: Math.max(26, (Math.min(ring.rx, ring.ry) - ring.token * 0.5) * 0.46),
            }}
          >
            <strong>{alignmentLabel(pack, reveal.result)}</strong>
            <span>has won</span>
          </div>
        )
      ) : compact && game.seats.length > 0 ? (
        <>
          <div className="summary">
            <div className="summary-top">
              <h1>{scriptName(pack, game.script)}</h1>
              {setupLine}
            </div>
            {tallyLine}
          </div>
          {nightButton && <div className="summary-foot">{nightButton}</div>}
        </>
      ) : (
        <div className="centre" style={{ left: ring.cx, top: ring.cy }}>
          <h1>{scriptName(pack, game.script)}</h1>
          {script.author && <p className="byline">by {script.author}</p>}
          {game.seats.length === 0 ? (
            <button className="primary" onClick={() => open({ kind: 'seats' })}>
              Seats
            </button>
          ) : (
            <>
              {tallyLine}
              {setupLine}
              {nightButton}
            </>
          )}
        </div>
      )}

      {table.seats.map((seat, index) => {
        const home = ring.seats[index];
        if (!home) return null;
        const moving = drag?.moving && drag.kind === 'seat' && drag.index === index;
        const at = moving ? drag.at : home;
        // A token still face down in the reveal is not looked up, so what it is is nowhere on the page.
        const up = reveal?.seats[seat.id]?.shown === true;
        const character = (reveal ? up : shown) ? lookup(seat.character) : null;
        const life = lifeOf(seat);
        const known = reveal ? up : shown;
        const shroud = (
          <span className="shroud" aria-label={life === 'dead' ? 'Dead' : 'Dead, vote used'}>
            {life === 'dead' && <span className="vote" title="Has a vote left" />}
          </span>
        );
        const name = seatLabel(seat, index);
        // The next free place in this seat's stack is where the + waits. It comes in from the middle
        // of the ring, where nothing is, and stays while the menu it opened is choosing what fills it.
        const stack = seat.reminders.length;
        const next = reminderSpot(ring, home, stack, stack);
        const inwards = Math.hypot(ring.cx - next.x, ring.cy - next.y) || 1;
        const adding = pane?.kind === 'reminder' && pane.seatId === seat.id && !pane.reminderId;
        const preview = carried ? stackPreview(stack, index, carried, reminderOver) : null;
        return (
          <div key={seat.id} className="seat-layer" data-moving={moving || undefined}>
            {shown &&
              !moving &&
              seat.reminders.map((reminder, n) => {
                const lifted = carried?.id === reminder.id;
                const spot = lifted
                  ? carried.at
                  : reminderSpot(ring, home, preview?.places[n] ?? n, preview?.count ?? stack);
                const custom = reminder.character === null;
                return (
                  <div
                    key={reminder.id}
                    className="reminder"
                    style={{ left: spot.x, top: spot.y }}
                    data-lifted={lifted || undefined}
                    data-character={reminder.character ?? undefined}
                    data-custom={custom || undefined}
                    onPointerDown={begin({ kind: 'reminder', seat: index, index: n, id: reminder.id })}
                    title={reveal ? undefined : `${lookup(reminder.character)?.name ?? 'Custom'}: ${reminder.text}`}
                  >
                    <ReminderToken character={lookup(reminder.character)} text={reminder.text} />
                    <button
                      className="reminder-action trash"
                      data-nodrag
                      aria-label="Remove reminder"
                      title="Remove"
                      onClick={() => apply(onTable((g) => removeReminder(g, seat.id, reminder.id)))}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                      </svg>
                    </button>
                    {custom && (
                      <button
                        className="reminder-action edit"
                        data-nodrag
                        aria-label="Edit reminder"
                        title="Edit"
                        onClick={() => open({ kind: 'reminder', seatId: seat.id, reminderId: reminder.id })}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M4 20l1-5L16 4l4 4L9 19l-5 1zM14 6l4 4" />
                        </svg>
                      </button>
                    )}
                  </div>
                );
              })}
            {shown && !reveal && !drag?.moving && (
              <button
                className="reminder-add"
                style={{
                  left: next.x,
                  top: next.y,
                  ['--from-x' as string]: `${((ring.cx - next.x) / inwards) * reminderSize * 0.9}px`,
                  ['--from-y' as string]: `${((ring.cy - next.y) / inwards) * reminderSize * 0.9}px`,
                }}
                data-open={adding || undefined}
                aria-label={`Add a reminder to ${name}`}
                title="Add a reminder"
                onClick={() => open({ kind: 'reminder', seatId: seat.id })}
              >
                <span>+</span>
              </button>
            )}
            <div
              className="seat"
              style={{ left: at.x, top: at.y }}
              data-life={life}
              data-seat={index + 1}
              data-named={seat.name.trim() ? true : undefined}
              // What the seat holds is said only where it is shown: not in the town square, not face down.
              {...(known ? marks(pack, character, seat.alignment) : {})}
              data-vacant={(known && !character) || undefined}
              data-reminders={(known && seat.reminders.length) || undefined}
              data-moving={moving || undefined}
              data-target={(seatDrop?.kind === 'swap' && seatDrop.index === index) || undefined}
              onPointerDown={begin({ kind: 'seat', index })}
            >
              {reveal ? (
                // Face down, a press turns it over as what the seat truly holds, and a right click chooses what it is first.
                // Face up, a press changes what it is, and a right click turns it back down. Face up, a press (or a right click either way) changes what it is.
                <button
                  className="seat-token"
                  data-face={up ? 'up' : 'down'}
                  aria-label={up ? (character?.name ?? 'No character') : `Turn over ${name}`}
                  onClick={press(() =>
                    up ? open({ kind: 'token', seatId: seat.id }) : apply((g) => turnUp(g, seat.id)),
                  )}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    if (up) apply((g) => flip(g, seat.id, false));
                    else open({ kind: 'token', seatId: seat.id });
                  }}
                >
                  <Token character={character} alignment={up ? seat.alignment : null} empty="" />
                </button>
              ) : shown ? (
                <button
                  className="seat-token"
                  onClick={press(() => open({ kind: 'token', seatId: seat.id }))}
                  {...tip.over(character)}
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
                  <LifeIcon
                    life={life}
                    fallback={
                      <>
                        <Token character={null} empty={index + 1} />
                        {life !== 'alive' && shroud}
                      </>
                    }
                  />
                </button>
              )}
              {shown && life !== 'alive' && shroud}
              <button
                className="nameplate"
                // In the reveal a name is where its reminders are added: nothing else there needs a seat's pane.
                onClick={press(() =>
                  reveal
                    ? open({ kind: 'reminder', seatId: seat.id })
                    : shown
                      ? open({ kind: 'seat', seatId: seat.id })
                      : apply((g) => cycleLife(g, seat.id)),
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
      {slot && <span className="slot" style={{ left: slot.x, top: slot.y }} />}
      {!reveal && tip.card}
    </main>
  );
};
