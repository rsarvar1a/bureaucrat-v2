import { describe, expect, test } from 'bun:test';
import {
  dropTarget,
  inward,
  reminderDrop,
  reminderHover,
  reminderSpot,
  ringLayout,
  stackPitch,
  stackPreview,
} from '../src/game/layout';

const between = (ring: ReturnType<typeof ringLayout>, a: number, b: number) => ({
  x: (ring.seats[a]!.x + ring.seats[b]!.x) / 2,
  y: (ring.seats[a]!.y + ring.seats[b]!.y) / 2,
});

describe('the ring', () => {
  test('the first seat is at the top and the rest go clockwise', () => {
    const ring = ringLayout(4, 800, 800);
    const [top, right, bottom, left] = ring.seats;
    expect(top!.x).toBeCloseTo(ring.cx);
    expect(top!.y).toBeLessThan(ring.cy);
    expect(right!.x).toBeGreaterThan(ring.cx);
    expect(bottom!.y).toBeGreaterThan(ring.cy);
    expect(left!.x).toBeLessThan(ring.cx);
  });

  test('tokens never overlap their neighbours, whatever the table', () => {
    for (const [width, height] of [
      [1600, 900],
      [800, 1200],
      [390, 700],
    ] as const) {
      for (let count = 2; count <= 30; count++) {
        const ring = ringLayout(count, width, height);
        for (let i = 0; i < count; i++) {
          const a = ring.seats[i]!;
          const b = ring.seats[(i + 1) % count]!;
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(ring.token * 0.99);
        }
      }
    }
  });

  test('the ring is a circle however wide the box, and in a tall one while everyone sits comfortably', () => {
    for (const [width, height] of [
      [1920, 900],
      [1280, 720],
      [1000, 1000],
    ] as const) {
      const ring = ringLayout(15, width, height);
      expect(ring.rx).toBe(ring.ry);
    }
    const few = ringLayout(6, 390, 750);
    expect(few.rx).toBe(few.ry);
  });

  test('a full table in a tall box is drawn out into an ellipse, as far as it takes and no further', () => {
    const apart = (ring: ReturnType<typeof ringLayout>) =>
      ring.seats.map((seat, index) => {
        const next = ring.seats[(index + 1) % ring.seats.length]!;
        return Math.hypot(seat.x - next.x, seat.y - next.y);
      });
    const round = ringLayout(15, 390, 390);
    const drawn = ringLayout(15, 390, 750);
    expect(drawn.ry).toBeGreaterThan(drawn.rx);
    expect(drawn.token).toBeGreaterThan(round.token);
    // Inside the box, the first seat still at the top, and nobody nearer a neighbour than the rest.
    expect(drawn.seats[0]!.x).toBeCloseTo(195);
    for (const seat of drawn.seats) {
      expect(seat.y - drawn.token / 2).toBeGreaterThanOrEqual(0);
      expect(seat.y + drawn.token / 2).toBeLessThanOrEqual(750);
    }
    expect(Math.max(...apart(drawn)) / Math.min(...apart(drawn))).toBeLessThan(1.25);
    // Twelve need less of the height than fifteen do.
    expect(ringLayout(12, 390, 750).ry).toBeLessThan(drawn.ry);
    // Room kept above and below moves the middle and is not drawn into.
    const kept = ringLayout(15, 390, 750, { top: 60, bottom: 60 });
    expect(kept.cy).toBe(375);
    expect(kept.ry).toBeLessThan(drawn.ry + 1);
    expect(kept.seats[0]!.y - kept.token / 2).toBeGreaterThanOrEqual(60);
  });

  test('a seat dragged round an ellipse lands in the gap it is over', () => {
    const ring = ringLayout(15, 390, 750);
    for (const before of [2, 7, 11]) {
      const one = ring.seats[before]!;
      const two = ring.seats[before + 1]!;
      const drop = dropTarget(ring, { x: (one.x + two.x) / 2, y: (one.y + two.y) / 2 }, 0);
      expect(drop).toEqual({ kind: 'move', index: before });
    }
  });

  test('a stack draws together as it grows, and never reaches the middle', () => {
    const ring = ringLayout(8, 1000, 1000);
    expect(stackPitch(ring, 0)).toBeCloseTo(ring.pitch);
    expect(stackPitch(ring, 2)).toBeCloseTo(ring.pitch);
    expect(stackPitch(ring, 4)).toBeLessThan(stackPitch(ring, 3));
    expect(stackPitch(ring, 3)).toBeLessThan(ring.pitch);
    for (const count of [1, 3, 6, 9]) {
      const last = reminderSpot(ring, ring.seats[0]!, count, count);
      const fromMiddle = Math.hypot(last.x - ring.cx, last.y - ring.cy);
      const first = reminderSpot(ring, ring.seats[0]!, 0, count);
      expect(Math.hypot(last.x - ring.seats[0]!.x, last.y - ring.seats[0]!.y)).toBeLessThanOrEqual(ring.rx + 1e-6);
      expect(fromMiddle).toBeGreaterThanOrEqual(0);
      expect(first).toEqual(reminderSpot(ring, ring.seats[0]!, 0, 0));
    }
  });

  test('the look scales reminders and draws the ring in', () => {
    const plain = ringLayout(8, 1000, 1000);
    expect(plain.reminder).toBeCloseTo(plain.token * 0.5);
    expect(ringLayout(8, 1000, 1000, { reminders: 1.4 }).reminder).toBeCloseTo(plain.reminder * 1.4);
    expect(plain.pitch).toBeCloseTo(plain.reminder * 1.1);
    const touching = ringLayout(8, 1000, 1000, { gap: 0 });
    const lapped = ringLayout(8, 1000, 1000, { gap: -0.3 });
    const apart = (ring: typeof plain) => {
      const [first, second] = [reminderSpot(ring, ring.seats[0]!, 0), reminderSpot(ring, ring.seats[0]!, 1)];
      return Math.hypot(first.x - second.x, first.y - second.y);
    };
    expect(apart(touching)).toBeCloseTo(touching.reminder);
    expect(apart(lapped)).toBeCloseTo(lapped.reminder * 0.7);
    // However they overlap each other, the first never lies over its token.
    const head = reminderSpot(lapped, lapped.seats[0]!, 0);
    expect(Math.hypot(head.x - lapped.seats[0]!.x, head.y - lapped.seats[0]!.y)).toBeGreaterThanOrEqual(
      lapped.token / 2 + lapped.reminder / 2,
    );
    const close = ringLayout(8, 1000, 1000, { spacing: 0.7 });
    expect(close.rx).toBeCloseTo(plain.rx * 0.7);
    expect(close.cx).toBe(plain.cx);
    // Drawn in far enough, tokens shrink rather than overlap.
    const tight = ringLayout(12, 1000, 1000, { spacing: 0.5 });
    const [a, b] = tight.seats;
    expect(Math.hypot(a!.x - b!.x, a!.y - b!.y)).toBeGreaterThanOrEqual(tight.token);
  });

  test('every token stays inside the box', () => {
    const ring = ringLayout(12, 1280, 720);
    for (const seat of ring.seats) {
      expect(seat.x - ring.token / 2).toBeGreaterThanOrEqual(0);
      expect(seat.x + ring.token / 2).toBeLessThanOrEqual(1280);
      expect(seat.y - ring.token / 2).toBeGreaterThanOrEqual(0);
      expect(seat.y + ring.token / 2).toBeLessThanOrEqual(720);
    }
  });

  test('inward heads for the middle', () => {
    const ring = ringLayout(4, 800, 800);
    const point = inward(ring, ring.seats[0]!, 50);
    expect(point.x).toBeCloseTo(ring.cx);
    expect(point.y).toBeCloseTo(ring.seats[0]!.y + 50);
  });
});

describe('dropping a dragged seat', () => {
  const ring = ringLayout(6, 1000, 1000);

  test('on another token: swap', () => {
    expect(dropTarget(ring, ring.seats[4]!, 1)).toEqual({ kind: 'swap', index: 4 });
  });

  test('on its own place, or in the gap either side of it: nothing', () => {
    expect(dropTarget(ring, ring.seats[2]!, 2)).toBeNull();
    expect(dropTarget(ring, between(ring, 1, 2), 2)).toBeNull();
    expect(dropTarget(ring, between(ring, 2, 3), 2)).toBeNull();
    expect(dropTarget(ring, between(ring, 5, 0), 0)).toBeNull();
    expect(dropTarget(ring, between(ring, 5, 0), 5)).toBeNull();
  });

  test('in a gap further round: it moves to the index it will have once taken out', () => {
    expect(dropTarget(ring, between(ring, 3, 4), 1)).toEqual({ kind: 'move', index: 3 });
    expect(dropTarget(ring, between(ring, 0, 1), 4)).toEqual({ kind: 'move', index: 1 });
    expect(dropTarget(ring, between(ring, 5, 0), 2)).toEqual({ kind: 'move', index: 5 });
  });

  test('in the middle of the ring: nothing', () => {
    expect(dropTarget(ring, { x: ring.cx + 5, y: ring.cy - 5 }, 1)).toBeNull();
  });

  test('a ring of one has nowhere to go', () => {
    expect(dropTarget(ringLayout(1, 500, 500), { x: 10, y: 10 }, 0)).toBeNull();
  });
});

describe('dropping a dragged reminder', () => {
  const ring = ringLayout(6, 1000, 1000);
  const stacks = [3, 1, 0, 0, 0, 0];
  const spot = (seat: number, index: number) => reminderSpot(ring, ring.seats[seat]!, index);

  test('reminders stack from the token towards the middle', () => {
    const d = (n: number) => Math.hypot(spot(0, n).x - ring.cx, spot(0, n).y - ring.cy);
    expect(d(0)).toBeGreaterThan(d(1));
    expect(d(1)).toBeGreaterThan(d(2));
  });

  test('on another place in its own stack: it goes there', () => {
    expect(reminderDrop(ring, stacks, spot(0, 2), { seat: 0, index: 0 })).toEqual({ seat: 0, index: 2 });
  });

  test('on the place it came from: nothing', () => {
    expect(reminderDrop(ring, stacks, spot(0, 1), { seat: 0, index: 1 })).toBeNull();
  });

  test("its own stack has no place past the end, another seat's does", () => {
    expect(reminderDrop(ring, stacks, spot(0, 3), { seat: 0, index: 0 })).toEqual({ seat: 0, index: 2 });
    expect(reminderDrop(ring, stacks, spot(1, 1), { seat: 0, index: 0 })).toEqual({ seat: 1, index: 1 });
    expect(reminderDrop(ring, stacks, spot(1, 0), { seat: 0, index: 0 })).toEqual({ seat: 1, index: 0 });
  });

  test('an empty stack takes it at its first place', () => {
    expect(reminderDrop(ring, stacks, spot(3, 0), { seat: 0, index: 0 })).toEqual({ seat: 3, index: 0 });
  });

  test('far from every stack: nothing', () => {
    expect(reminderDrop(ring, stacks, { x: 5, y: 5 }, { seat: 0, index: 0 })).toBeNull();
  });
});

describe('a stack while a reminder is dragged', () => {
  const from = { seat: 0, index: 1 };

  test('its own stack closes up behind it', () => {
    expect(stackPreview(4, 0, from, null)).toEqual({ places: [0, null, 1, 2], open: null, count: 3 });
  });

  test('over its own stack, a place opens where it would land', () => {
    expect(stackPreview(4, 0, from, { seat: 0, index: 3 })).toEqual({ places: [0, null, 1, 2], open: 3, count: 4 });
    expect(stackPreview(4, 0, from, { seat: 0, index: 0 })).toEqual({ places: [1, null, 2, 3], open: 0, count: 4 });
    expect(stackPreview(4, 0, from, from)).toEqual({ places: [0, null, 2, 3], open: 1, count: 4 });
  });

  test('another stack opens a place only while it is hung over', () => {
    expect(stackPreview(2, 3, from, null)).toEqual({ places: [0, 1], open: null, count: 2 });
    expect(stackPreview(2, 3, from, { seat: 3, index: 1 })).toEqual({ places: [0, 2], open: 1, count: 3 });
    expect(stackPreview(2, 3, from, { seat: 5, index: 0 })).toEqual({ places: [0, 1], open: null, count: 2 });
  });

  test('the place it came from is somewhere to hang, but not somewhere to land', () => {
    const ring = ringLayout(6, 1000, 1000);
    const stacks = [3, 0, 0, 0, 0, 0];
    const home = reminderSpot(ring, ring.seats[0]!, 1, 3);
    expect(reminderHover(ring, stacks, home, from)).toEqual(from);
    expect(reminderDrop(ring, stacks, home, from)).toBeNull();
    expect(reminderHover(ring, stacks, { x: 5, y: 5 }, from)).toBeNull();
  });
});

describe('the ring moved to one side', () => {
  test('its middle goes that way and every token stays on the page', () => {
    const middle = ringLayout(9, 1400, 800);
    for (const shift of [-0.3, -0.12, 0.2, 0.3, 0.9]) {
      const ring = ringLayout(9, 1400, 800, { shift });
      expect(ring.cx).toBeCloseTo(700 + Math.max(-0.3, Math.min(0.3, shift)) * 1400);
      expect(ring.cy).toBe(middle.cy);
      for (const seat of ring.seats) {
        expect(seat.x - ring.token / 2).toBeGreaterThanOrEqual(0);
        expect(seat.x + ring.token / 2).toBeLessThanOrEqual(1400);
      }
    }
    // Where the height is what bounds the ring, a little to one side costs it nothing.
    expect(ringLayout(9, 1400, 800, { shift: 0.1 }).token).toBeCloseTo(middle.token);
    expect(ringLayout(9, 1400, 800, { shift: 0 })).toEqual(middle);
  });
});
