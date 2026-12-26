import { useState } from 'react';
import { colorName } from '../lib/color.ts';
import type { Swatch } from '../lib/palette.ts';

interface Props {
  swatches: Swatch[];
  color: string | null;
  onPick: (hex: string | null) => void;
}

/** Every colour in the collection as one strip. A native range input on top makes it draggable. */
export default function Spectrum({ swatches, color, onPick }: Props) {
  const [index, setIndex] = useState(0);
  if (swatches.length === 0) return null;

  // Keep the marker on the right colour when it was picked elsewhere or photos were added.
  const found = color ? swatches.findIndex((s) => s.hex === color) : -1;
  const value = swatches[index]?.hex === color ? index : Math.max(found, 0);
  const pick = (i: number) => {
    setIndex(i);
    onPick(swatches[i].hex);
  };

  return (
    <div className="spectrum">
      <div className="spectrum-strip" aria-hidden="true">
        {swatches.map((s, i) => (
          <span key={i} style={{ background: s.hex }} />
        ))}
      </div>
      <input
        type="range"
        min={0}
        max={swatches.length - 1}
        value={value}
        className={color ? 'picked' : undefined}
        style={{ color: swatches[value].hex }}
        aria-label="Find pictures by colour"
        aria-valuetext={color ? colorName(color) : 'Any colour'}
        onChange={(e) => pick(Number(e.target.value))}
        onClick={(e) => pick(Number(e.currentTarget.value))}
        onKeyDown={(e) => e.key === 'Escape' && onPick(null)}
      />
    </div>
  );
}
