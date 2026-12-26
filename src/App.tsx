import { useDeferredValue, useState } from 'react';
import AddPhotos from './components/AddPhotos.tsx';
import PhotoGrid from './components/PhotoGrid.tsx';
import PhotoView from './components/PhotoView.tsx';
import Spectrum from './components/Spectrum.tsx';
import { colorName } from './lib/color.ts';
import { findPhotos, similarPhotos, spectrum, type Photo } from './lib/photos.ts';
import samples from './samples.json';
import { useMyPhotos } from './useMyPhotos.ts';
import { useOpenPhoto } from './useOpenPhoto.ts';

function summary(count: number, query: string, color: string | null) {
  const pictures = `${count || 'No'} ${count === 1 ? 'picture' : 'pictures'}`;
  if (!query.trim() && !color) return `${pictures}. Slide along the colours to narrow them down.`;
  const about = query.trim() && ` matching “${query.trim()}”`;
  return pictures + about + (color ? ` close to ${colorName(color)}` : '');
}

export default function App() {
  const mine = useMyPhotos();
  const { openId, lastId, open } = useOpenPhoto();
  const [query, setQuery] = useState('');
  const [color, setColor] = useState<string | null>(null);

  const photos: Photo[] = [...mine.photos, ...samples];
  const swatches = spectrum(photos);
  const shownQuery = useDeferredValue(query);
  const shownColor = useDeferredValue(color);
  const shown = findPhotos(photos, shownQuery, shownColor);

  const photo = photos.find((p) => p.id === openId);
  const filtered = Boolean(query.trim() || color);

  const showAll = () => {
    setQuery('');
    setColor(null);
  };
  const step = (by: 1 | -1) => {
    // Step through the current results, or everything if this photo isn't one of them.
    const list = shown.some((p) => p.id === openId) ? shown : photos;
    const at = list.findIndex((p) => p.id === openId);
    open(list[(at + by + list.length) % list.length].id);
  };

  return (
    <>
      <header className="bar">
        <a className="name" href={location.pathname}>
          AI Image Gallery
        </a>
        <AddPhotos onAdd={mine.add} />
      </header>

      <main>
        <h1>Find a picture by its colour, or by what’s in it</h1>
        <input
          type="search"
          className="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try boats, autumn or Hiroshige"
          aria-label="Search pictures"
        />
        <Spectrum swatches={swatches} color={color} onPick={setColor} />

        <div className="results">
          <p role="status">{summary(shown.length, shownQuery, shownColor)}</p>
          {filtered && (
            <button type="button" onClick={showAll}>
              Show all pictures
            </button>
          )}
        </div>
        {mine.notice && (
          <p className="notice" role="alert">
            {mine.notice}{' '}
            <button type="button" onClick={() => mine.setNotice('')}>
              Dismiss
            </button>
          </p>
        )}

        {shown.length > 0 ? (
          <PhotoGrid photos={shown} movingId={photo ? null : lastId} onOpen={open} />
        ) : (
          <p className="empty">Try a simpler word, or slide to another colour.</p>
        )}
      </main>

      <footer>
        <p>
          The sample pictures are public-domain works from the{' '}
          <a href="https://www.clevelandart.org/open-access">Cleveland Museum of Art</a>.{' '}
          <a href="https://github.com/kevinjanbarluado/ai-image-gallery">See the code on GitHub</a>.
        </p>
      </footer>

      {photo && (
        <PhotoView
          photo={photo}
          similar={similarPhotos(photos, photo)}
          onOpen={open}
          onStep={step}
          onTag={(tag) => {
            setColor(null);
            setQuery(tag);
            open(null);
          }}
          onColor={(hex) => {
            setQuery('');
            setColor(hex);
            open(null);
          }}
          onDescribe={mine.describe}
          onRemove={(id) => {
            open(null);
            void mine.remove(id);
          }}
        />
      )}
    </>
  );
}
