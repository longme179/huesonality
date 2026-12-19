import type { OklchColor } from './types';

export const PAPER_BG_HEX = '#FDFDFB';

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function normalizeHue(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/** Move angle `fromDeg` toward `toDeg` along the shortest circular arc by at most `maxStepDeg`. */
export function nudgeHueToward(fromDeg: number, toDeg: number, maxStepDeg: number): number {
  const from = normalizeHue(fromDeg);
  const to = normalizeHue(toDeg);
  let delta = ((to - from + 540) % 360) - 180;
  delta = clamp(delta, -maxStepDeg, maxStepDeg);
  return normalizeHue(from + delta);
}

/**
 * Convert OKLCH (L in [0,1], C >= 0, H in degrees) to linear sRGB [r, g, b]
 * using Björn Ottosson's canonical OKLab matrices (2020).
 */
export function oklchToLinearSrgb(color: OklchColor): [number, number, number] {
  const hRad = (normalizeHue(color.h) * Math.PI) / 180;
  const a = color.c * Math.cos(hRad);
  const b = color.c * Math.sin(hRad);

  const l_ = color.l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = color.l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = color.l - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  return [r, g, bl];
}

export function isInSrgbGamut(color: OklchColor): boolean {
  const [r, g, b] = oklchToLinearSrgb(color);
  const eps = 1e-6;
  return r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;
}

/** Binary search for the exact maximum sRGB-representable chroma at (L, H). */
export function maxSrgbChroma(l: number, h: number): number {
  const clampedL = clamp(l, 0, 1);
  if (clampedL <= 0 || clampedL >= 1) return 0;

  let lo = 0;
  let hi = 0.4;
  const normH = normalizeHue(h);

  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) * 0.5;
    if (isInSrgbGamut({ l: clampedL, c: mid, h: normH })) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/** Clamp chroma smoothly into sRGB gamut without shifting perceptual hue or lightness. */
export function clampOklchToSrgb(color: OklchColor, headroom = 0.96): OklchColor {
  const l = clamp(color.l, 0.02, 0.98);
  const h = normalizeHue(color.h);
  const maxC = maxSrgbChroma(l, h) * clamp(headroom, 0.5, 1);
  return { l, c: clamp(color.c, 0, maxC), h };
}

function linearToGammaChannel(x: number): number {
  const c = clamp(x, 0, 1);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function gammaToLinearChannel(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function toHexByte(gamma01: number): string {
  return Math.round(clamp(gamma01, 0, 1) * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

export function oklchToHex(color: OklchColor): string {
  const safe = clampOklchToSrgb(color, 1);
  const [r, g, b] = oklchToLinearSrgb(safe);
  return `#${toHexByte(linearToGammaChannel(r))}${toHexByte(linearToGammaChannel(g))}${toHexByte(linearToGammaChannel(b))}`;
}

export function hexToRgb01(hex: string): readonly [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [0, 0, 0];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

export function hexToRelativeLuminance(hex: string): number {
  const [sr, sg, sb] = hexToRgb01(hex);
  const r = gammaToLinearChannel(sr);
  const g = gammaToLinearChannel(sg);
  const b = gammaToLinearChannel(sb);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = hexToRelativeLuminance(hexA);
  const l2 = hexToRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Derive an accessible ink color on light paper (#FDFDFB) preserving the exact core Hue.
 * Guarantees >= minContrast (default 4.5:1 WCAG AA) even for sunny yellow or pastel cores.
 */
export function deriveAccessibleInk(
  core: OklchColor,
  paperHex = PAPER_BG_HEX,
  minContrast = 4.5,
): OklchColor {
  const base = clampOklchToSrgb(core, 0.96);
  if (contrastRatio(oklchToHex(base), paperHex) >= minContrast) {
    return base;
  }

  let lo = 0.2;
  let hi = base.l;
  let best: OklchColor = clampOklchToSrgb({ l: lo, c: Math.min(base.c, 0.14), h: base.h }, 0.94);

  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) * 0.5;
    const candidate = clampOklchToSrgb(
      { l: mid, c: Math.min(base.c * 1.05, maxSrgbChroma(mid, base.h) * 0.92), h: base.h },
      0.96,
    );
    if (contrastRatio(oklchToHex(candidate), paperHex) >= minContrast) {
      best = candidate;
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return best;
}

export function formatOklchCss(color: OklchColor, alpha?: number): string {
  const lPct = (color.l * 100).toFixed(1);
  const cVal = color.c.toFixed(3);
  const hVal = normalizeHue(color.h).toFixed(0);
  if (alpha !== undefined) {
    return `oklch(${lPct}% ${cVal} ${hVal} / ${alpha})`;
  }
  return `oklch(${lPct}% ${cVal} ${hVal})`;
}
