import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { colorName } from '../lib/color.ts';
import type { Swatch } from '../lib/palette.ts';

interface Props {
  swatches: Swatch[];
  color: string | null;
  /** Where the lens waits until a colour is picked. */
  restAt?: string;
  onPick: (hex: string | null) => void;
}

/**
 * Every colour in the collection as one strip, with a lens that magnifies the picked one. The
 * native range input handles the keyboard and screen readers. Pointers are handled here because
 * iOS only lets people drag a range by its thumb, not from anywhere on the strip.
 */
export default function Spectrum({ swatches, color, restAt, onPick }: Props) {
  const [index, setIndex] = useState(0);
  const range = useRef<HTMLInputElement>(null);
  if (swatches.length === 0) return null;

  // Keep the lens on the right colour when it was picked elsewhere or photos were added.
  const target = color ?? restAt;
  const found = swatches.findIndex((s) => s.hex === target);
  const value = swatches[index]?.hex === target ? index : Math.max(found, 0);
  const pick = (i: number) => {
    setIndex(i);
    onPick(swatches[i].hex);
  };
  const pickAt = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((e.clientX - box.left) / box.width) * swatches.length);
    pick(Math.min(Math.max(i, 0), swatches.length - 1));
  };

  const width = 100 / swatches.length;
  const stops = swatches.map((s, i) => `${s.hex} ${i * width}% ${(i + 1) * width}%`);
  const style = {
    '--strip': `linear-gradient(90deg, ${stops.join(', ')})`,
    '--at': (value + 0.5) / swatches.length,
  } as CSSProperties;

  return (
    <div
      className="spectrum"
      style={style}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        range.current?.focus({ preventScroll: true, focusVisible: false });
        pickAt(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) pickAt(e);
      }}
    >
      <input
        ref={range}
        type="range"
        min={0}
        max={swatches.length - 1}
        value={value}
        aria-label="Find pictures by colour"
        aria-valuetext={color ? colorName(color) : 'Any colour'}
        onChange={(e) => pick(Number(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onPick(null);
          if (e.key === 'Enter') pick(value);
        }}
      />
      <span className={color ? 'lens picked' : 'lens'} aria-hidden="true" />
    </div>
  );
}
