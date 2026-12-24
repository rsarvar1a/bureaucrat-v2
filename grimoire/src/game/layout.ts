export type Point = { x: number; y: number };

/**
 * Where the ring sits in a box of `width` by `height`: a centre, a radius and the size of a token.
 * The ring is a circle, so `rx` and `ry` are the same; a wide box is left with room at its sides.
 * `reminder` is how big a reminder is drawn beside those tokens.
 */
export type Ring = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  token: number;
  reminder: number;
  /** From the middle of one reminder of a stack to the middle of the next. */
  pitch: number;
  seats: Point[];
};

/** What the Storyteller may set about the ring, each a multiple of what it would otherwise be. */
export type RingLook = {
  /** The size of a token. */
  scale?: number;
  /** The size of a reminder, beside its token. */
  reminders?: number;
  /** How far apart the tokens stand: the radius of the ring, of the most the box allows. */
  spacing?: number;
  /**
   * The gap between two reminders of a stack, in reminders: nought has them touch, less than
   * nought has each lie over the one before, as a stack of real ones does.
   */
  gap?: number;
};

const MIN_TOKEN = 44;
const MAX_TOKEN = 150;
/** A nameplate hangs under each token, so a seat is taller than it is wide. */
const PLATE = 0.42;

/**
 * Seats round a circle, the first at the top and the rest clockwise, with tokens as large as
 * fit: bounded by the box, and by the gap between neighbours once the ring is drawn.
 */
export const ringLayout = (count: number, width: number, height: number, look: RingLook = {}): Ring => {
  const { scale = 1, reminders = 1, spacing = 1, gap = REMINDER_GAP } = look;
  const cx = width / 2;
  const cy = height / 2;
  const place = (rx: number, ry: number): Point[] =>
    Array.from({ length: count }, (_, index) => {
      const angle = (index / Math.max(count, 1)) * 2 * Math.PI;
      return { x: cx + rx * Math.sin(angle), y: cy - ry * Math.cos(angle) };
    });

  let token = Math.min(MAX_TOKEN, Math.max(MIN_TOKEN, Math.min(width, height) * 0.17)) * scale;
  let rx = 0;
  let ry = 0;
  let seats: Point[] = [];
  // A smaller token leaves a wider ring, so shrinking to fit the tightest pair settles quickly.
  for (let pass = 0; pass < 6; pass++) {
    // Whichever of the box's two dimensions is the tighter decides the radius.
    rx = ry = Math.max(token, Math.min(width / 2 - token * 0.75, height / 2 - token * (0.6 + PLATE)) * spacing);
    seats = place(rx, ry);
    if (count < 2) break;
    let tightest = Infinity;
    for (let i = 0; i < count; i++) {
      const next = seats[(i + 1) % count]!;
      tightest = Math.min(tightest, Math.hypot(seats[i]!.x - next.x, seats[i]!.y - next.y));
    }
    if (token <= tightest * 0.9) break;
    token = tightest * 0.9;
  }
  const reminder = token * REMINDER_SCALE * reminders;
  return { cx, cy, rx, ry, token, reminder, pitch: reminder * (1 + gap), seats };
};

/** A point on the way from a seat to the middle of the ring, `distance` pixels in. */
export const inward = (ring: Ring, seat: Point, distance: number): Point => {
  const dx = ring.cx - seat.x;
  const dy = ring.cy - seat.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: seat.x + (dx / length) * distance, y: seat.y + (dy / length) * distance };
};

export type Drop = { kind: 'swap'; index: number } | { kind: 'move'; index: number };

/**
 * What letting go of seat `dragged` at `point` does. On another seat's token: the two swap. In a
 * gap between two seats: it moves there (`index` is where it ends up once it has been taken out).
 * Anywhere that would leave the ring as it is: nothing.
 */
export const dropTarget = (ring: Ring, point: Point, dragged: number): Drop | null => {
  const count = ring.seats.length;
  if (count < 2) return null;

  for (const [index, seat] of ring.seats.entries()) {
    if (index !== dragged && Math.hypot(point.x - seat.x, point.y - seat.y) <= ring.token * 0.5) {
      return { kind: 'swap', index };
    }
  }

  // Too near the middle, every gap is as close as every other: no answer there.
  const nx = (point.x - ring.cx) / ring.rx;
  const ny = (point.y - ring.cy) / ring.ry;
  if (Math.hypot(nx, ny) < 0.35) return null;

  const turn = (Math.atan2(nx, -ny) / (2 * Math.PI) + 1) % 1;
  const gap = Math.floor(turn * count); // between seat `gap` and the next one round
  // Either side of the dragged seat is where it already is (the last gap is beside the first seat).
  if (gap === dragged || (gap + 1) % count === dragged) return null;
  return { kind: 'move', index: gap >= dragged ? gap : gap + 1 };
};

/** A reminder is this much of a token across, before the Storyteller's own setting. */
const REMINDER_SCALE = 0.5;
/** The gap between the reminders of a stack until the Storyteller sets one: a sliver of air. */
export const REMINDER_GAP = 0.1;

/** How far from a token's middle its first reminder's is: off it by the gap, but never lying over it. */
const firstReminder = (ring: Ring): number =>
  ring.token * 0.5 + ring.reminder * 0.52 + Math.max(0, ring.pitch - ring.reminder);

/**
 * From one reminder to the next in a stack of `count`. Past two, each one more draws the rest a
 * little closer; and the place for one more never lies past the middle of the ring, so a long
 * stack closes up further rather than run into the one across the table.
 */
export const stackPitch = (ring: Ring, count: number): number => {
  const eased = ring.pitch * Math.max(0.7, 1 - 0.06 * Math.max(0, count - 2));
  const room = (ring.rx - firstReminder(ring)) / Math.max(count, 1);
  return Math.max(ring.reminder * 0.3, Math.min(eased, room));
};

/**
 * Where the `n`th reminder of a seat sits, in a stack of `count`: in a line from the token towards
 * the middle of the ring.
 */
export const reminderSpot = (ring: Ring, seat: Point, n: number, count = 0): Point =>
  inward(ring, seat, firstReminder(ring) + n * stackPitch(ring, count));

export type ReminderDrop = { seat: number; index: number };

/**
 * The place in a stack a dragged reminder is over: the nearest in any seat's, its own included, or
 * nowhere if the pointer is far from all of them. `stacks` is how many reminders each seat holds;
 * `index` is the place once the reminder has been taken out. Places are measured as the stack
 * will stand with the reminder in it, which is how it is drawn while the reminder hangs over it.
 */
export const reminderHover = (ring: Ring, stacks: number[], point: Point, from: ReminderDrop): ReminderDrop | null => {
  let best: ReminderDrop | null = null;
  let nearest = ring.token * 0.9;
  for (const [seat, home] of ring.seats.entries()) {
    const places = (stacks[seat] ?? 0) + (seat === from.seat ? 0 : 1);
    for (let index = 0; index < places; index++) {
      const spot = reminderSpot(ring, home, index, places);
      const distance = Math.hypot(point.x - spot.x, point.y - spot.y);
      if (distance < nearest) {
        nearest = distance;
        best = { seat, index };
      }
    }
  }
  return best;
};

/** Where a dragged reminder lands: the place it is over, unless that is the place it came from. */
export const reminderDrop = (ring: Ring, stacks: number[], point: Point, from: ReminderDrop): ReminderDrop | null => {
  const over = reminderHover(ring, stacks, point, from);
  return over && over.seat === from.seat && over.index === from.index ? null : over;
};

/**
 * Where the reminders of one seat are drawn while one is being dragged: the dragged one is out of
 * its stack, which closes up behind it, and the stack it hangs over opens a place for it. Gives
 * each remaining reminder's place, the place left open (if it is this seat's), and the stack's size.
 */
export const stackPreview = (
  held: number,
  seat: number,
  from: ReminderDrop,
  over: ReminderDrop | null,
): { places: (number | null)[]; open: number | null; count: number } => {
  const open = over?.seat === seat ? over.index : null;
  let n = 0;
  const places = Array.from({ length: held }, (_, index) => {
    if (seat === from.seat && index === from.index) return null;
    const place = open !== null && n >= open ? n + 1 : n;
    n++;
    return place;
  });
  return { places, open, count: n + (open === null ? 0 : 1) };
};
