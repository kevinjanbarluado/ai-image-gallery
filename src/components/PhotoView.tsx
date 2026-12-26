import { useEffect, useRef, type CSSProperties } from 'react';
import { colorName, inkOn } from '../lib/color.ts';
import { leadColor } from '../lib/palette.ts';
import type { Photo } from '../lib/photos.ts';

interface Props {
  photo: Photo;
  similar: Photo[];
  onOpen: (id: string | null) => void;
  onStep: (by: 1 | -1) => void;
  onTag: (tag: string) => void;
  onColor: (hex: string) => void;
  onDescribe: (id: string) => void;
  onRemove: (id: string) => void;
}

export default function PhotoView(props: Props) {
  const { photo, similar, onOpen, onStep, onTag, onColor, onDescribe, onRemove } = props;
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
    document.documentElement.classList.add('viewing');
    return () => document.documentElement.classList.remove('viewing');
  }, []);

  useEffect(() => {
    dialog.current?.scrollTo(0, 0);
  }, [photo.id]);

  const ground = leadColor(photo.palette);
  const style = { '--ground': ground, '--ink': inkOn(ground) } as CSSProperties;

  return (
    <dialog
      ref={dialog}
      className="view"
      style={style}
      aria-labelledby="photo-title"
      onCancel={(e) => {
        e.preventDefault();
        onOpen(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onStep(1);
        if (e.key === 'ArrowLeft') onStep(-1);
      }}
    >
      <nav className="view-nav">
        <button type="button" onClick={() => onOpen(null)}>
          Back to gallery
        </button>
        <span>
          <button type="button" onClick={() => onStep(-1)}>
            Previous
          </button>
          <button type="button" onClick={() => onStep(1)}>
            Next
          </button>
        </span>
      </nav>

      <div className="view-body">
        <img
          className="view-photo"
          src={photo.src}
          alt={photo.description || photo.title}
          width={photo.width}
          height={photo.height}
        />

        <div className="view-text">
          <h2 id="photo-title">{photo.title}</h2>
          {photo.credit && (
            <p>
              <a href={photo.link} target="_blank" rel="noreferrer">
                {photo.credit}
              </a>
            </p>
          )}

          {photo.status === 'waiting' ? (
            <p className="view-description" role="status">
              Describing this photo…
            </p>
          ) : photo.description ? (
            <p className="view-description">{photo.description}</p>
          ) : (
            <p>
              No description yet. Google Gemini can write one from a small copy of this photo.{' '}
              <button type="button" onClick={() => onDescribe(photo.id)}>
                Describe it
              </button>
            </p>
          )}

          {photo.tags.length > 0 && (
            <ul className="tags" aria-label="Tags">
              {photo.tags.map((tag) => (
                <li key={tag}>
                  <button type="button" onClick={() => onTag(tag)}>
                    {tag}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="palette" role="group" aria-label="Find pictures with these colours">
            {photo.palette.map((s) => (
              <button
                key={s.hex}
                type="button"
                title={`Find ${colorName(s.hex)} pictures`}
                aria-label={`Find ${colorName(s.hex)} pictures`}
                style={{ background: s.hex, flexGrow: Math.max(0.08, s.share) }}
                onClick={() => onColor(s.hex)}
              />
            ))}
          </div>

          {similar.length > 0 && (
            <>
              <h3>Similar pictures</h3>
              <ul className="similar">
                {similar.map((p) => (
                  <li key={p.id} style={{ flexGrow: p.width / p.height }}>
                    <button type="button" onClick={() => onOpen(p.id)}>
                      <img src={p.thumb} alt={p.title} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {photo.status && (
            <p>
              <button type="button" onClick={() => onRemove(photo.id)}>
                Remove from this browser
              </button>
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
