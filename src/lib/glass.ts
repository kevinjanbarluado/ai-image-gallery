/** The maths behind the glass: how a thick, rounded rim bends what is behind it. */

const REFRACTIVE_INDEX = 1.5;

const refract = (slope: number) => {
  const incidence = Math.atan(slope);
  return Math.tan(incidence - Math.asin(Math.sin(incidence) / REFRACTIVE_INDEX));
};
const STRONGEST = refract(Infinity);

/** How strongly the rim bends light, from 1 at the edge (`t` = 0) to 0 where it turns flat (1). */
export function bend(t: number): number {
  if (t >= 1) return 0;
  if (t <= 0) return 1;
  // The rim's cross-section is a squircle, which meets the flat middle without a visible seam.
  const rest = 1 - (1 - t) ** 4;
  const height = rest ** 0.25;
  const slope = (1 - t) ** 3 / rest ** 0.75;
  return Math.min(1, ((1 + height) * refract(slope)) / STRONGEST);
}

/**
 * RGBA pixels for an SVG displacement map of a rounded rectangle. Red moves pixels sideways and
 * green up or down; 128 means "stay put". The rim always looks inwards, so it never needs pixels
 * from outside the element, which browsers don't provide.
 */
export function bendPixels(width: number, height: number, radius: number, rim: number) {
  const data = new Uint8ClampedArray(width * height * 4);
  const r = Math.min(radius, width / 2, height / 2);
  const depth = Math.min(rim, r);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - width / 2;
      const dy = y + 0.5 - height / 2;
      const qx = Math.abs(dx) - (width / 2 - r);
      const qy = Math.abs(dy) - (height / 2 - r);
      const corner = qx > 0 && qy > 0;
      const reach = corner ? Math.hypot(qx, qy) : Math.max(qx, qy);
      const amount = bend((r - reach) / depth);
      const nx = corner ? qx / reach : qx > qy ? 1 : 0;
      const ny = corner ? qy / reach : qx > qy ? 0 : 1;
      const i = (y * width + x) * 4;
      data[i] = 128 - Math.sign(dx) * nx * amount * 127;
      data[i + 1] = 128 - Math.sign(dy) * ny * amount * 127;
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  return data;
}

/** The map as an image URL. Revoke it when done. */
export async function bendMap(width: number, height: number, radius: number, rim: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pixels = new ImageData(bendPixels(width, height, radius, rim), width, height);
  canvas.getContext('2d')?.putImageData(pixels, 0, 0);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done));
  return blob && URL.createObjectURL(blob);
}

/** Only Chromium can bend a backdrop, and only Chromium has this. Others get frosted glass. */
export const canBend = typeof navigator !== 'undefined' && 'userAgentData' in navigator;
