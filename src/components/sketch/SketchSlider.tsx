import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import rough from 'roughjs';
import { hashSeed, useRoughSize } from './useRoughSize';

const SLIDER_PAD_X = 16;

/**
 * Compute horizontal left offset (px) for the floating value label so it centers
 * over the slider thumb while staying strictly clamped within [padX, width - padX].
 */
export function computeBoundedSliderLabelX(
  containerWidth: number,
  padX: number,
  ratio: number,
  labelWidth: number,
): number {
  const safeW = Math.max(0, Number.isFinite(containerWidth) ? containerWidth : 0);
  const safeRatio = Math.min(1, Math.max(0, Number.isFinite(ratio) ? ratio : 0.5));
  const safeLabelW = Math.max(0, Number.isFinite(labelWidth) ? labelWidth : 0);
  const trackW = Math.max(0, safeW - padX * 2);
  const thumbX = padX + trackW * safeRatio;

  const minLeft = safeLabelW <= trackW ? padX : 0;
  const maxLeft =
    safeLabelW <= trackW
      ? Math.max(minLeft, safeW - padX - safeLabelW)
      : Math.max(0, safeW - safeLabelW);

  return Math.max(minLeft, Math.min(thumbX - safeLabelW / 2, maxLeft));
}

export interface SketchSliderProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (next: number) => void;
  readonly leftLabel: string;
  readonly rightLabel: string;
  readonly mode?: 'likert' | 'bipolar';
  readonly valueLabel?: string;
  readonly tickCount?: number;
  readonly seed?: number | string;
}

export function SketchSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  leftLabel,
  rightLabel,
  mode = 'likert',
  valueLabel,
  tickCount = 7,
  seed,
}: SketchSliderProps) {
  const inputId = useId();
  const { ref, size } = useRoughSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const valueRef = useRef<HTMLSpanElement | null>(null);
  const resolvedSeed = hashSeed(seed ?? inputId);

  const ratio = max > min ? (value - min) / (max - min) : 0.5;

  useLayoutEffect(() => {
    const positionLabel = () => {
      const el = valueRef.current;
      if (!el) return;
      const liveW = ref.current?.getBoundingClientRect().width ?? 0;
      const containerW = liveW >= 40 ? liveW : size.width;
      if (containerW < 40) return;
      const labelW = el.getBoundingClientRect().width || el.offsetWidth;
      const left = computeBoundedSliderLabelX(containerW, SLIDER_PAD_X, ratio, labelW);
      el.style.transform = `translate3d(${left.toFixed(1)}px, 0, 0)`;
      el.style.visibility = 'visible';
    };

    positionLabel();
    window.addEventListener('resize', positionLabel);
    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        if (!cancelled) positionLabel();
      });
    }
    return () => {
      cancelled = true;
      window.removeEventListener('resize', positionLabel);
    };
  }, [ref, size.width, ratio, valueLabel]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || size.width < 40) return;

    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const padX = SLIDER_PAD_X;
    const trackW = size.width - padX * 2;
    const cy = 22;
    const thumbX = padX + trackW * ratio;

    // Base pencil track
    svg.appendChild(
      rc.line(padX, cy, padX + trackW, cy, {
        seed: resolvedSeed,
        roughness: 1.15,
        stroke: 'var(--pencil)',
        strokeWidth: 2,
      }),
    );

    // Tick marks (center tick slightly taller for clear neutral reference)
    const ticks = Math.max(2, tickCount);
    for (let i = 0; i < ticks; i++) {
      const tx = padX + (trackW * i) / (ticks - 1);
      const isCenter = ticks % 2 === 1 && i === Math.floor(ticks / 2);
      const halfH = isCenter ? 8 : 5;
      svg.appendChild(
        rc.line(tx, cy - halfH, tx, cy + halfH, {
          seed: resolvedSeed + i + 11,
          roughness: 0.7,
          stroke: isCenter ? 'var(--ink-muted)' : 'var(--pencil)',
          strokeWidth: isCenter ? 1.6 : 1.15,
        }),
      );
    }

    // Active ink segment (left-to-thumb for Likert, center-to-thumb for bipolar)
    const startX = mode === 'bipolar' ? padX + trackW * 0.5 : padX;
    if (Math.abs(thumbX - startX) > 2) {
      svg.appendChild(
        rc.line(startX, cy, thumbX, cy, {
          seed: resolvedSeed + 71,
          roughness: 1.2,
          stroke: 'var(--ink)',
          strokeWidth: 3.2,
        }),
      );
    }

    // Hand-drawn circular ink thumb
    svg.appendChild(
      rc.circle(thumbX, cy, 20, {
        seed: resolvedSeed + 101,
        roughness: 1.35,
        stroke: 'var(--ink)',
        strokeWidth: 2,
        fill: 'var(--paper)',
        fillStyle: 'solid',
      }),
    );
    svg.appendChild(
      rc.circle(thumbX, cy, 8, {
        seed: resolvedSeed + 137,
        roughness: 1,
        stroke: 'var(--ink)',
        strokeWidth: 1.2,
        fill: 'var(--ink)',
        fillStyle: 'solid',
      }),
    );
  }, [size.width, ratio, mode, tickCount, resolvedSeed]);

  return (
    <div className="sk-slider">
      <div className="sk-slider__header">
        <label htmlFor={inputId} className="sk-slider__label">
          {label}
        </label>
      </div>

      {valueLabel && (
        <div className="sk-slider__value-lane" aria-hidden="true">
          <span ref={valueRef} className="sk-slider__value">
            {valueLabel}
          </span>
        </div>
      )}

      <div ref={ref} className="sk-slider__track-wrap">
        <svg
          ref={svgRef}
          className="sk-slider__svg"
          viewBox={`0 0 ${Math.max(size.width, 1)} 44`}
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="range"
          className="sk-slider__input"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueLabel ?? String(value)}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>

      <div className="sk-slider__poles" aria-hidden="true">
        <span>{leftLabel}</span>
        <span>{rightLabel}</span>
      </div>
    </div>
  );
}
