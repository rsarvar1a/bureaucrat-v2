export type Point = { x: number; y: number };

/** Where the ring sits in a box of `width` by `height`: a centre, two radii and the size of a token. */
export type Ring = { cx: number; cy: number; rx: number; ry: number; token: number; seats: Point[] };

const MIN_TOKEN = 44;
const MAX_TOKEN = 150;
/** A nameplate hangs under each token, so a seat is taller than it is wide. */
const PLATE = 0.42;

/**
 * Seats round an ellipse, the first at the top and the rest clockwise, with tokens as large as
 * fit: bounded by the box, and by the gap between neighbours once the ring is drawn.
 */
export const ringLayout = (count: number, width: number, height: number, scale = 1): Ring => {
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
    rx = Math.max(token, width / 2 - token * 0.75);
    ry = Math.max(token, height / 2 - token * (0.6 + PLATE));
    // A very wide box would spread the seats along a flat line; keep the ring recognisably round.
    rx = Math.min(rx, ry * 1.7);
    ry = Math.min(ry, rx * 1.2);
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
  return { cx, cy, rx, ry, token, seats };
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
