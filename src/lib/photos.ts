import { bySpectrum, distance, hexToLab, type Lab } from './color.ts';
import type { Swatch } from './palette.ts';

export interface Photo {
  id: string;
  title: string;
  /** Artist and date for the sample artworks. */
  credit?: string;
  link?: string;
  src: string;
  thumb: string;
  width: number;
  height: number;
  palette: Swatch[];
  description: string;
  tags: string[];
  /** Only set on photos the visitor added. */
  status?: 'waiting' | 'described' | 'failed' | 'skipped';
}

/** How close a photo's colours must be to count as a match. */
const MATCH_WITHIN = 0.07;
/** Looser, because it only ranks pictures rather than claiming they match. */
const SIMILAR_WITHIN = 0.13;

const words = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

function matchesText(photo: Photo, query: string): boolean {
  const haystack = words([photo.title, photo.credit, photo.description, ...photo.tags].join(' '));
  return words(query).every((term) => haystack.some((word) => word.startsWith(term)));
}

const colorDistance = (photo: Photo, target: Lab) =>
  Math.min(...photo.palette.map((s) => distance(hexToLab(s.hex), target)));

/** Photos matching every search word and, if given, the colour (closest first). */
export function findPhotos(photos: Photo[], query: string, color: string | null): Photo[] {
  const matches = photos.filter((p) => matchesText(p, query));
  if (!color) return matches;
  const target = hexToLab(color);
  return matches
    .map((photo) => ({ photo, d: colorDistance(photo, target) }))
    .filter(({ d }) => d < MATCH_WITHIN)
    .sort((x, y) => x.d - y.d)
    .map(({ photo }) => photo);
}

/** The photo with the most of a colour in it, so that filling the screen with it fits the pick. */
export function fullestMatch(photos: Photo[], color: string | null): Photo | undefined {
  if (!color) return photos[0];
  const target = hexToLab(color);
  const amount = (photo: Photo) =>
    photo.palette.reduce(
      (sum, s) => (distance(hexToLab(s.hex), target) < MATCH_WITHIN ? sum + s.share : sum),
      0,
    );
  return photos.toSorted((x, y) => amount(y) - amount(x))[0];
}

/** Every colour in the collection in rainbow order. */
export function spectrum(photos: Photo[]): Swatch[] {
  return photos
    .flatMap((p) => p.palette)
    .map((swatch) => ({ swatch, lab: hexToLab(swatch.hex) }))
    .sort((x, y) => bySpectrum(x.lab, y.lab))
    .map(({ swatch }) => swatch);
}

/** Photos that share tags or colours with this one, best match first. */
export function similarPhotos(photos: Photo[], to: Photo, limit = 4): Photo[] {
  const tags = new Set(to.tags.map((t) => t.toLowerCase()));
  return photos
    .filter((p) => p.id !== to.id)
    .map((photo) => {
      const sharedTags = photo.tags.filter((t) => tags.has(t.toLowerCase())).length;
      const sharedColor = to.palette.reduce((sum, swatch) => {
        const d = colorDistance(photo, hexToLab(swatch.hex));
        return sum + swatch.share * Math.max(0, 1 - d / SIMILAR_WITHIN);
      }, 0);
      return { photo, score: sharedTags + sharedColor };
    })
    .filter(({ score }) => score >= 0.5)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map(({ photo }) => photo);
}
