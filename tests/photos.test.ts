import { describe, expect, it } from 'vitest';
import { findPhotos, fullestMatch, similarPhotos, spectrum, type Photo } from '../src/lib/photos.ts';
import samples from '../src/samples.json';

const photo = (id: string, hex: string, more: Partial<Photo> = {}): Photo => ({
  id,
  title: id,
  src: '',
  thumb: '',
  width: 1,
  height: 1,
  palette: [{ hex, share: 1 }],
  description: '',
  tags: [],
  ...more,
});

const red = photo('Poppies', '#cc2222', { tags: ['flowers', 'field'], credit: 'Odile Désirée, 1901' });
const blue = photo('Harbour', '#2255cc', { tags: ['boats', 'sea'], description: 'Two boats in a calm bay.' });
const navy = photo('Night', '#1f4dbd', { tags: ['sea'] });
const all = [red, blue, navy];

describe('fullestMatch', () => {
  it('picks the photo with the most of the colour, not just the closest shade', () => {
    const speck = photo('Speck', '#ffffff', {
      palette: [
        { hex: '#ffffff', share: 0.95 },
        { hex: '#2255cc', share: 0.05 },
      ],
    });
    expect(fullestMatch([speck, blue], '#2255cc')).toBe(blue);
  });

  it('uses the first photo when no colour is picked', () => {
    expect(fullestMatch(all, null)).toBe(red);
    expect(fullestMatch([], null)).toBeUndefined();
  });
});

describe('findPhotos', () => {
  it('returns everything without a filter', () => expect(findPhotos(all, '  ', null)).toEqual(all));

  it('needs every word to match somewhere, by its beginning', () => {
    expect(findPhotos(all, 'boat calm', null)).toEqual([blue]);
    expect(findPhotos(all, 'boat field', null)).toEqual([]);
  });

  it('ignores case and accents', () => expect(findPhotos(all, 'DESIREE', null)).toEqual([red]));

  it('treats special characters as plain text', () => expect(findPhotos(all, '%{},.*(', null)).toEqual(all));

  it('finds nearby colours, closest first', () => {
    expect(findPhotos(all, '', '#1f4dbd')).toEqual([navy, blue]);
  });

  it('combines words and colour', () => expect(findPhotos(all, 'boats', '#1f4dbd')).toEqual([blue]));

  it('skips photos without colours', () => {
    expect(findPhotos([photo('Empty', '#000000', { palette: [] })], '', '#000000')).toEqual([]);
  });
});

describe('similarPhotos', () => {
  it('ranks shared tags and colours and leaves out the photo itself', () => {
    expect(similarPhotos(all, blue)).toEqual([navy]);
  });
});

describe('sample collection', () => {
  it('has complete, unique entries', () => {
    expect(new Set(samples.map((s) => s.id)).size).toBe(samples.length);
    for (const s of samples) {
      expect(s.description && s.credit && s.link).toBeTruthy();
      expect(s.tags.length).toBeGreaterThan(3);
      expect(s.palette.length).toBeGreaterThan(0);
    }
  });

  it('finds at least one picture for every colour in the strip', () => {
    for (const { hex } of spectrum(samples)) expect(findPhotos(samples, '', hex).length).toBeGreaterThan(0);
  });
});
