import { describe, expect, it } from 'vitest';
import { bend, bendPixels } from '../src/lib/glass.ts';

describe('bend', () => {
  it('is strongest at the edge and fades to nothing where the glass turns flat', () => {
    expect(bend(0)).toBe(1);
    expect(bend(1)).toBe(0);
    const steps = Array.from({ length: 11 }, (_, i) => bend(i / 10));
    expect(steps).toEqual(steps.toSorted((a, b) => b - a));
  });
});

describe('bendPixels', () => {
  const [width, height] = [80, 60];
  const pixels = bendPixels(width, height, 20, 15);
  const at = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return { x: pixels[i] - 128, y: pixels[i + 1] - 128 };
  };

  it('leaves the middle alone', () => {
    expect(at(40, 30)).toEqual({ x: 0, y: 0 });
  });

  it('always looks inwards, so it never needs pixels from outside the glass', () => {
    expect(at(0, 30).x).toBeGreaterThan(50);
    expect(at(width - 1, 30).x).toBeLessThan(-50);
    expect(at(40, 0).y).toBeGreaterThan(50);
    expect(at(40, height - 1).y).toBeLessThan(-50);
  });

  it('bends diagonally in the corners', () => {
    const corner = at(8, 8);
    expect(corner.x).toBeGreaterThan(0);
    expect(corner.x).toBe(corner.y);
  });
});
