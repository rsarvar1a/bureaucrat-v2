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
  /** Room kept clear above and below the ring, for what is written there on a small screen. */
  top?: number;
  bottom?: number;
  /** How far the middle of the ring is moved to one side, as a share of the width: below nought is left. */
  shift?: number;
};

const MIN_TOKEN = 44;
const MAX_TOKEN = 150;
/** A nameplate hangs under each token, so a seat is taller than it is wide. */
const PLATE = 0.42;

/** How finely an ellipse is walked to space seats evenly along it. */
const STEPS = 720;

/**
 * `count` points round an ellipse, the first at the top and the rest clockwise, each as far along
 * it from the last as every other. On a circle that is equal angles; on an ellipse equal angles
 * would crowd the seats at the ends of the short axis, which is where there is least room.
 */
const around = (count: number, cx: number, cy: number, rx: number, ry: number): Point[] => {
  const at = (angle: number): Point => ({ x: cx + rx * Math.sin(angle), y: cy - ry * Math.cos(angle) });
  if (Math.abs(rx - ry) < 0.5)
    return Array.from({ length: count }, (_, index) => at((index / Math.max(count, 1)) * 2 * Math.PI));

  const along = [0];
  let last = at(0);
  for (let step = 1; step <= STEPS; step++) {
    const next = at((step / STEPS) * 2 * Math.PI);
    along.push(along[step - 1]! + Math.hypot(next.x - last.x, next.y - last.y));
    last = next;
  }
  const whole = along[STEPS]!;
  let step = 0;
  return Array.from({ length: count }, (_, index) => {
    const want = (index / count) * whole;
    while (step < STEPS && along[step + 1]! < want) step++;
    const span = along[step + 1]! - along[step]! || 1;
    return at(((step + (want - along[step]!) / span) / STEPS) * 2 * Math.PI);
  });
};

/** The nearest two neighbours come, middle to middle. */
const tightestOf = (seats: Point[]): number => {
  let tightest = Infinity;
  for (let i = 0; i < seats.length; i++) {
    const next = seats[(i + 1) % seats.length]!;
    tightest = Math.min(tightest, Math.hypot(seats[i]!.x - next.x, seats[i]!.y - next.y));
  }
  return tightest;
};

/**
 * Whether every seat is clear of its neighbours, nameplate and all: two side by side need a
 * token's width and a little, two one above the other need the plate's height as well.
 */
const comfortable = (seats: Point[], token: number): boolean =>
  seats.every((seat, index) => {
    const next = seats[(index + 1) % seats.length]!;
    const apart = Math.hypot(seat.x - next.x, seat.y - next.y) || 1;
    return apart >= token * (1.08 + PLATE * 0.8 * (Math.abs(seat.y - next.y) / apart));
  });

/**
 * Seats round a ring, the first at the top and the rest clockwise, with tokens as large as fit:
 * bounded by the box, and by the gap between neighbours once the ring is drawn. The ring is a
 * circle wherever a circle seats everyone comfortably. Where it does not and the box is taller
 * than it is wide (a full table on a phone), it is drawn out into an ellipse, only as far as
 * it takes: a wide box keeps its circle, and so does a small table anywhere.
 */
/** How far to either side the middle of the ring may be moved, as a share of the page's width. */
export const MAX_SHIFT = 0.3;

export const ringLayout = (count: number, width: number, height: number, look: RingLook = {}): Ring => {
  const { scale = 1, reminders = 1, spacing = 1, gap = REMINDER_GAP, top = 0, bottom = 0, shift = 0 } = look;
  const tall = Math.max(0, height - top - bottom);
  // Moved to one side, the ring has only the room between its middle and the nearer edge, twice over.
  const aside = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, shift)) * width;
  const full = width;
  width = full - 2 * Math.abs(aside);
  const cx = full / 2 + aside;
  const cy = top + tall / 2;
  const base = Math.min(MAX_TOKEN, Math.max(MIN_TOKEN, Math.min(width, tall) * 0.17)) * scale;

  /** The ring with its long axis `stretch` of the way from a circle to all the height there is. */
  const fit = (stretch: number) => {
    let token = base;
    let rx = 0;
    let ry = 0;
    let seats: Point[] = [];
    // A smaller token leaves a wider ring, so shrinking to fit the tightest pair settles quickly.
    for (let pass = 0; pass < 6; pass++) {
      const across = width / 2 - token * 0.75;
      const down = tall / 2 - token * (0.6 + PLATE);
      // Whichever of the box's two dimensions is the tighter decides the radius.
      rx = Math.max(token, Math.min(across, down) * spacing);
      ry = down > across ? rx + (Math.max(rx, down * spacing) - rx) * stretch : rx;
      seats = around(count, cx, cy, rx, ry);
      if (count < 2) break;
      const tightest = tightestOf(seats);
      if (token <= tightest * 0.9) break;
      token = tightest * 0.9;
    }
    return { token, rx, ry, seats };
  };
  const settled = (ring: { token: number; seats: Point[] }, most: number) =>
    ring.token >= most * 0.995 && comfortable(ring.seats, ring.token);

  let ring = fit(0);
  if (count >= 2 && tall > width && !settled(ring, base)) {
    const full = fit(1);
    if (!settled(full, full.token)) ring = full;
    else {
      // The least stretch that seats everyone as well as the whole height would.
      let low = 0;
      let high = 1;
      for (let pass = 0; pass < 10; pass++) {
        const mid = (low + high) / 2;
        if (settled(fit(mid), full.token)) high = mid;
        else low = mid;
      }
      ring = fit(high);
    }
  }
  const { token, rx, ry, seats } = ring;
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

  // How far round each seat is, read off where it stands: on an ellipse they are not equal angles apart.
  const turnOf = (x: number, y: number) => (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;
  const turn = turnOf(nx, ny);
  let gap = count - 1; // between seat `gap` and the next one round
  for (let index = 1; index < count; index++) {
    const seat = ring.seats[index]!;
    if (turnOf((seat.x - ring.cx) / ring.rx, (seat.y - ring.cy) / ring.ry) > turn) {
      gap = index - 1;
      break;
    }
  }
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
