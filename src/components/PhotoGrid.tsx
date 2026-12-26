import type { CSSProperties } from 'react';
import type { Photo } from '../lib/photos.ts';

interface Props {
  photos: Photo[];
  /** The photo that animates between the grid and the full view. */
  movingId: string | null;
  onOpen: (id: string) => void;
}

export default function PhotoGrid({ photos, movingId, onOpen }: Props) {
  return (
    <ul className="grid">
      {photos.map((photo, i) => (
        <li key={photo.id} style={{ '--ratio': photo.width / photo.height } as CSSProperties}>
          <a
            href={`#${photo.id}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              onOpen(photo.id);
            }}
          >
            <img
              src={photo.thumb}
              alt={photo.title}
              width={photo.width}
              height={photo.height}
              loading={i < 8 ? 'eager' : 'lazy'}
              style={{
                background: photo.palette[0]?.hex,
                viewTransitionName: movingId === photo.id ? 'photo' : undefined,
              }}
            />
            {photo.status === 'waiting' && <span className="badge">Describing…</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
