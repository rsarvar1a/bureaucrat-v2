import { describe, expect, test } from 'bun:test';
import { dropTarget, inward, ringLayout } from '../src/game/layout';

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
