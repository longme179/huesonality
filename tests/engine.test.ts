import { describe, expect, it } from 'vitest';
import { synthesizePersonalColor } from '../src/engine/colorSynthesizer';
import { EVT_CATALOG, EVT_DISPLAY_ORDER } from '../src/engine/evtCatalog';
import {
  PAPER_BG_HEX,
  contrastRatio,
  hexToRgb01,
  isInSrgbGamut,
  oklchToHex,
} from '../src/engine/oklch';
import {
  VALDEZ_MEHRABIAN_M,
  VALDEZ_MEHRABIAN_PSEUDOINVERSE,
  computeTargetPad,
  scoreTipi,
  solveBrightnessSaturation,
  synthesizeHue,
} from '../src/engine/psychometrics';
import type { AssessmentInput, EvtCardId, TipiAnswerTuple } from '../src/engine/types';

describe('EVT Catalog integrity', () => {
  it('contains 16 unique monochrome cards and matching non-rainbow display order', () => {
    expect(EVT_CATALOG).toHaveLength(16);
    expect(EVT_DISPLAY_ORDER).toHaveLength(16);
    expect(new Set(EVT_DISPLAY_ORDER).size).toBe(16);
  });
});

describe('TIPI Scoring (Gosling et al., 2003)', () => {
  it('reverse-scores items 2, 4, 6, 8, 10 accurately', () => {
    // Max all 5 traits: odd items = 7, even items (reverse) = 1
    const maxAll: TipiAnswerTuple = [7, 1, 7, 1, 7, 1, 7, 1, 7, 1];
    const maxRes = scoreTipi(maxAll);
    expect(maxRes.normalized).toEqual({
      openness: 1,
      conscientiousness: 1,
      extraversion: 1,
      agreeableness: 1,
      emotionalStability: 1,
    });

    // Min all 5 traits: odd items = 1, even items (reverse) = 7
    const minAll: TipiAnswerTuple = [1, 7, 1, 7, 1, 7, 1, 7, 1, 7];
    const minRes = scoreTipi(minAll);
    expect(minRes.normalized).toEqual({
      openness: -1,
      conscientiousness: -1,
      extraversion: -1,
      agreeableness: -1,
      emotionalStability: -1,
    });

    // Neutral all 4s -> 0
    const neutral: TipiAnswerTuple = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4];
    expect(scoreTipi(neutral).normalized).toEqual({
      openness: 0,
      conscientiousness: 0,
      extraversion: 0,
      agreeableness: 0,
      emotionalStability: 0,
    });
  });

  it('keeps Emotional Stability sign faithful to Mehrabian (1996)', () => {
    const neutralOu = { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 };
    const calm = computeTargetPad(
      { openness: 0, conscientiousness: 0, extraversion: 0, agreeableness: 0, emotionalStability: 1 },
      neutralOu,
    );
    const anxious = computeTargetPad(
      { openness: 0, conscientiousness: 0, extraversion: 0, agreeableness: 0, emotionalStability: -1 },
      neutralOu,
    );

    // Higher Emotional Stability => higher Pleasure (+0.19) and lower Arousal (-0.57)
    expect(calm.traitPad.pleasure).toBeGreaterThan(anxious.traitPad.pleasure);
    expect(calm.traitPad.arousal).toBeLessThan(anxious.traitPad.arousal);
  });
});

describe('Valdez & Mehrabian (1994) Least-Squares Inverse', () => {
  it('satisfies M^+ * M = I_2 to numerical precision', () => {
    const [rowB, rowS] = VALDEZ_MEHRABIAN_PSEUDOINVERSE;
    let i00 = 0;
    let i01 = 0;
    let i10 = 0;
    let i11 = 0;
    for (let k = 0; k < 3; k++) {
      i00 += rowB[k] * VALDEZ_MEHRABIAN_M[k][0];
      i01 += rowB[k] * VALDEZ_MEHRABIAN_M[k][1];
      i10 += rowS[k] * VALDEZ_MEHRABIAN_M[k][0];
      i11 += rowS[k] * VALDEZ_MEHRABIAN_M[k][1];
    }
    expect(i00).toBeCloseTo(1, 10);
    expect(i01).toBeCloseTo(0, 10);
    expect(i10).toBeCloseTo(0, 10);
    expect(i11).toBeCloseTo(1, 10);
  });

  it('recovers exact (B, S) from synthetic noise-free PAD vectors', () => {
    const targetB = 0.45;
    const targetS = -0.3;
    const pad = {
      pleasure: 0.69 * targetB + 0.22 * targetS,
      arousal: -0.31 * targetB + 0.6 * targetS,
      dominance: -0.76 * targetB + 0.32 * targetS,
    };
    const sol = solveBrightnessSaturation(pad);
    expect(sol.rawBrightness).toBeCloseTo(targetB, 10);
    expect(sol.rawSaturation).toBeCloseTo(targetS, 10);
  });
});

describe('Circular Hue Synthesis & Edge Cases', () => {
  it('averages hues across 0°/360° boundary without flipping to 180°', () => {
    const res = synthesizeHue(
      { warmCool: 0.2, activePassive: 0, lightHeavy: 0, softHard: 0 },
      { pleasure: 0.2, arousal: 0.2, dominance: 0 },
      { openness: 0, conscientiousness: 0, extraversion: 0, agreeableness: 0.3, emotionalStability: 0 },
      ['plum_blossom', 'pomegranate'], // 344° and 16° -> circular mean is 0°!
    );
    expect(res.hueBreakdown.evtDeg).not.toBeNull();
    const evt = res.hueBreakdown.evtDeg!;
    const distFromZero = Math.min(evt, 360 - evt);
    expect(distFromZero).toBeLessThan(1);
  });

  it('never produces NaN even when EVT cards cancel diametrically and inputs are zero', () => {
    const res = synthesizeHue(
      { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 },
      { pleasure: 0, arousal: 0, dominance: 0 },
      { openness: 0, conscientiousness: 0, extraversion: 0, agreeableness: 0, emotionalStability: 0 },
      ['campfire', 'clear_sky'], // ~42° vs ~234°
    );
    expect(Number.isFinite(res.hueDeg)).toBe(true);
    expect(res.hueDeg).toBeGreaterThanOrEqual(0);
    expect(res.hueDeg).toBeLessThan(360);
  });
});

describe('Full Synthesis Boundary & Aesthetic Calibration Tests', () => {
  const profiles: Record<string, AssessmentInput> = {
    extremeIntrovertCalm: {
      tipi: [1, 2, 6, 1, 6, 7, 6, 2, 7, 2],
      ou: { warmCool: -0.8, activePassive: -0.9, lightHeavy: -0.6, softHard: 0.6 },
      evtCards: ['deep_ocean', 'forest', 'night_stars', 'pebble'],
    },
    extremeExtravertEnergetic: {
      tipi: [7, 2, 5, 2, 7, 1, 6, 3, 6, 1],
      ou: { warmCool: 0.9, activePassive: 0.95, lightHeavy: 0.7, softHard: 0.2 },
      evtCards: ['sunflower', 'campfire', 'pomegranate', 'wheat'],
    },
    highAnxietyLowStability: {
      tipi: [2, 5, 3, 7, 5, 6, 4, 5, 1, 3],
      ou: { warmCool: -0.3, activePassive: 0.6, lightHeavy: -0.5, softHard: -0.6 },
      evtCards: ['night_stars', 'lavender', 'pebble', 'driftwood'],
    },
    highStabilityWarmSoft: {
      tipi: [5, 1, 6, 1, 5, 3, 7, 2, 7, 3],
      ou: { warmCool: 0.7, activePassive: -0.4, lightHeavy: 0.8, softHard: 0.9 },
      evtCards: ['plum_blossom', 'wheat', 'sprout', 'tea_leaf'],
    },
    allNeutralOpposingCards: {
      tipi: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      ou: { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 },
      evtCards: ['campfire', 'clear_sky', 'forest', 'plum_blossom'],
    },
    highDominanceHardHeavy: {
      tipi: [7, 7, 7, 2, 7, 1, 1, 1, 6, 1],
      ou: { warmCool: 0.4, activePassive: 0.8, lightHeavy: -1, softHard: -1 },
      evtCards: ['pomegranate', 'terracotta', 'driftwood', 'campfire'],
    },
  };

  it('produces valid sRGB, non-muddy, non-neon colors with WCAG >= 4.5:1 accent ink for every extreme profile', () => {
    for (const [label, input] of Object.entries(profiles)) {
      const result = synthesizePersonalColor(input);

      // Core color aesthetic bounds
      expect(result.coreColor.hex, `${label} hex`).toMatch(/^#[0-9A-F]{6}$/);
      expect(isInSrgbGamut(result.coreColor.oklch), `${label} sRGB gamut`).toBe(true);
      expect(result.coreColor.oklch.l, `${label} lightness`).toBeGreaterThanOrEqual(0.43);
      expect(result.coreColor.oklch.l, `${label} lightness`).toBeLessThanOrEqual(0.74);
      expect(result.coreColor.oklch.c, `${label} non-muddy chroma`).toBeGreaterThanOrEqual(0.06);
      expect(result.coreColor.oklch.c, `${label} non-neon chroma`).toBeLessThanOrEqual(0.195);

      // Context palette separation: Rest is lighter and softer than Focus
      const { focusColor, restColor } = result.contextPalette;
      expect(restColor.oklch.l, `${label} rest lighter than focus`).toBeGreaterThan(focusColor.oklch.l);
      expect(restColor.oklch.c, `${label} rest softer than core`).toBeLessThanOrEqual(result.coreColor.oklch.c);
      expect(isInSrgbGamut(focusColor.oklch), `${label} focus gamut`).toBe(true);
      expect(isInSrgbGamut(restColor.oklch), `${label} rest gamut`).toBe(true);

      // Accessible UI ink on #FDFDFB paper must always hit WCAG AA (>= 4.5:1)
      const inkContrast = contrastRatio(result.cssTokens.personalColorInk, PAPER_BG_HEX);
      expect(inkContrast, `${label} ink contrast`).toBeGreaterThanOrEqual(4.5);

      // Strict single-hue monochrome ramp for revealed scenes & shockwave ripple
      expect(result.cssTokens.monochromeHueDeg).toBe(result.coreColor.oklch.h);
      expect(result.cssTokens.tonePaperWash).toMatch(/^#[0-9A-F]{6}$/);
      expect(result.cssTokens.toneMist).toMatch(/^#[0-9A-F]{6}$/);
      expect(result.cssTokens.toneLight).toMatch(/^#[0-9A-F]{6}$/);
      expect(result.cssTokens.toneDeep).toMatch(/^#[0-9A-F]{6}$/);
      expect(hexToRgb01(result.cssTokens.toneDeep).every((v) => v >= 0 && v <= 1)).toBe(true);
      expect(contrastRatio(result.cssTokens.toneDeep, result.cssTokens.tonePaperWash)).toBeGreaterThan(4.5);
      expect(contrastRatio(result.cssTokens.toneMist, result.cssTokens.tonePaperWash)).toBeLessThan(1.5);

      // Citations & naming populated
      expect(result.coreColor.nameVi.length).toBeGreaterThan(3);
      expect(result.citations.length).toBe(5);
    }
  });

  it('produces distinct psychological hues and lightness across contrasting personas', () => {
    const intro = synthesizePersonalColor(profiles.extremeIntrovertCalm);
    const extra = synthesizePersonalColor(profiles.extremeExtravertEnergetic);

    // Introvert cool-calm vs Extravert warm-energetic should differ sharply in hue and saturation
    const hueDiff = Math.abs(intro.coreColor.oklch.h - extra.coreColor.oklch.h);
    const circularDiff = Math.min(hueDiff, 360 - hueDiff);
    expect(circularDiff).toBeGreaterThan(90);
    expect(extra.coreColor.oklch.c).toBeGreaterThan(intro.coreColor.oklch.c);
  });

  it('maintains WCAG AA ink contrast across all 16 single-card bright yellow/green hues', () => {
    for (const card of EVT_CATALOG) {
      const res = synthesizePersonalColor({
        tipi: [6, 1, 5, 1, 6, 2, 7, 3, 7, 2],
        ou: { warmCool: 0.6, activePassive: 0.3, lightHeavy: 1, softHard: 1 },
        evtCards: [card.id as EvtCardId],
      });
      const ratio = contrastRatio(res.cssTokens.personalColorInk, PAPER_BG_HEX);
      expect(ratio, `card=${card.id} hex=${res.cssTokens.personalColorInk}`).toBeGreaterThanOrEqual(4.5);
      expect(oklchToHex(res.coreColor.oklch)).toBe(res.coreColor.hex);
    }
  });
});
