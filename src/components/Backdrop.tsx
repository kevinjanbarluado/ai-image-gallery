import { useEffect, useState } from 'react';
import type { Photo } from '../lib/photos.ts';

interface Props {
  photo: Photo;
  /** Softened once the visitor scrolls down to the pictures, so it doesn't compete with them. */
  soft: boolean;
}

/** One picture filling the screen behind everything, cross-fading when it changes. */
export default function Backdrop({ photo, soft }: Props) {
  const [layers, setLayers] = useState([photo]);
  if (layers[layers.length - 1].id !== photo.id) {
    setLayers([...layers.filter((l) => l.id !== photo.id).slice(-2), photo]);
  }

  return (
    <div className={soft ? 'backdrop soft' : 'backdrop'} aria-hidden="true">
      {layers.map((layer) => (
        <Layer
          key={layer.id}
          photo={layer}
          // Once a picture has faded in, the ones below it can go.
          onShown={() => setLayers((all) => all.slice(all.findIndex((l) => l.id === layer.id)))}
        />
      ))}
    </div>
  );
}

function Layer({ photo, onShown }: { photo: Photo; onShown: () => void }) {
  const [settled, setSettled] = useState(false);
  const [sharp, setSharp] = useState(false);

  // While someone drags through the colours, don't download a large image for every one they pass.
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 180);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className="backdrop-layer"
      style={{ backgroundColor: photo.palette[0]?.hex }}
      onAnimationEnd={onShown}
    >
      <img src={photo.thumb} alt="" />
      {settled && (
        <img
          src={photo.src}
          alt=""
          className={sharp ? 'backdrop-sharp ready' : 'backdrop-sharp'}
          onLoad={() => setSharp(true)}
        />
      )}
      <img src={photo.thumb} alt="" className="backdrop-soft" />
    </div>
  );
}
