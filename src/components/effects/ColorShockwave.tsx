import { useId, useLayoutEffect, useRef, type RefObject } from 'react';
import { prefersReducedMotion } from '../sketch';

export interface RippleOrigin {
  readonly x: number;
  readonly y: number;
}

export interface WaveFrameState {
  readonly viewW: number;
  readonly viewH: number;
  readonly originX: number;
  readonly originY: number;
  readonly frontR: number;
  readonly maxRadius: number;
  readonly rawT: number;
  readonly damping: number;
}

export interface ShockwaveHandle {
  update(frame: WaveFrameState): void;
}

export interface ColorShockwaveProps {
  readonly origin: RippleOrigin;
  readonly handleRef: RefObject<ShockwaveHandle | null>;
}

/**
 * Clamp ripple origin inside the viewport. On mobile (< 768px), keep the tap point
 * inside a comfortable [12%..88%] × [15%..85%] inner zone so browser toolbars never
 * crowd the initial wave while still originating from the user's tap region.
 */
export function clampRippleOrigin(
  origin: RippleOrigin | null,
  viewW: number,
  viewH: number,
): RippleOrigin {
  const safeW = Math.max(1, Number.isFinite(viewW) ? viewW : 390);
  const safeH = Math.max(1, Number.isFinite(viewH) ? viewH : 844);
  const rawX = origin && Number.isFinite(origin.x) ? origin.x : safeW * 0.5;
  const rawY = origin && Number.isFinite(origin.y) ? origin.y : safeH * 0.35;

  if (safeW < 768) {
    return {
      x: Math.min(safeW * 0.88, Math.max(safeW * 0.12, rawX)),
      y: Math.min(safeH * 0.85, Math.max(safeH * 0.15, rawY)),
    };
  }

  return {
    x: Math.min(safeW, Math.max(0, rawX)),
    y: Math.min(safeH, Math.max(0, rawY)),
  };
}

/**
 * Viewport-sized SVG Paper Curtain + vector water caustic rings driven in lockstep
 * (0 React re-renders/frame) by the same rAF wave clock as WaterArtBackdrop.
 * Replaces 270vmax DOM radial-gradient layers & tall-document clip-path for 60fps mobile stability.
 */
export function ColorShockwave({ origin, handleRef }: ColorShockwaveProps) {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const maskId = `sk-ripple-mask-${rawId}`;
  const dotPatternId = `sk-ripple-dots-${rawId}`;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const holeRef = useRef<SVGCircleElement | null>(null);
  const shimmerRef = useRef<SVGCircleElement | null>(null);
  const primaryRef = useRef<SVGCircleElement | null>(null);
  const secondaryRef = useRef<SVGCircleElement | null>(null);

  const reduced = prefersReducedMotion();

  useLayoutEffect(() => {
    if (reduced) {
      handleRef.current = null;
      return;
    }

    const update = (frame: WaveFrameState) => {
      const svg = svgRef.current;
      const hole = holeRef.current;
      const shimmer = shimmerRef.current;
      const primary = primaryRef.current;
      const secondary = secondaryRef.current;
      if (!svg || !hole || !shimmer || !primary || !secondary) return;

      const w = Math.max(1, Math.round(frame.viewW));
      const h = Math.max(1, Math.round(frame.viewH));
      const vb = `0 0 ${w} ${h}`;
      if (svg.getAttribute('viewBox') !== vb) {
        svg.setAttribute('viewBox', vb);
      }

      const ox = frame.originX.toFixed(1);
      const oy = frame.originY.toFixed(1);
      const r = Math.max(0, frame.frontR);
      const d = Math.max(0, Math.min(1, frame.damping));

      hole.setAttribute('cx', ox);
      hole.setAttribute('cy', oy);
      hole.setAttribute('r', r.toFixed(1));

      shimmer.setAttribute('cx', ox);
      shimmer.setAttribute('cy', oy);
      shimmer.setAttribute('r', (r + 3).toFixed(1));
      shimmer.setAttribute('opacity', (d * 0.62).toFixed(3));

      primary.setAttribute('cx', ox);
      primary.setAttribute('cy', oy);
      primary.setAttribute('r', Math.max(0, r - 3).toFixed(1));
      primary.setAttribute('opacity', (d * 0.56).toFixed(3));

      const r2 = r - 64;
      secondary.setAttribute('cx', ox);
      secondary.setAttribute('cy', oy);
      secondary.setAttribute('r', Math.max(0, r2).toFixed(1));
      secondary.setAttribute('opacity', r2 > 8 ? (d * 0.34).toFixed(3) : '0');
    };

    handleRef.current = { update };
    return () => {
      if (handleRef.current?.update === update) {
        handleRef.current = null;
      }
    };
  }, [handleRef, reduced]);

  if (reduced) return null;

  const initW = typeof window !== 'undefined' ? Math.max(1, window.innerWidth) : 390;
  const initH = typeof window !== 'undefined' ? Math.max(1, window.innerHeight) : 844;
  const initOrigin = clampRippleOrigin(origin, initW, initH);

  return (
    <div className="sk-shockwave" aria-hidden="true">
      <svg
        ref={svgRef}
        className="sk-shockwave__svg"
        viewBox={`0 0 ${initW} ${initH}`}
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id={dotPatternId} width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="var(--paper)" />
            <circle cx="11" cy="11" r="1" fill="rgba(27, 27, 31, 0.085)" />
          </pattern>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill="white" />
            <circle ref={holeRef} cx={initOrigin.x} cy={initOrigin.y} r="0" fill="black" />
          </mask>
        </defs>

        {/* Untouched sketchbook dot-paper outside the expanding water wavefront */}
        <rect
          width="100%"
          height="100%"
          fill={`url(#${dotPatternId})`}
          mask={`url(#${maskId})`}
        />

        {/* Delicate single-Hue vector water caustic crests gliding at exact wavefront radius */}
        <circle
          ref={shimmerRef}
          cx={initOrigin.x}
          cy={initOrigin.y}
          r="0"
          fill="none"
          stroke="var(--tone-paper-wash)"
          strokeWidth="20"
          opacity="0"
        />
        <circle
          ref={primaryRef}
          cx={initOrigin.x}
          cy={initOrigin.y}
          r="0"
          fill="none"
          stroke="var(--personal-color)"
          strokeWidth="4.5"
          opacity="0"
        />
        <circle
          ref={secondaryRef}
          cx={initOrigin.x}
          cy={initOrigin.y}
          r="0"
          fill="none"
          stroke="var(--tone-light)"
          strokeWidth="2.5"
          opacity="0"
        />
      </svg>
    </div>
  );
}
