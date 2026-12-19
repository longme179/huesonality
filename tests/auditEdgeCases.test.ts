import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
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
