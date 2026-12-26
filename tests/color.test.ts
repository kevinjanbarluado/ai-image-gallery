import { describe, expect, it } from 'vitest';
import { bySpectrum, colorName, distance, hexToLab, hexToRgb, inkOn, rgbToHex } from '../src/lib/color.ts';

describe('colour maths', () => {
  it('converts between hex and RGB', () => {
    expect(hexToRgb('#1a4549')).toEqual([26, 69, 73]);
    expect(rgbToHex(26, 69, 73)).toBe('#1a4549');
  });

  it('puts white at full lightness with no hue', () => {
    const { L, a, b } = hexToLab('#ffffff');
    expect(L).toBeCloseTo(1, 3);
    expect(a).toBeCloseTo(0, 3);
    expect(b).toBeCloseTo(0, 3);
  });

  it('treats two blues as closer than a blue and a red', () => {
    const blue = hexToLab('#2244aa');
    expect(distance(blue, hexToLab('#4466cc'))).toBeLessThan(distance(blue, hexToLab('#aa2222')));
  });

  it.each([
    ['#cc2222', 'red'],
    ['#2255cc', 'blue'],
    ['#228833', 'green'],
    ['#f2d024', 'light yellow'],
    ['#46301f', 'dark brown'],
    ['#9b8468', 'tan'],
    ['#6a9599', 'teal'],
    ['#000000', 'black'],
    ['#ffffff', 'white'],
    ['#808080', 'grey'],
  ])('names %s "%s"', (hex, name) => expect(colorName(hex)).toBe(name));

  it('sorts greys after colours', () => {
    const sorted = ['#808080', '#2255cc', '#cc2222'].sort((x, y) => bySpectrum(hexToLab(x), hexToLab(y)));
    expect(sorted).toEqual(['#cc2222', '#2255cc', '#808080']);
  });

  it('always picks a text colour with at least 4.5:1 contrast', () => {
    const lum = (hex: string) => {
      const [r, g, b] = hexToRgb(hex).map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (let r = 0; r < 256; r += 15)
      for (let g = 0; g < 256; g += 15)
        for (let b = 0; b < 256; b += 15) {
          const hex = rgbToHex(r, g, b);
          const [hi, lo] = [lum(hex), lum(inkOn(hex))].sort((x, y) => y - x);
          expect((hi + 0.05) / (lo + 0.05)).toBeGreaterThanOrEqual(4.5);
        }
  });
});
