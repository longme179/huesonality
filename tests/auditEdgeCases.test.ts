import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clampRippleOrigin } from '../src/components/effects/ColorShockwave';
import { computeBoundedSliderLabelX } from '../src/components/sketch/SketchSlider';
import { synthesizePersonalColor } from '../src/engine/colorSynthesizer';
import { EVT_CATALOG } from '../src/engine/evtCatalog';
import {
  PAPER_BG_HEX,
  clamp,
  contrastRatio,
  hexToRgb01,
  isInSrgbGamut,
  normalizeHue,
} from '../src/engine/oklch';
import { computeTargetPad } from '../src/engine/psychometrics';
import { decodeShareHash, encodeShareHash } from '../src/engine/shareCodec';
import type { EvtCardId, OuAxesInput, TipiAnswerTuple } from '../src/engine/types';

describe('Scientific Audit Regressions (Groups A1–A4)', () => {
  it('A1: never steers Red/Coral cores backward into pure crimson for Focus (Elliot & Maier, 2012)', () => {
    const redProfile = synthesizePersonalColor({
      tipi: [7, 6, 6, 3, 6, 1, 2, 2, 6, 2],
      ou: { warmCool: 1, activePassive: 0.9, lightHeavy: -0.6, softHard: -0.8 },
      evtCards: ['pomegranate', 'campfire', 'terracotta', 'plum_blossom'],
    });

    // Core is near red/coral; Focus must move AWAY from pure red (higher hue, lower chroma & lightness)
    expect(redProfile.contextPalette.focusColor.oklch.h).toBeGreaterThan(redProfile.coreColor.oklch.h);
    expect(redProfile.contextPalette.focusColor.oklch.c).toBeLessThan(redProfile.coreColor.oklch.c);
    expect(redProfile.contextPalette.focusColor.oklch.l).toBeLessThanOrEqual(
      redProfile.coreColor.oklch.l - 0.059,
    );
  });

  it('A2: does not penalize Pleasure for Cool-preferring users (Ou et al., 2004; Palmer & Schloss, 2010)', () => {
    const neutralBigFive = {
      openness: 0,
      conscientiousness: 0,
      extraversion: 0,
      agreeableness: 0,
      emotionalStability: 0,
    };
    const coolPad = computeTargetPad(neutralBigFive, {
      warmCool: -1,
      activePassive: 0,
      lightHeavy: 0.4,
      softHard: 0.4,
    });
    const warmPad = computeTargetPad(neutralBigFive, {
      warmCool: 1,
      activePassive: 0,
      lightHeavy: 0.4,
      softHard: 0.4,
    });

    expect(coolPad.statePad.pleasure).toBeCloseTo(warmPad.statePad.pleasure, 10);
    expect(coolPad.statePad.pleasure).toBeGreaterThan(0);
  });

  it('A4: neutral Big Five produces balanced citation and low-pole traits use accurate Vietnamese labels', () => {
    const neutral = synthesizePersonalColor({
      tipi: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      ou: { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 },
      evtCards: ['sunflower', 'wheat', 'campfire', 'terracotta'],
    });
    expect(neutral.citations[0].insightVi).toContain('cân bằng');
    expect(neutral.citations[0].insightVi).not.toContain('nổi trội cao');
    // Without artificial cyan baseline pull, warm EVT cards keep hue squarely warm (< 95°)
    expect(neutral.coreColor.oklch.h).toBeLessThan(95);

    const lowConscientious = synthesizePersonalColor({
      tipi: [4, 4, 1, 4, 4, 4, 4, 7, 4, 4],
      ou: { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 },
      evtCards: ['sprout', 'forest', 'tea_leaf', 'shallow_lagoon'],
    });
    expect(lowConscientious.citations[0].insightVi).toContain('linh hoạt');
    expect(lowConscientious.citations[0].insightVi).not.toContain('kín đáo');

    const sensitiveEmotion = synthesizePersonalColor({
      tipi: [4, 4, 4, 7, 4, 4, 4, 4, 1, 4],
      ou: { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 },
      evtCards: ['lavender', 'night_stars', 'deep_ocean', 'pebble'],
    });
    expect(sensitiveEmotion.citations[0].insightVi).toContain('nhạy cảm');
    expect(sensitiveEmotion.citations[0].insightVi).not.toContain('kín đáo');
  });

  it('decodes and synthesizes the live production sample hash (#c1.4656766752.cka4.3619) cleanly', () => {
    const decoded = decodeShareHash('#c1.4656766752.cka4.3619');
    expect(decoded).not.toBeNull();
    const res = synthesizePersonalColor(decoded!);
    expect(res.coreColor.hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(isInSrgbGamut(res.coreColor.oklch)).toBe(true);
    expect(contrastRatio(res.cssTokens.personalColorInk, PAPER_BG_HEX)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('NaN / Infinity & Exhaustive 216-Profile Boundary Fuzzing', () => {
  it('guards clamp, normalizeHue, hexToRgb01, and encodeShareHash against NaN/Infinity', () => {
    expect(clamp(Number.NaN, 1, 7)).toBe(1);
    expect(clamp(Number.POSITIVE_INFINITY, -1, 1)).toBe(-1);
    expect(normalizeHue(Number.NaN)).toBe(0);
    expect(normalizeHue(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(hexToRgb01('not-a-hex')).toEqual([0, 0, 0]);
    expect(hexToRgb01('#FFF')).toEqual([0, 0, 0]);

    const encoded = encodeShareHash({
      tipi: [Number.NaN, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      ou: { warmCool: Number.NaN, activePassive: 0, lightHeavy: 0, softHard: 0 },
      evtCards: ['forest', 'clear_sky', 'tea_leaf', 'pebble'],
    });
    expect(encoded).not.toContain('NaN');
    expect(decodeShareHash(encoded)).not.toBeNull();
  });

  it('maintains all aesthetic, gamut, lightness-separation, and WCAG invariants across 216 extreme profiles', () => {
    const tipiPresets: readonly TipiAnswerTuple[] = [
      [1, 7, 1, 7, 1, 7, 1, 7, 1, 7], // all -1
      [7, 1, 7, 1, 7, 1, 7, 1, 7, 1], // all +1
      [4, 4, 4, 4, 4, 4, 4, 4, 4, 4], // all 0
      [1, 1, 7, 1, 7, 7, 7, 1, 7, 1], // deep calm introvert
      [7, 7, 4, 7, 7, 1, 1, 4, 1, 1], // intense dominant reactive
      [5, 2, 3, 6, 7, 3, 6, 5, 2, 1], // creative sensitive empath
    ];

    const ouPresets: readonly OuAxesInput[] = [
      { warmCool: -1, activePassive: -1, lightHeavy: -1, softHard: -1 },
      { warmCool: 1, activePassive: 1, lightHeavy: 1, softHard: 1 },
      { warmCool: -1, activePassive: 1, lightHeavy: 1, softHard: -1 },
      { warmCool: 1, activePassive: -1, lightHeavy: -1, softHard: 1 },
      { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 },
      { warmCool: 0.8, activePassive: 0.8, lightHeavy: -0.9, softHard: -0.9 },
    ];

    const evtClusters: readonly (readonly EvtCardId[])[] = [
      ['pomegranate', 'campfire', 'terracotta', 'driftwood'],
      ['sunflower', 'wheat', 'sprout', 'forest'],
      ['tea_leaf', 'shallow_lagoon', 'pebble', 'clear_sky'],
      ['deep_ocean', 'night_stars', 'lavender', 'plum_blossom'],
      ['pomegranate', 'shallow_lagoon', 'sunflower', 'night_stars'], // opposing cross
      [EVT_CATALOG[0].id, EVT_CATALOG[4].id, EVT_CATALOG[8].id, EVT_CATALOG[12].id],
    ];

    let count = 0;
    for (const tipi of tipiPresets) {
      for (const ou of ouPresets) {
        for (const evtCards of evtClusters) {
          const res = synthesizePersonalColor({ tipi, ou, evtCards });
          count += 1;

          expect(res.coreColor.hex).toMatch(/^#[0-9A-F]{6}$/);
          expect(Number.isFinite(res.coreColor.oklch.h)).toBe(true);
          expect(isInSrgbGamut(res.coreColor.oklch)).toBe(true);
          expect(isInSrgbGamut(res.contextPalette.focusColor.oklch)).toBe(true);
          expect(isInSrgbGamut(res.contextPalette.restColor.oklch)).toBe(true);

          // Distinct visual separation between Focus, Core, and Rest
          expect(res.contextPalette.focusColor.oklch.l).toBeLessThanOrEqual(
            res.coreColor.oklch.l - 0.059,
          );
          expect(res.contextPalette.restColor.oklch.l).toBeGreaterThanOrEqual(
            res.coreColor.oklch.l + 0.089,
          );

          // Strict WCAG AA ink contrast and single-hue monochrome token lock
          expect(contrastRatio(res.cssTokens.personalColorInk, PAPER_BG_HEX)).toBeGreaterThanOrEqual(4.5);
          expect(res.cssTokens.monochromeHueDeg).toBe(res.coreColor.oklch.h);
        }
      }
    }
    expect(count).toBe(216);
  });
});

describe('Production Deployment Hardening (Cloudflare Workers)', () => {
  const rootDir = decodeURIComponent(new URL('..', import.meta.url).pathname);
  const distDir = join(rootDir, 'dist');

  it('ships _headers with security & immutable asset caching and tightened CSP in dist/index.html', () => {
    const headersPath = join(distDir, '_headers');
    expect(existsSync(headersPath)).toBe(true);
    const headers = readFileSync(headersPath, 'utf8');
    expect(headers).toContain('X-Content-Type-Options: nosniff');
    expect(headers).toContain('X-Frame-Options: DENY');
    expect(headers).toContain('Referrer-Policy: no-referrer');
    expect(headers).toContain('immutable');

    const html = readFileSync(join(distDir, 'index.html'), 'utf8');
    expect(html).toContain("base-uri 'self'");
    expect(html).toContain("form-action 'none'");
    expect(html).toContain("object-src 'none'");
    expect(html).toContain("connect-src 'none'");
  });
});

describe('Distribution Balance & Psychometric Calibration Regressions', () => {
  function makeRng(seed: number) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randn(rng: () => number) {
    let u = 0;
    let v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function runMonteCarlo(mode: 'centered' | 'gosling', samples: number) {
    const rng = makeRng(20260401);
    const ids = EVT_CATALOG.map((c) => c.id);
    // Gosling, Rentfrow, & Swann (2003) TIPI population norms (N = 1,813)
    const gMeans = [4.44, 8 - 5.23, 5.4, 8 - 4.83, 5.38, 8 - 4.44, 5.23, 8 - 5.4, 4.83, 8 - 5.38];
    const gSds = [1.45, 1.11, 1.32, 1.42, 1.07, 1.45, 1.11, 1.32, 1.42, 1.07];
    const sectorCounts = new Array<number>(12).fill(0);
    const tierCounts = [0, 0, 0];
    const colorCounts = new Array<number>(36).fill(0);

    for (let i = 0; i < samples; i++) {
      const tipi = Array.from({ length: 10 }, (_, k) => {
        const mean = mode === 'centered' ? 4 : gMeans[k];
        const sd = mode === 'centered' ? 1.25 : gSds[k];
        return Math.round(clamp(mean + randn(rng) * sd, 1, 7));
      }) as unknown as TipiAnswerTuple;

      const ouSd = mode === 'centered' ? 0.45 : 0.48;
      const ou: OuAxesInput = {
        warmCool: clamp(randn(rng) * ouSd, -1, 1),
        activePassive: clamp(randn(rng) * ouSd, -1, 1),
        lightHeavy: clamp(randn(rng) * ouSd, -1, 1),
        softHard: clamp(randn(rng) * ouSd, -1, 1),
      };

      const pool = [...ids];
      const evtCards: EvtCardId[] = [];
      for (let c = 0; c < 4; c++) {
        evtCards.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
      }

      const { l, h } = synthesizePersonalColor({ tipi, ou, evtCards }).coreColor.oklch;
      const sec = Math.min(11, Math.floor(normalizeHue(h) / 30));
      const tier = l < 0.545 ? 0 : l >= 0.638 ? 2 : 1;
      sectorCounts[sec] += 1;
      tierCounts[tier] += 1;
      colorCounts[sec * 3 + tier] += 1;
    }

    const sectorPct = sectorCounts.map((c) => (c / samples) * 100);
    const tierPct = tierCounts.map((c) => (c / samples) * 100);
    const colorPct = colorCounts.map((c) => (c / samples) * 100);
    return {
      sectorPct,
      tierPct,
      maxMinSector: Math.max(...sectorPct) / Math.min(...sectorPct),
      maxMinColor36: Math.max(...colorPct) / Math.min(...colorPct),
    };
  }

  it('prevents Balanced tier collapse and Blue point-attractor skew on centered realistic users', () => {
    const stats = runMonteCarlo('centered', 20000);
    // Natural ~20/60/20 bell distribution across Deep / Balanced / Luminous
    expect(stats.tierPct[0]).toBeGreaterThanOrEqual(16);
    expect(stats.tierPct[1]).toBeGreaterThanOrEqual(50);
    expect(stats.tierPct[1]).toBeLessThanOrEqual(68);
    expect(stats.tierPct[2]).toBeGreaterThanOrEqual(15);

    // Every 30° hue family remains healthy around 8.33%
    for (const pct of stats.sectorPct) {
      expect(pct).toBeGreaterThanOrEqual(6.0);
      expect(pct).toBeLessThanOrEqual(11.5);
    }
    expect(stats.maxMinSector).toBeLessThan(1.7);
    expect(stats.maxMinColor36).toBeLessThan(7.0);
  });

  it('preserves Deep tier viability and bounded 36-color ratio under Gosling (2003) population norms', () => {
    const stats = runMonteCarlo('gosling', 20000);
    expect(stats.tierPct[0]).toBeGreaterThanOrEqual(8.0);
    expect(stats.maxMinSector).toBeLessThan(1.8);
    expect(stats.maxMinColor36).toBeLessThan(10.0);
  });

  it('maps the heavy/hard live sample (#c1.4656766752.cka4.3619) to Deep and neutral input to exact Balanced center', () => {
    const decoded = decodeShareHash('#c1.4656766752.cka4.3619')!;
    const sampleRes = synthesizePersonalColor(decoded);
    expect(sampleRes.coreColor.oklch.l).toBeLessThan(0.545);
    expect(sampleRes.coreColor.nameVi).toBe('Rêu Đá Đêm Sương');

    const neutralRes = synthesizePersonalColor({
      tipi: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      ou: { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 },
      evtCards: [],
    });
    expect(neutralRes.coreColor.oklch.l).toBeCloseTo(0.59, 3);
    expect(neutralRes.coreColor.oklch.h).toBeCloseTo(220, 3);
  });

  it('clamps the thumb-following slider label strictly inside track horizontal bounds', () => {
    // Desktop 660px container, padX 16 => track [16..644], label 100px
    expect(computeBoundedSliderLabelX(660, 16, 0, 100)).toBe(16);
    expect(computeBoundedSliderLabelX(660, 16, 0.5, 100)).toBe(280);
    expect(computeBoundedSliderLabelX(660, 16, 1, 100)).toBe(544);

    // Narrow mobile 292px container, long label 165px => track [16..276]
    expect(computeBoundedSliderLabelX(292, 16, 0, 165)).toBe(16);
    expect(computeBoundedSliderLabelX(292, 16, 1, 165)).toBe(111);
    expect(computeBoundedSliderLabelX(292, 16, 1, 165) + 165).toBeLessThanOrEqual(276);

    // Ultra-narrow fallback when label exceeds track width (never overflows container)
    expect(computeBoundedSliderLabelX(150, 16, 0, 140)).toBe(0);
    expect(computeBoundedSliderLabelX(150, 16, 1, 140)).toBe(10);
  });

  it('clamps mobile ripple tap origins inside safe [12%..88%] x [15%..85%] bounds while keeping desktop exact', () => {
    // Mobile 390x844: bottom-right tap near browser bar gets pulled into safe zone
    const mobBottom = clampRippleOrigin({ x: 380, y: 830 }, 390, 844);
    expect(mobBottom.x).toBeCloseTo(390 * 0.88, 3);
    expect(mobBottom.y).toBeCloseTo(844 * 0.85, 3);

    // Mobile top-left extreme
    const mobTop = clampRippleOrigin({ x: 5, y: 10 }, 390, 844);
    expect(mobTop.x).toBeCloseTo(390 * 0.12, 3);
    expect(mobTop.y).toBeCloseTo(844 * 0.15, 3);

    // Desktop 1440x900 preserves exact pointer coordinates inside viewport
    const desk = clampRippleOrigin({ x: 1120, y: 810 }, 1440, 900);
    expect(desk).toEqual({ x: 1120, y: 810 });

    // Null / NaN fallback safely centers at (50%, 35%)
    const fallback = clampRippleOrigin({ x: Number.NaN, y: Number.POSITIVE_INFINITY }, 390, 844);
    expect(fallback.x).toBeCloseTo(390 * 0.5, 3);
    expect(fallback.y).toBeCloseTo(844 * 0.35, 3);
  });
});
