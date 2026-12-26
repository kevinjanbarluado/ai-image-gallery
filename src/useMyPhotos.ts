import { useCallback, useEffect, useState } from 'react';
import { DescribeError, describePhoto } from './lib/describe.ts';
import { readPhoto } from './lib/image.ts';
import type { Photo } from './lib/photos.ts';
import { loadPhotos, removePhoto, savePhoto, type StoredPhoto } from './lib/store.ts';

const urls = new WeakMap<Blob, string>();

function urlFor(blob: Blob) {
  const url = urls.get(blob) ?? URL.createObjectURL(blob);
  urls.set(blob, url);
  return url;
}

const toTitle = (filename: string) =>
  filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled';

/** The visitor's own photos: kept in this browser, described one at a time. */
export function useMyPhotos() {
  const [stored, setStored] = useState<StoredPhoto[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    loadPhotos()
      // A photo still waiting when the page was closed was never finished.
      .then((photos) =>
        setStored(photos.map((p) => (p.status === 'waiting' ? { ...p, status: 'failed' } : p))),
      )
      .catch(() => setNotice('This browser is blocking storage, so photos you add won’t be kept.'));
  }, []);

  const update = useCallback(async (photo: StoredPhoto) => {
    setStored((all) => all.map((p) => (p.id === photo.id ? photo : p)));
    await savePhoto(photo).catch(() => {});
  }, []);

  const describeAll = useCallback(
    async (photos: StoredPhoto[]) => {
      let stopped = false;
      for (const photo of photos) {
        if (stopped) {
          await update({ ...photo, status: 'failed' });
          continue;
        }
        try {
          await update({ ...photo, ...(await describePhoto(photo.blob)), status: 'described' });
        } catch (error) {
          if (error instanceof DescribeError) {
            setNotice(error.message);
            stopped = error.stop;
          }
          await update({ ...photo, status: 'failed' });
        }
      }
    },
    [update],
  );

  const add = useCallback(
    async (files: File[], withAI: boolean) => {
      setNotice('');
      const added: StoredPhoto[] = [];
      const unreadable: string[] = [];
      for (const file of files) {
        try {
          const photo: StoredPhoto = {
            id: crypto.randomUUID(),
            title: toTitle(file.name),
            ...(await readPhoto(file)),
            description: '',
            tags: [],
            status: withAI ? 'waiting' : 'skipped',
            addedAt: Date.now(),
          };
          added.push(photo);
          setStored((all) => [photo, ...all]);
          await savePhoto(photo).catch(() =>
            setNotice('There’s no room left in this browser, so new photos won’t be kept after you leave.'),
          );
        } catch {
          unreadable.push(file.name);
        }
      }
      if (unreadable.length) {
        setNotice(`Couldn’t open ${unreadable.join(', ')}. Try a JPEG, PNG or WebP file.`);
      }
      if (withAI) await describeAll(added);
    },
    [describeAll],
  );

  const describe = useCallback(
    async (id: string) => {
      const photo = stored.find((p) => p.id === id);
      if (!photo) return;
      setNotice('');
      await update({ ...photo, status: 'waiting' });
      await describeAll([photo]);
    },
    [stored, update, describeAll],
  );

  const remove = useCallback(async (id: string) => {
    setStored((all) => all.filter((p) => p.id !== id));
    await removePhoto(id).catch(() => {});
  }, []);

  const photos: Photo[] = stored.map((photo) => {
    const src = urlFor(photo.blob);
    return { ...photo, src, thumb: src };
  });

  return { photos, notice, setNotice, add, describe, remove };
}
