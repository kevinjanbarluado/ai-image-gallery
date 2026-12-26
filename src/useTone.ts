import { useEffect, useState, type RefObject } from 'react';
import { greysBehind, toneFor, type Tone } from './lib/tone.ts';

/** Keeps text over a screen-filling picture readable as the picture or window changes. */
export function useTone(src: string | undefined, text: RefObject<HTMLElement | null>): Tone {
  const [tone, setTone] = useState<Tone>({ ink: 'light', veil: 0.4 });

  useEffect(() => {
    if (!src) return;
    let stale = false;
    const image = new Image();
    const measure = () => {
      if (stale || !text.current || !image.naturalWidth) return;
      setTone(toneFor(greysBehind(image, text.current.getBoundingClientRect())));
    };
    image.src = src;
    image.decode().then(measure, () => {});
    window.addEventListener('resize', measure);
    return () => {
      stale = true;
      window.removeEventListener('resize', measure);
    };
  }, [src, text]);

  return tone;
}
