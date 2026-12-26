import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { bendMap, canBend } from '../lib/glass.ts';

interface Props {
  className: string;
  /** Width of the curved rim in pixels. */
  rim?: number;
  children: ReactNode;
}

/** A pane of glass. In Chromium its rim refracts whatever moves behind it. */
export default function Glass({ className, rim = 26, children }: Props) {
  const id = useId();
  const pane = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ url: string; width: number; height: number } | null>(null);

  useEffect(() => {
    const el = pane.current;
    if (!el || !canBend) return;
    let latest = 0;
    let current = '';
    const observer = new ResizeObserver(async () => {
      const turn = ++latest;
      const [width, height] = [el.offsetWidth, el.offsetHeight];
      if (!width || !height) return;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius);
      const url = await bendMap(width, height, radius, rim);
      if (!url) return;
      if (turn !== latest) return URL.revokeObjectURL(url);
      URL.revokeObjectURL(current);
      current = url;
      setMap({ url, width, height });
    });
    observer.observe(el);
    return () => {
      latest = -1;
      observer.disconnect();
      URL.revokeObjectURL(current);
    };
  }, [rim]);

  return (
    <div
      ref={pane}
      className={`glass ${className} ${map ? 'bends' : ''}`}
      style={map ? ({ '--bend': `url("#${id}")` } as CSSProperties) : undefined}
    >
      {children}
      {map && (
        <svg className="glass-filter" width="0" height="0" aria-hidden="true">
          <filter
            id={id}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={map.width}
            height={map.height}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={map.url}
              x="0"
              y="0"
              width={map.width}
              height={map.height}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={rim * 3}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
    </div>
  );
}
