/** Colour maths in OKLab, where distance roughly matches how different two colours look. */
export interface Lab {
  L: number;
  a: number;
  b: number;
}

const toLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export function rgbToLab(r: number, g: number, b: number): Lab {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgbToHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export const hexToLab = (hex: string) => rgbToLab(...hexToRgb(hex));

export const chroma = ({ a, b }: Lab) => Math.hypot(a, b);

/** Hue in degrees, 0–360. */
export const hue = ({ a, b }: Lab) => (Math.atan2(b, a) * (180 / Math.PI) + 360) % 360;

/** Lightness counts for less than hue, so a pale and a deep blue still read as blue. */
export const distance = (x: Lab, y: Lab) =>
  Math.hypot((x.L - y.L) * 0.6, (x.a - y.a) * 1.6, (x.b - y.b) * 1.6);

const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Whichever of black or white has more contrast on the given colour (always at least 4.5:1). */
export const inkOn = (hex: string) => (luminance(hex) > 0.179 ? '#000000' : '#ffffff');

const NEUTRAL = 0.035;

const HUES: [upTo: number, name: string][] = [
  [12, 'pink'],
  [42, 'red'],
  [72, 'orange'],
  [112, 'yellow'],
  [160, 'green'],
  [215, 'teal'],
  [285, 'blue'],
  [325, 'purple'],
  [360, 'pink'],
];

/** A plain name for a colour, e.g. "dark blue". */
export function colorName(hex: string): string {
  const lab = hexToLab(hex);
  const c = chroma(lab);
  if (c < NEUTRAL) {
    if (lab.L < 0.25) return 'black';
    if (lab.L > 0.93) return 'white';
    return lab.L < 0.5 ? 'dark grey' : lab.L > 0.78 ? 'light grey' : 'grey';
  }
  const h = hue(lab);
  if (h >= 30 && h < 112 && lab.L < 0.62 && c < 0.15) return lab.L < 0.38 ? 'dark brown' : 'brown';
  if (h >= 42 && h < 112 && c < 0.085) return lab.L > 0.8 ? 'cream' : 'tan';
  const name = HUES.find(([upTo]) => h < upTo)?.[1] ?? 'pink';
  return lab.L < 0.42 ? `dark ${name}` : lab.L > 0.8 ? `light ${name}` : name;
}

/** Rainbow order, with greys last from dark to light. */
export function bySpectrum(x: Lab, y: Lab): number {
  const [nx, ny] = [chroma(x) < NEUTRAL, chroma(y) < NEUTRAL];
  if (nx !== ny) return nx ? 1 : -1;
  return nx ? x.L - y.L : hue(x) - hue(y);
}
