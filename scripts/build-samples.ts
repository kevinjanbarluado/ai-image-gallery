/**
 * Rebuilds the sample collection: downloads each artwork in samples.json from the
 * Cleveland Museum of Art's Open Access API (CC0), resizes it and works out its colours.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp, { type ResizeOptions } from 'sharp';
import { extractPalette } from '../src/lib/palette.ts';
import type { Photo } from '../src/lib/photos.ts';

interface Sample {
  id: number;
  title: string;
  description: string;
  tags: string[];
}

const root = new URL('..', import.meta.url);
const outDir = new URL('public/samples/', root);
const samples: Sample[] = JSON.parse(await readFile(new URL('scripts/samples.json', root), 'utf8'));
await mkdir(outDir, { recursive: true });

async function build(sample: Sample): Promise<Photo> {
  const api = await fetch(`https://openaccess-api.clevelandart.org/api/artworks/${sample.id}`);
  const { data } = await api.json();
  if (data.share_license_status !== 'CC0') throw new Error(`${sample.id} is not CC0`);

  const original = Buffer.from(await (await fetch(data.images.print.url)).arrayBuffer());
  const save = (size: ResizeOptions, name: string) =>
    sharp(original)
      .resize({ ...size, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 74, effort: 6 })
      .toFile(fileURLToPath(new URL(name, outDir)));
  // The large one fills the screen behind the glass, so it needs the extra pixels.
  const full = await save({ width: 1920, height: 1600 }, `${sample.id}.webp`);
  await save({ width: 960, height: 480 }, `${sample.id}-small.webp`);

  const pixels = await sharp(original)
    .resize({ width: 160, height: 160, fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  // "Claude Monet (French, 1840–1926)" becomes "Claude Monet"
  const artist = data.creators[0]?.description?.replace(/\s*\(.*$/, '') ?? data.culture[0]?.split(',')[0];
  return {
    id: `art-${sample.id}`,
    title: sample.title,
    credit: [artist, data.creation_date].filter(Boolean).join(', '),
    link: data.url,
    src: `/samples/${sample.id}.webp`,
    thumb: `/samples/${sample.id}-small.webp`,
    width: full.width,
    height: full.height,
    palette: extractPalette(pixels),
    description: sample.description,
    tags: sample.tags,
  };
}

const photos = await Promise.all(samples.map(build));
await writeFile(new URL('src/samples.json', root), JSON.stringify(photos, null, 2) + '\n');
console.log(`Wrote ${photos.length} samples`);
