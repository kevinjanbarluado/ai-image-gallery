import { useDeferredValue, useEffect, useRef, useState, type CSSProperties } from 'react';
import AddPhotos from './components/AddPhotos.tsx';
import Backdrop from './components/Backdrop.tsx';
import Glass from './components/Glass.tsx';
import PhotoGrid from './components/PhotoGrid.tsx';
import PhotoView from './components/PhotoView.tsx';
import Spectrum from './components/Spectrum.tsx';
import { colorName } from './lib/color.ts';
import { vividColor } from './lib/palette.ts';
import { findPhotos, fullestMatch, similarPhotos, spectrum, type Photo } from './lib/photos.ts';
import samples from './samples.json';
import { useMyPhotos } from './useMyPhotos.ts';
import { useOpenPhoto } from './useOpenPhoto.ts';
import { useTone } from './useTone.ts';

function summary(count: number, query: string, color: string | null) {
  const pictures = `${count || 'No'} ${count === 1 ? 'picture' : 'pictures'}`;
  if (!query.trim() && !color) return `${pictures}. Slide the lens to find a colour.`;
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

  const heading = useRef<HTMLHeadingElement>(null);
  const results = useRef<HTMLElement>(null);
  const [browsing, setBrowsing] = useState(false);
  const behind = fullestMatch(shown, shownColor) ?? photos[0];
  const tone = useTone(behind.thumb, heading);

  useEffect(() => {
    if (!heading.current) return;
    const observer = new IntersectionObserver(([entry]) => setBrowsing(entry.intersectionRatio < 0.7), {
      threshold: 0.7,
    });
    observer.observe(heading.current);
    return () => observer.disconnect();
  }, []);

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
    <div className="app" data-ink={tone.ink} style={{ '--veil': tone.veil } as CSSProperties}>
      <Backdrop photo={behind} soft={browsing} />

      <header className="top">
        <a className="pill name" href={location.pathname}>
          Spectra
        </a>
        <button type="button" className="pill behind" onClick={() => open(behind.id)}>
          {behind.title}
        </button>
      </header>

      <main>
        <div className="hero">
          <h1 ref={heading}>Find a picture by its colour, or by what’s in it</h1>
        </div>

        <Glass className="dock">
          {mine.notice ? (
            <p className="notice" role="alert">
              {mine.notice}{' '}
              <button type="button" onClick={() => mine.setNotice('')}>
                Dismiss
              </button>
            </p>
          ) : (
            shown.length === 0 && (
              <p className="notice">Try a simpler word, or slide to another colour.</p>
            )
          )}
          <Spectrum
            swatches={swatches}
            color={color}
            restAt={vividColor(behind.palette)}
            onPick={setColor}
          />
          <form
            className="dock-row"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              results.current?.scrollIntoView();
            }}
          >
            <input
              type="search"
              className="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try boats or autumn"
              aria-label="Search pictures"
            />
            <div className="found">
              <p role="status">{summary(shown.length, shownQuery, shownColor)}</p>
              {filtered && (
                <button type="button" onClick={showAll}>
                  Show all
                </button>
              )}
            </div>
            <AddPhotos onAdd={mine.add} />
          </form>
        </Glass>

        <section ref={results} className="results" aria-label="Pictures">
          <PhotoGrid photos={shown} movingId={photo ? null : lastId} onOpen={open} />
        </section>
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
    </div>
  );
}
