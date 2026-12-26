import { extractPalette } from './palette.ts';

async function resize(source: ImageBitmap, longest: number) {
  const scale = Math.min(1, longest / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  // JPEG has no transparency, so see-through areas would otherwise turn black.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

const toJpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not save the photo'))), 'image/jpeg', 0.85),
  );

/** Shrinks a photo and reads its colours. Re-encoding also strips location data. */
export async function readPhoto(file: Blob) {
  const bitmap = await createImageBitmap(file);
  try {
    const { canvas } = await resize(bitmap, 1600);
    const small = await resize(bitmap, 160);
    const { data } = small.context.getImageData(0, 0, small.canvas.width, small.canvas.height);
    return {
      blob: await toJpeg(canvas),
      width: canvas.width,
      height: canvas.height,
      palette: extractPalette(data),
    };
  } finally {
    bitmap.close();
  }
}

/** The smaller copy that is sent to be described. */
export async function forDescribing(photo: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(photo);
  try {
    return await toJpeg((await resize(bitmap, 1024)).canvas);
  } finally {
    bitmap.close();
  }
}
