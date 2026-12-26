import { chroma, distance, hexToLab, rgbToHex, rgbToLab, type Lab } from './color.ts';

export interface Swatch {
  hex: string;
  /** Share of the picture, 0–1. */
  share: number;
}

interface Cluster {
  r: number;
  g: number;
  b: number;
  count: number;
  lab: Lab;
}

const MAX_SWATCHES = 6;
const MERGE_WITHIN = 0.055;
const KEEP_APART = 0.085;
const MIN_SHARE = 0.008;

/** Size matters less than vividness: a red poppy says more about a picture than its dark corners. */
const prominence = (share: number, lab: Lab) => share ** 0.6 * (chroma(lab) + 0.025);

/**
 * Finds the main colours in RGBA pixels, largest share first. It counts pixels
 * rather than asking the AI, because a language model only guesses at hex values.
 */
export function extractPalette(pixels: ArrayLike<number>): Swatch[] {
  const bins = new Map<number, [number, number, number, number]>();
  let total = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0] += r;
    bin[1] += g;
    bin[2] += b;
    bin[3]++;
    bins.set(key, bin);
    total++;
  }

  // Group near-identical shades around the most common one.
  const clusters: Cluster[] = [];
  const shades = [...bins.values()]
    .map(([r, g, b, n]) => ({ r: r / n, g: g / n, b: b / n, count: n }))
    .sort((x, y) => y.count - x.count);
  for (const shade of shades) {
    const lab = rgbToLab(shade.r, shade.g, shade.b);
    const near = clusters.find((c) => distance(c.lab, lab) < MERGE_WITHIN);
    if (near) near.count += shade.count;
    else clusters.push({ ...shade, lab });
  }

  // Take the most prominent groups that look clearly different from each other.
  const chosen: Cluster[] = [];
  const ranked = clusters
    .filter((c, i) => i === 0 || c.count / total >= MIN_SHARE)
    .sort((x, y) => prominence(y.count, y.lab) - prominence(x.count, x.lab));
  for (const c of ranked) {
    if (chosen.length === MAX_SWATCHES) break;
    if (chosen.every((other) => distance(other.lab, c.lab) >= KEEP_APART)) chosen.push(c);
  }

  // Every other group counts towards the chosen colour it's closest to.
  const shares = chosen.map(() => 0);
  for (const c of clusters) {
    const distances = chosen.map((other) => distance(other.lab, c.lab));
    shares[distances.indexOf(Math.min(...distances))] += c.count / total;
  }
  return chosen
    .map((c, i) => ({ hex: rgbToHex(c.r, c.g, c.b), share: Math.round(shares[i] * 1000) / 1000 }))
    .sort((x, y) => y.share - x.share);
}

/** The colour that best stands for the whole picture. */
/** The most colourful of a photo's main colours, for when the biggest one is nearly grey. */
export const vividColor = (palette: Swatch[]) =>
  palette.toSorted((x, y) => chroma(hexToLab(y.hex)) - chroma(hexToLab(x.hex)))[0]?.hex;

export const leadColor = (palette: Swatch[]) =>
  palette.reduce(
    (best, s) => {
      const score = prominence(s.share, hexToLab(s.hex));
      return score > best.score ? { hex: s.hex, score } : best;
    },
    { hex: '#808080', score: -1 },
  ).hex;
