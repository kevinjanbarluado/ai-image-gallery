import { describe, expect, it } from 'vitest';
import { toneFor } from '../src/lib/tone.ts';

/** Contrast of black or white text on a grey, using the WCAG formula. */
const contrast = (grey: number, ink: 'light' | 'dark') => {
  const l = grey <= 0.04045 ? grey / 12.92 : ((grey + 0.055) / 1.055) ** 2.4;
  return ink === 'light' ? 1.05 / (l + 0.05) : (l + 0.05) / 0.05;
};

describe('toneFor', () => {
  it('needs no veil on plain dark or light pictures', () => {
    expect(toneFor([0.1, 0.15, 0.2])).toEqual({ ink: 'light', veil: 0 });
    expect(toneFor([0.9, 0.95, 1])).toEqual({ ink: 'dark', veil: 0 });
  });

  it.each([
    ['dark', [0.02, 0.1, 0.3]],
    ['light', [0.6, 0.8, 0.98]],
    ['mixed', [0, 0.25, 0.5, 0.75, 1]],
    ['mostly light', [0.2, 0.8, 0.85, 0.9, 1]],
  ])('keeps large text at 3:1 or better on a %s picture', (_, greys) => {
    const { ink, veil } = toneFor(greys);
    for (const grey of greys) {
      const veiled = ink === 'light' ? grey * (1 - veil) : grey + (1 - grey) * veil;
      expect(contrast(veiled, ink)).toBeGreaterThanOrEqual(3);
    }
  });

  it('ignores a few stray bright pixels', () => {
    expect(toneFor([...Array(99).fill(0.1), 1])).toEqual({ ink: 'light', veil: 0 });
  });

  it('copes with nothing to measure', () => {
    expect(toneFor([]).veil).toBe(0);
  });
});
