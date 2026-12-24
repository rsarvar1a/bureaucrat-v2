import { useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Modal } from '../components/Modal';
import { finishedName, isSeveral, moved, reorderTo, splitNames, typedName } from '../game/names';
import { addSeat, addSeats, clearSeats, MAX_SEATS } from '../game/reduce';
import { apply, useGame } from '../store/games';
import { useUi } from '../store/ui';

/** A seat about to be added. An empty name is a seat left to be named later. */
type Bubble = { id: number; name: string };

const DRAG_AFTER = 5;
/** The table sizes the fill slider runs over: the game's own, five to fifteen. */
const FILL_MIN = 5;
const FILL_MAX = 15;
/** Where the evil team grows or the table changes shape: marked, not named. */
const FILL_TICKS = [5, 7, 10, 12];

/** Where a count sits along the slider, 0 to 1. */
const fraction = (count: number) => Math.min(1, Math.max(0, (count - FILL_MIN) / (FILL_MAX - FILL_MIN)));

/** A name being typed, as wide as what is in it. */
const NameInput = ({
  value,
  placeholder,
  label,
  focus,
  onChange,
  onKeyDown,
  onBlur,
  onPaste,
}: {
  value: string;
  placeholder: string;
  label: string;
  /** Whether typing starts in it at once: a bubble opened again does, the new one waits to be clicked. */
  focus?: boolean;
  onChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
  onPaste?: (text: string) => boolean;
}) => (
  <input
    autoFocus={focus}
    value={value}
    placeholder={placeholder}
    aria-label={label}
    style={{ width: `${Math.max(value.length, placeholder.length, 3) + 1.5}ch` }}
    onChange={(event) => onChange(typedName(event.target.value))}
    onKeyDown={onKeyDown}
    onBlur={onBlur}
    onPaste={(event) => {
      if (onPaste?.(event.clipboardData.getData('text'))) event.preventDefault();
    }}
  />
);

/**
 * Mode 1: seats in bulk. Naming one, moving it and taking it away are done on the grimoire itself
 * (its nameplate, a drag); here the seats to come are a row of bubbles, typed one after another,
 * put in order, and added together.
 */
export const SeatsPane = () => {
  const game = useGame();
  const close = useUi((state) => state.close);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const nextId = useRef(1);
  const list = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: number; pointer: number; x: number; y: number } | null>(null);

  const seated = game.seats.length;
  const room = MAX_SEATS - seated - bubbles.length;
  const pending = finishedName(draft);
  const adding = bubbles.length + (pending && room > 0 ? 1 : 0);

  const total = seated + adding;

  // The slider sets how many seats there will be: up adds unnamed ones, down takes back what is
  // not yet added, the unnamed first, and never a seat already at the table.
  const fillTo = (count: number) => {
    const want = Math.max(seated, count) - seated;
    const names = [...bubbles.map((bubble) => bubble.name), ...(pending && room > 0 ? [pending] : [])];
    if (want === names.length) return;
    setDraft('');
    if (want > names.length) {
      setBubbles([
        ...bubbles,
        ...bubblesOf([
          ...(pending && room > 0 ? [pending] : []),
          ...Array.from({ length: want - names.length }, () => ''),
        ]),
      ]);
      return;
    }
    let kept = pending && room > 0 ? [...bubbles, ...bubblesOf([pending])] : [...bubbles];
    for (let over = kept.length - want; over > 0; over--) {
      const blank = kept.findLastIndex((bubble) => !bubble.name);
      kept = kept.filter((_, index) => index !== (blank < 0 ? kept.length - 1 : blank));
    }
    setBubbles(kept);
  };

  const bubblesOf = (names: string[]): Bubble[] => names.map((name) => ({ id: nextId.current++, name }));
  const push = (names: string[]) => setBubbles((now) => [...now, ...bubblesOf(names)].slice(0, MAX_SEATS - seated));

  const finishDraft = () => {
    if (pending) push([pending]);
    setDraft('');
  };

  const finishEdit = () => {
    if (!editing) return;
    const name = finishedName(editing.name);
    setBubbles((now) => now.map((bubble) => (bubble.id === editing.id ? { ...bubble, name } : bubble)));
    setEditing(null);
  };

  const add = () => {
    const names = [...bubbles.map((bubble) => bubble.name), ...(pending ? [pending] : [])];
    if (names.length === 0) return;
    apply((g) => addSeats(g, names));
    close();
  };

  // A bubble is dragged among the others, which make way as it passes over them.
  const begin = (id: number) => (event: ReactPointerEvent) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button, input')) return;
    press.current = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const move = (event: ReactPointerEvent) => {
    const held = press.current;
    if (!held || event.pointerId !== held.pointer) return;
    if (dragging === null) {
      if (Math.hypot(event.clientX - held.x, event.clientY - held.y) < DRAG_AFTER) return;
      list.current?.setPointerCapture(event.pointerId);
      setDragging(held.id);
    }
    const boxes = [...(list.current?.querySelectorAll('[data-bubble]') ?? [])].map((el) => el.getBoundingClientRect());
    const from = bubbles.findIndex((bubble) => bubble.id === held.id);
    const to = reorderTo(boxes, from, { x: event.clientX, y: event.clientY });
    if (to !== null) setBubbles(moved(bubbles, from, to));
  };
  const drop = () => {
    press.current = null;
    setDragging(null);
  };

  return (
    <Modal
      title="Seats"
      footer={
        <>
          <label className="fills">
            <span className="muted">Fill to</span>
            <span className="fill-slider">
              <input
                type="range"
                className="fill-range"
                aria-label="Fill to"
                min={FILL_MIN}
                max={FILL_MAX}
                step={1}
                value={Math.min(FILL_MAX, Math.max(FILL_MIN, total))}
                disabled={seated >= FILL_MAX}
                style={{
                  ['--have' as string]: fraction(seated),
                  ['--to' as string]: fraction(Math.max(seated, total)),
                }}
                onChange={(event) => fillTo(Number(event.target.value))}
              />
              {FILL_TICKS.map((count) => (
                <i key={count} style={{ ['--at' as string]: fraction(count) }} />
              ))}
            </span>
            <output className="fill-count" data-new={total > seated || undefined}>
              {total}
            </output>
          </label>
          <span className="spacer" />
          <button
            className={confirming ? 'danger' : 'ghost'}
            disabled={seated === 0}
            onClick={() => {
              if (confirming) apply(clearSeats);
              setConfirming(!confirming);
            }}
            onBlur={() => setConfirming(false)}
          >
            {confirming
              ? `Remove ${seated === 1 ? 'the seat' : `all ${seated} seats`} and everything on them?`
              : 'Clear'}
          </button>
          <button className="primary" disabled={adding === 0} onClick={add}>
            Add{adding > 1 ? ` ${adding} seats` : ''}
          </button>
        </>
      }
    >
      <div
        ref={list}
        className="bubbles"
        data-dragging={dragging !== null || undefined}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        {bubbles.map((bubble, index) => {
          const fallback = `Seat ${seated + index + 1}`;
          if (editing?.id === bubble.id)
            return (
              <span key={bubble.id} className="bubble" data-bubble data-open>
                <NameInput
                  focus
                  value={editing.name}
                  placeholder={fallback}
                  label={`Name of ${fallback}`}
                  onChange={(name) => setEditing({ id: bubble.id, name })}
                  onBlur={finishEdit}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') finishEdit();
                    if (event.key === 'Escape') setEditing(null);
                    if (event.key === 'Enter' || event.key === 'Escape') event.stopPropagation();
                  }}
                />
              </span>
            );
          return (
            <span
              key={bubble.id}
              className="bubble"
              data-bubble
              data-unnamed={!bubble.name || undefined}
              data-held={dragging === bubble.id || undefined}
              onPointerDown={begin(bubble.id)}
              onDoubleClick={() => setEditing(bubble)}
            >
              <span className="bubble-name">{bubble.name || fallback}</span>
              <button
                aria-label={`Rename ${bubble.name || fallback}`}
                title="Rename"
                onClick={() => setEditing(bubble)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 20l1-5L16 4l4 4L9 19l-5 1zM14 6l4 4" />
                </svg>
              </button>
              <button
                aria-label={`Remove ${bubble.name || fallback}`}
                title="Remove"
                onClick={() => setBubbles((now) => now.filter((other) => other.id !== bubble.id))}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </span>
          );
        })}
        {room > 0 && !editing && (
          <span className="bubble" data-open data-draft>
            <NameInput
              value={draft}
              placeholder="Name"
              label="Name of a new seat"
              onChange={setDraft}
              onPaste={(text) => {
                if (!isSeveral(text)) return false;
                const names = splitNames(draft + text);
                push(names);
                setDraft('');
                return true;
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  if (event.ctrlKey || event.metaKey) add();
                  else finishDraft();
                }
                // Backspace in an empty bubble opens the one before it again.
                if (event.key === 'Backspace' && draft === '' && bubbles.length > 0) {
                  event.preventDefault();
                  const last = bubbles[bubbles.length - 1]!;
                  setBubbles(bubbles.slice(0, -1));
                  setDraft(last.name);
                }
                if (event.key === 'Escape') close();
              }}
            />
          </span>
        )}
      </div>
    </Modal>
  );
};

/** One new seat: its name, and Enter. Nothing else. */
export const AddSeatPane = () => {
  const close = useUi((state) => state.close);
  const [name, setName] = useState('');
  return (
    <Modal>
      <form
        className="one-line"
        onSubmit={(event) => {
          event.preventDefault();
          apply((g) => addSeat(g, name.trim()));
          close();
        }}
      >
        <input
          autoFocus
          value={name}
          placeholder="Name"
          aria-label="Name of the new seat"
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && close()}
        />
      </form>
    </Modal>
  );
};
