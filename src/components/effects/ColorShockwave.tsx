import type { CSSProperties } from 'react';
import { prefersReducedMotion } from '../sketch';

export interface RippleOrigin {
  readonly x: number;
  readonly y: number;
}

export interface ColorShockwaveProps {
  readonly origin: RippleOrigin;
}

/**
 * Delicate surface caustic water rings gliding over the central Poster in lockstep
 * with the 2.8s WebGL refraction wave underneath. Strictly single-Hue monochromatic.
 */
export function ColorShockwave({ origin }: ColorShockwaveProps) {
  if (prefersReducedMotion()) return null;

  const style = {
    '--ripple-x': `${origin.x}px`,
    '--ripple-y': `${origin.y}px`,
  } as CSSProperties;

  return (
    <div className="sk-shockwave" style={style} aria-hidden="true">
      <span className="sk-shockwave__caustic sk-shockwave__caustic--primary" />
      <span className="sk-shockwave__caustic sk-shockwave__caustic--secondary" />
    </div>
  );
}
