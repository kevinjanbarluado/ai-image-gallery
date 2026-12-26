import { describe, expect, it } from 'vitest';
import { extractPalette, leadColor } from '../src/lib/palette.ts';

const pixels = (...runs: [count: number, r: number, g: number, b: number, a?: number][]) =>
  runs.flatMap(([n, r, g, b, a = 255]) => Array.from({ length: n }, () => [r, g, b, a]).flat());

describe('extractPalette', () => {
  it('returns colours by share', () => {
    expect(extractPalette(pixels([25, 20, 60, 200], [75, 200, 30, 30]))).toEqual([
      { hex: '#c81e1e', share: 0.75 },
      { hex: '#143cc8', share: 0.25 },
    ]);
  });

  it('merges shades that look the same', () => {
    expect(extractPalette(pixels([50, 200, 30, 30], [50, 206, 34, 32]))).toHaveLength(1);
  });

  it('ignores transparent pixels', () => {
    expect(extractPalette(pixels([90, 0, 255, 0, 0], [10, 200, 30, 30]))).toEqual([{ hex: '#c81e1e', share: 1 }]);
  });

  it('keeps a small vivid area but drops specks', () => {
    const hexes = extractPalette(pixels([970, 40, 40, 40], [27, 220, 30, 30], [3, 30, 200, 30])).map((s) => s.hex);
    expect(hexes).toEqual(['#282828', '#dc1e1e']);
  });

  it('returns nothing for an empty picture', () => {
    expect(extractPalette([])).toEqual([]);
  });
});

describe('leadColor', () => {
  it('prefers a vivid colour over a slightly larger dull one', () => {
    expect(leadColor([{ hex: '#4a4a48', share: 0.6 }, { hex: '#d14535', share: 0.4 }])).toBe('#d14535');
  });

  it('falls back to grey without colours', () => {
    expect(leadColor([])).toBe('#808080');
  });
});
