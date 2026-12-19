import { useEffect, useId, useRef, type ReactNode } from 'react';
import rough from 'roughjs';
import { hashSeed, useRoughSize } from './useRoughSize';

export interface SketchCardProps {
  readonly children: ReactNode;
  readonly variant?: 'paper' | 'subtle' | 'accent';
  readonly strokeColor?: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly fillStyle?: 'none' | 'hachure';
  readonly fillColor?: string;
  readonly seed?: number | string;
  readonly as?: 'div' | 'section' | 'article';
  readonly className?: string;
  readonly ariaLabel?: string;
}

export function SketchCard({
  children,
  variant = 'paper',
  strokeColor,
  strokeWidth = 1.6,
  roughness = 1.35,
  fillStyle = 'none',
  fillColor,
  seed,
  as = 'div',
  className = '',
  ariaLabel,
}: SketchCardProps) {
  const autoId = useId();
  const { ref, size } = useRoughSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const resolvedSeed = hashSeed(seed ?? autoId);

  const resolvedStroke =
    strokeColor ?? (variant === 'accent' ? 'var(--personal-color-ink)' : 'var(--ink)');

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || size.width < 4 || size.height < 4) return;

    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const pad = 4;
    const node = rc.rectangle(pad, pad, size.width, size.height, {
      seed: resolvedSeed,
      roughness,
      bowing: 1.15,
      stroke: resolvedStroke,
      strokeWidth,
      fill: fillStyle === 'hachure' ? (fillColor ?? 'var(--personal-color-soft)') : undefined,
      fillStyle: fillStyle === 'hachure' ? 'hachure' : undefined,
      hachureAngle: -41,
      hachureGap: 10,
      fillWeight: 0.9,
    });
    svg.appendChild(node);
  }, [size.width, size.height, resolvedSeed, resolvedStroke, strokeWidth, roughness, fillStyle, fillColor]);

  const Tag = as;
  const classes = [
    'sk-card',
    variant === 'subtle' ? 'sk-card--subtle' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag ref={ref} className={classes} aria-label={ariaLabel}>
      <svg
        ref={svgRef}
        className="sk-card__svg"
        viewBox={`0 0 ${Math.max(size.width + 8, 1)} ${Math.max(size.height + 8, 1)}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      />
      <div className="sk-card__body">{children}</div>
    </Tag>
  );
}
