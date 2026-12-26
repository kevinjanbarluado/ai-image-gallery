/** Picks black or white text for a picture, plus the lightest veil that keeps it readable. */
export interface Tone {
  ink: 'light' | 'dark';
  /** Opacity of the veil behind the text, 0–1. */
  veil: number;
}

/**
 * Greys (0–1, sRGB) that give large white or black text its 3:1 contrast, with some room to spare
 * because the small copy of the picture that gets measured lacks its finest detail.
 */
const DARK_ENOUGH = 0.52;
const LIGHT_ENOUGH = 0.44;
/** White text looks better on most paintings, so black has to save this much veil to win. */
const PREFER_WHITE = 0.12;

/** Fine enough to notice thin lines, such as those in a woodblock print. */
const SAMPLE = { width: 240, height: 120 };

export function toneFor(greys: number[]): Tone {
  const sorted = greys.toSorted((a, b) => a - b);
  // Ignore the most extreme pixels, or one bright speck would darken the whole picture. Dark ones
  // count sooner, because fine black lines in a print are what black text gets lost in.
  const at = (share: number) => sorted[Math.round((sorted.length - 1) * share)] ?? DARK_ENOUGH;
  const dark = at(0.02);
  const bright = at(0.95);
  const forLightInk = Math.max(0, 1 - DARK_ENOUGH / Math.max(bright, DARK_ENOUGH));
  const forDarkInk = Math.max(0, (LIGHT_ENOUGH - dark) / (1 - dark));
  return forLightInk <= forDarkInk + PREFER_WHITE
    ? { ink: 'light', veil: forLightInk }
    : { ink: 'dark', veil: forDarkInk };
}

/** Greys of the part of a screen-filling image that sits behind a box on the page. */
export function greysBehind(image: HTMLImageElement, box: DOMRect): number[] {
  const { naturalWidth: w, naturalHeight: h } = image;
  const scale = Math.max(innerWidth / w, innerHeight / h);
  const left = (w * scale - innerWidth) / 2 + box.left;
  const top = (h * scale - innerHeight) / 2 + box.top + scrollY;
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE.width;
  canvas.height = SAMPLE.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const part = [left / scale, top / scale, box.width / scale, box.height / scale] as const;
  ctx.drawImage(image, ...part, 0, 0, SAMPLE.width, SAMPLE.height);
  const { data } = ctx.getImageData(0, 0, SAMPLE.width, SAMPLE.height);
  const greys: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 255) continue;
    greys.push((0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255);
  }
  return greys;
}
