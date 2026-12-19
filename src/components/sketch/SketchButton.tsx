import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import rough from 'roughjs';
import { hashSeed, useRoughSize } from './useRoughSize';

export interface SketchButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly children: ReactNode;
  readonly variant?: 'primary' | 'secondary' | 'ghost';
  readonly size?: 'sm' | 'md' | 'lg';
  readonly accent?: boolean;
  readonly seed?: number | string;
}

export function SketchButton({
  children,
  variant = 'primary',
  size = 'md',
  accent = false,
  seed,
  className = '',
  type = 'button',
  onMouseEnter,
  onMouseLeave,
  ...rest
}: SketchButtonProps) {
  const autoId = useId();
  const { ref, size: box } = useRoughSize<HTMLButtonElement>();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const resolvedSeed = hashSeed(seed ?? autoId);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || box.width < 4 || box.height < 4) return;

    while (svg.firstChild) svg.removeChild(svg.firstChild);

    if (variant === 'ghost' && !hovered) return;

    const rc = rough.svg(svg);
    const stroke = accent ? 'var(--personal-color-ink)' : 'var(--ink)';
    const shouldFill = variant === 'primary' || hovered;
    const fill = accent
      ? 'var(--personal-color-soft)'
      : hovered
        ? 'rgba(27, 27, 31, 0.13)'
        : 'rgba(27, 27, 31, 0.06)';

    const rect = rc.rectangle(3, 3, box.width, box.height, {
      seed: resolvedSeed,
      roughness: hovered ? 1.5 : 1.25,
      bowing: 1.1,
      stroke,
      strokeWidth: variant === 'primary' ? 1.9 : 1.4,
      fill: shouldFill ? fill : undefined,
      fillStyle: 'hachure',
      hachureAngle: -38,
      hachureGap: hovered ? 5.5 : 7.5,
      fillWeight: 1.2,
    });
    svg.appendChild(rect);
  }, [box.width, box.height, resolvedSeed, variant, accent, hovered]);

  const classes = [
    'sk-btn',
    `sk-btn--${size}`,
    accent ? 'sk-btn--accent' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      onMouseEnter={(e) => {
        setHovered(true);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setHovered(false);
        onMouseLeave?.(e);
      }}
      {...rest}
    >
      <svg
        ref={svgRef}
        className="sk-btn__svg"
        viewBox={`0 0 ${Math.max(box.width + 6, 1)} ${Math.max(box.height + 6, 1)}`}
        aria-hidden="true"
      />
      <span className="sk-btn__label">{children}</span>
    </button>
  );
}
