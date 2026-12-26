import { openDB, type DBSchema } from 'idb';
import type { Photo } from './photos.ts';

/** A visitor's photo as kept in their browser. */
export interface StoredPhoto extends Omit<Photo, 'src' | 'thumb'> {
  blob: Blob;
  addedAt: number;
}

interface Schema extends DBSchema {
  photos: { key: string; value: StoredPhoto };
}

const db = () =>
  openDB<Schema>('ai-image-gallery', 1, {
    upgrade: (database) => void database.createObjectStore('photos', { keyPath: 'id' }),
  });

export async function loadPhotos(): Promise<StoredPhoto[]> {
  const photos = await (await db()).getAll('photos');
  return photos.sort((x, y) => y.addedAt - x.addedAt);
}

export const savePhoto = async (photo: StoredPhoto) => void (await (await db()).put('photos', photo));

export const removePhoto = async (id: string) => (await db()).delete('photos', id);
