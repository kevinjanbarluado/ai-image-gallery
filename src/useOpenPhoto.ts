import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const readHash = () => decodeURIComponent(location.hash.slice(1)) || null;

/**
 * The open photo lives in the URL hash, so links and the back button work.
 * `lastId` lets the picture in the grid take part in the opening and closing animation.
 */
export function useOpenPhoto() {
  const [openId, setOpenId] = useState(readHash);
  const [lastId, setLastId] = useState(openId);

  useEffect(() => {
    const sync = () => setOpenId(readHash());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const open = (id: string | null) => {
    if (id) flushSync(() => setLastId(id));
    const change = () => {
      history.pushState(null, '', id ? `#${encodeURIComponent(id)}` : location.pathname);
      flushSync(() => setOpenId(id));
    };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !still) {
      // Rejects when a quick second tap replaces this animation, which is fine.
      document.startViewTransition(change).ready.catch(() => {});
    } else change();
  };

  return { openId, lastId, open };
}
