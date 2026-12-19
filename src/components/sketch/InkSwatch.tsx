import { useEffect, useId, useRef, useState } from 'react';
import rough from 'roughjs';
import type { ColorSwatch } from '../../engine/types';
import { hashSeed, useRoughSize } from './useRoughSize';

export interface InkSwatchProps {
  readonly swatch: ColorSwatch;
  readonly size?: 'hero' | 'compact';
  readonly seed?: number | string;
}

export function InkSwatch({ swatch, size = 'compact', seed }: InkSwatchProps) {
  const autoId = useId();
  const { ref, size: box } = useRoughSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [copiedKey, setCopiedKey] = useState<'hex' | 'oklch' | null>(null);
  const resolvedSeed = hashSeed(seed ?? `${autoId}-${swatch.role}`);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || box.width < 20 || box.height < 20) return;

    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const pad = 6;
    const w = box.width - pad * 2;
    const h = box.height - pad * 2;

    // Soft solid under-wash so crayon/pencil hachure stays rich and uniform
    svg.appendChild(
      rc.rectangle(pad + 2, pad + 2, w - 4, h - 4, {
        seed: resolvedSeed + 7,
        roughness: 1.8,
        stroke: 'none',
        fill: swatch.hex,
        fillStyle: 'solid',
      }),
    );

    // Hand-drawn wax/pencil hatch texture overlaid on top
    svg.appendChild(
      rc.rectangle(pad, pad, w, h, {
        seed: resolvedSeed,
        roughness: size === 'hero' ? 2.1 : 1.7,
        bowing: 1.5,
        stroke: 'var(--ink)',
        strokeWidth: size === 'hero' ? 2 : 1.6,
        fill: swatch.hex,
        fillStyle: size === 'hero' ? 'zigzag' : 'hachure',
        hachureAngle: -36,
        hachureGap: size === 'hero' ? 5 : 4.5,
        fillWeight: size === 'hero' ? 3 : 2.2,
      }),
    );
  }, [box.width, box.height, swatch.hex, size, resolvedSeed]);

  const copyText = async (text: string, key: 'hex' | 'oklch') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      // Clipboard API may be blocked in non-secure contexts; ignore silently
    }
  };

  return (
    <div className={`sk-swatch ${size === 'hero' ? 'sk-swatch--hero' : ''}`}>
      <div
        ref={ref}
        className="sk-swatch__canvas-wrap"
        role="img"
        aria-label={`${swatch.roleLabelVi}: ${swatch.nameVi}, mã màu ${swatch.hex}`}
      >
        <svg
          ref={svgRef}
          className="sk-swatch__svg"
          viewBox={`0 0 ${Math.max(box.width, 1)} ${Math.max(box.height, 1)}`}
          aria-hidden="true"
        />
      </div>

      <div className="sk-swatch__meta">
        <span className="sk-swatch__role">{swatch.roleLabelVi}</span>
        <span className="sk-swatch__name">{swatch.nameVi}</span>
        <p className="sk-swatch__tagline">{swatch.taglineVi}</p>

        <div className="sk-swatch__codes">
          <button
            type="button"
            className="sk-chip"
            onClick={() => copyText(swatch.hex, 'hex')}
            title="Nhấn để sao chép mã HEX"
          >
            <span>{copiedKey === 'hex' ? 'Đã chép!' : swatch.hex}</span>
          </button>
          <button
            type="button"
            className="sk-chip"
            onClick={() => copyText(swatch.oklchCss, 'oklch')}
            title="Nhấn để sao chép mã OKLCH"
          >
            <span>{copiedKey === 'oklch' ? 'Đã chép!' : swatch.oklchCss}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
