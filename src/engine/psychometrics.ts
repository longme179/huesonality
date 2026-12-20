import { EVT_BY_ID } from './evtCatalog';
import { clamp, normalizeHue } from './oklch';
import type {
  AssessmentInput,
  BigFiveProfile,
  BrightnessSaturationSolution,
  EvtCardId,
  OuAxesInput,
  PadCoordinates,
  PsychometricBreakdown,
  TipiAnswerTuple,
} from './types';

/**
 * Valdez & Mehrabian (1994), Journal of Experimental Psychology: General.
 * Standardized linear regression matrix mapping [Brightness, Saturation] -> [Pleasure, Arousal, Dominance]:
 *   Pleasure  = +0.69*B + 0.22*S
 *   Arousal   = -0.31*B + 0.60*S
 *   Dominance = -0.76*B + 0.32*S
 */
export const VALDEZ_MEHRABIAN_M: readonly [
  readonly [number, number],
  readonly [number, number],
  readonly [number, number],
] = [
  [0.69, 0.22],
  [-0.31, 0.6],
  [-0.76, 0.32],
] as const;

/** Compute exact 2x3 Moore–Penrose pseudoinverse (M^T M)^(-1) M^T for Valdez & Mehrabian (1994). */
function buildValdezPseudoinverse(): readonly [
  readonly [number, number, number],
  readonly [number, number, number],
] {
  let a = 0; // (M^T M)_00
  let b = 0; // (M^T M)_01 = (M^T M)_10
  let d = 0; // (M^T M)_11

  for (const [m0, m1] of VALDEZ_MEHRABIAN_M) {
    a += m0 * m0;
    b += m0 * m1;
    d += m1 * m1;
  }

  const det = a * d - b * b;
  const inv00 = d / det;
  const inv01 = -b / det;
  const inv11 = a / det;

  const rowB: [number, number, number] = [0, 0, 0];
  const rowS: [number, number, number] = [0, 0, 0];

  for (let col = 0; col < 3; col++) {
    const [m0, m1] = VALDEZ_MEHRABIAN_M[col];
    rowB[col] = inv00 * m0 + inv01 * m1;
    rowS[col] = inv01 * m0 + inv11 * m1;
  }

  return [rowB, rowS] as const;
}

export const VALDEZ_MEHRABIAN_PSEUDOINVERSE = buildValdezPseudoinverse();

/**
 * Score TIPI (Gosling, Rentfrow, & Swann, 2003, Journal of Research in Personality).
 * Items are 1-based [1..10] rated 1..7; reverse-scored items are 2, 4, 6, 8, 10 (indices 1, 3, 5, 7, 9).
 */
export function scoreTipi(answers: TipiAnswerTuple): {
  raw: PsychometricBreakdown['bigFiveRaw'];
  normalized: BigFiveProfile;
} {
  if (answers.length !== 10) {
    throw new Error(`TIPI requires exactly 10 ratings, received ${answers.length}`);
  }
  const safe = answers.map((val, idx) => {
    if (!Number.isFinite(val)) {
      throw new Error(`TIPI item ${idx + 1} must be a finite number`);
    }
    return clamp(val, 1, 7);
  });

  const rev = (x: number) => 8 - x;
  const raw = {
    extraversion: (safe[0] + rev(safe[5])) / 2,
    agreeableness: (safe[6] + rev(safe[1])) / 2,
    conscientiousness: (safe[2] + rev(safe[7])) / 2,
    emotionalStability: (safe[8] + rev(safe[3])) / 2,
    openness: (safe[4] + rev(safe[9])) / 2,
  };

  const toUnit = (r: number) => (r - 4) / 3;
  const normalized: BigFiveProfile = {
    openness: toUnit(raw.openness),
    conscientiousness: toUnit(raw.conscientiousness),
    extraversion: toUnit(raw.extraversion),
    agreeableness: toUnit(raw.agreeableness),
    emotionalStability: toUnit(raw.emotionalStability),
  };

  return { raw, normalized };
}

/**
 * Map Big Five traits to baseline PAD temperament (Mehrabian, 1996, Australian Journal of Psychology
 * & Current Psychology) and blend 60/40 with current perceptual state from Ou et al. (2004).
 *
 * IMPORTANT sign note: The 5th factor is Emotional Stability (higher = calmer, more emotionally stable),
 * matching both TIPI and Mehrabian's original equations (+0.19*ES for Pleasure, -0.57*ES for Arousal).
 */
export function computeTargetPad(
  bigFive: BigFiveProfile,
  ou: OuAxesInput,
): {
  traitPad: PadCoordinates;
  statePad: PadCoordinates;
  targetPad: PadCoordinates;
} {
  const { openness: o, conscientiousness: c, extraversion: e, agreeableness: a, emotionalStability: es } = bigFive;

  const traitPad: PadCoordinates = {
    pleasure: clamp(0.21 * e + 0.59 * a + 0.19 * es, -1, 1),
    arousal: clamp(0.15 * o + 0.3 * a - 0.57 * es, -1, 1),
    dominance: clamp(0.25 * o + 0.17 * c + 0.6 * e - 0.32 * a, -1, 1),
  };

  const warmCool = clamp(ou.warmCool, -1, 1);
  const activePassive = clamp(ou.activePassive, -1, 1);
  const lightHeavy = clamp(ou.lightHeavy, -1, 1);
  const softHard = clamp(ou.softHard, -1, 1);

  // Ou et al. (2004) orthogonal factors:
  // Colour Weight (lightHeavy + softHard) -> Pleasure/Lightness & Dominance
  // Colour Activity (activePassive) -> Arousal; Colour Heat (warmCool) -> Hue (+ gentle warm arousal)
  // Keeping warmCool out of statePad.pleasure avoids penalizing cool-tone preferences (Palmer & Schloss, 2010).
  const statePad: PadCoordinates = {
    pleasure: clamp(0.5 * lightHeavy + 0.5 * softHard, -1, 1),
    arousal: clamp(0.85 * activePassive + 0.15 * warmCool, -1, 1),
    dominance: clamp(-0.55 * lightHeavy - 0.45 * softHard, -1, 1),
  };

  const targetPad: PadCoordinates = {
    pleasure: clamp(0.6 * traitPad.pleasure + 0.4 * statePad.pleasure, -1, 1),
    arousal: clamp(0.6 * traitPad.arousal + 0.4 * statePad.arousal, -1, 1),
    dominance: clamp(0.6 * traitPad.dominance + 0.4 * statePad.dominance, -1, 1),
  };

  return { traitPad, statePad, targetPad };
}

/**
 * Invert Valdez & Mehrabian (1994) via exact least-squares pseudoinverse to recover
 * normalized Brightness and Saturation factors in [-1, +1].
 */
export function solveBrightnessSaturation(pad: PadCoordinates): BrightnessSaturationSolution {
  const [rowB, rowS] = VALDEZ_MEHRABIAN_PSEUDOINVERSE;
  const rawBrightness = rowB[0] * pad.pleasure + rowB[1] * pad.arousal + rowB[2] * pad.dominance;
  const rawSaturation = rowS[0] * pad.pleasure + rowS[1] * pad.arousal + rowS[2] * pad.dominance;

  // Compensate variance attenuation from 60/40 trait-state blending + 3D->2D projection
  return {
    rawBrightness,
    rawSaturation,
    brightness: Math.tanh(rawBrightness / 0.62),
    saturation: Math.tanh(rawSaturation / 1.1),
  };
}

function degToUnitVec(deg: number): [number, number] {
  const rad = (normalizeHue(deg) * Math.PI) / 180;
  return [Math.cos(rad), Math.sin(rad)];
}

function pos(x: number): number {
  return Math.max(0, x);
}

/**
 * Synthesize Hue angle [0, 360) via circular vector weighting across 3 empirical sources:
 *   - Ecological Valence Theory (Palmer & Schloss, 2010) — selected monochrome doodles (0.52)
 *   - Universal Color–Emotion Clusters (Jonauskaite et al., 2020, r = 0.88 across 30 nations) (0.28)
 *   - Hemisphere-gated Cross-Cultural Warm–Cool Axis (Ou et al., 2004: CIELAB 50°/230° ≈ OKLCH 44°/224°)
 */
export function synthesizeHue(
  ou: OuAxesInput,
  targetPad: PadCoordinates,
  bigFive: BigFiveProfile,
  evtCards: readonly EvtCardId[],
): {
  hueDeg: number;
  hueBreakdown: PsychometricBreakdown['hueBreakdown'];
} {
  // 1. EVT mean vector (un-normalized average preserves coherence strength)
  let evtX = 0;
  let evtY = 0;
  let validCount = 0;
  const seen = new Set<EvtCardId>();

  for (const id of evtCards) {
    if (seen.has(id)) continue;
    const meta = EVT_BY_ID[id];
    if (!meta) continue;
    seen.add(id);
    const [cx, sy] = degToUnitVec(meta.hueDeg);
    evtX += cx;
    evtY += sy;
    validCount += 1;
  }

  if (validCount > 0) {
    evtX /= validCount;
    evtY /= validCount;
  }
  const evtMag = Math.hypot(evtX, evtY);
  const evtDeg = evtMag > 1e-6 ? normalizeHue((Math.atan2(evtY, evtX) * 180) / Math.PI) : null;

  // 2. Jonauskaite et al. (2020) universal emotion-hue profile (full chromatic coverage)
  const { pleasure: p, arousal: a, dominance: d } = targetPad;
  const {
    openness: o,
    conscientiousness: c,
    extraversion: e,
    agreeableness: ag,
    emotionalStability: es,
  } = bigFive;

  const emotionAnchors: readonly [number, number][] = [
    // Passion / Energy -> warm coral-red
    [28, pos(a) * (0.45 + 0.55 * pos(d)) + 0.25 * pos(e)],
    // Warmth / Enthusiasm / Amusement -> amber-orange
    [60, 0.35 * pos(e) + 0.3 * pos(p) + 0.2 * pos(a)],
    // Joy / Optimism -> sunflower yellow
    [96, pos(p) * (0.45 + 0.45 * pos(a)) + 0.25 * pos(e)],
    // Calm / Nature / Contentment -> leaf green
    [146, pos(p) * (0.35 + 0.35 * pos(-a)) + 0.3 * pos(c) + 0.25 * pos(es)],
    // Relief / Clarity / Peace -> aqua-turquoise
    [198, pos(p) * (0.4 + 0.4 * pos(-a)) + 0.35 * pos(es)],
    // Wonder / Contemplation / Trust -> deep cobalt-blue
    [252, 0.45 * pos(-e) + 0.35 * pos(o) + 0.3 * pos(-a)],
    // Pride / Aesthetic empowerment -> lavender-purple
    [308, 0.32 * pos(o) + 0.25 * pos(d) + 0.15 * pos(p)],
    // Love / Tenderness / Empathy -> soft rose-pink
    [346, 0.5 * pos(ag) + 0.3 * pos(-d) + 0.2 * pos(p)],
    // Tension / High-arousal intensity -> crimson
    [14, 0.8 * pos(-p) * pos(a)],
    // Nostalgia / Quiet melancholy -> twilight indigo-violet
    [276, 0.65 * pos(-p) * pos(-a) + 0.25 * pos(-es)],
  ];

  let jonX = 0;
  let jonY = 0;
  for (const [deg, weight] of emotionAnchors) {
    const [cx, sy] = degToUnitVec(deg);
    jonX += cx * weight;
    jonY += sy * weight;
  }
  const jonMag = Math.hypot(jonX, jonY);
  // Scale by actual emotional intensity (0..1) so neutral inputs do not inject an artificial hue pull
  const jonStrength = Math.min(1, jonMag);
  const jonVecX = jonMag > 1e-6 ? (jonX / jonMag) * jonStrength : 0;
  const jonVecY = jonMag > 1e-6 ? (jonY / jonMag) * jonStrength : 0;
  const jonauskaiteDeg =
    jonMag > 1e-6 ? normalizeHue((Math.atan2(jonY, jonX) * 180) / Math.PI) : 220;

  // 3. Hemisphere-gated Ou et al. (2004) Warm-Cool cosine modulation:
  // CIELAB h_ab = 50°/230° maps to OKLCH ~44°/224°. Same hemisphere gets gentle polish (0.06);
  // opposing hemisphere gets smooth cross-hemisphere steering (up to 0.16) to avoid point-attractor collapse.
  const OU_WARM_POLE_OKLCH = 44;
  const OU_COOL_POLE_OKLCH = 224;
  const baseX = 0.52 * evtX + 0.28 * jonVecX;
  const baseY = 0.52 * evtY + 0.28 * jonVecY;
  const baseMag = Math.hypot(baseX, baseY);
  const baseHue =
    baseMag > 1e-6 ? normalizeHue((Math.atan2(baseY, baseX) * 180) / Math.PI) : 220;

  const warmCool = clamp(ou.warmCool, -1, 1);
  const baseWarmth = Math.cos(((baseHue - OU_WARM_POLE_OKLCH) * Math.PI) / 180);
  const ouWeight =
    warmCool * baseWarmth >= 0
      ? 0.06
      : 0.06 + 0.1 * Math.min(1, Math.abs(baseWarmth) + 0.25);

  const [warmCos, warmSin] = degToUnitVec(OU_WARM_POLE_OKLCH);
  const vx = baseX + ouWeight * warmCool * warmCos;
  const vy = baseY + ouWeight * warmCool * warmSin;
  const ouWarmCoolDeg = warmCool >= 0 ? OU_WARM_POLE_OKLCH : OU_COOL_POLE_OKLCH;

  // Deterministic fallback to 220° (universal cross-cultural blue baseline) if vectors cancel exactly
  const hueDeg =
    Math.hypot(vx, vy) > 1e-6
      ? normalizeHue((Math.atan2(vy, vx) * 180) / Math.PI)
      : 220;

  return {
    hueDeg,
    hueBreakdown: {
      evtDeg,
      jonauskaiteDeg,
      ouWarmCoolDeg,
    },
  };
}

/** Run Layers 1 & 2 end-to-end without synthesizing final sRGB colors. */
export function runPsychometricMapping(input: AssessmentInput): PsychometricBreakdown {
  const { raw, normalized } = scoreTipi(input.tipi);
  const { traitPad, statePad, targetPad } = computeTargetPad(normalized, input.ou);
  const brightnessSaturation = solveBrightnessSaturation(targetPad);
  const { hueDeg, hueBreakdown } = synthesizeHue(input.ou, targetPad, normalized, input.evtCards);

  return {
    bigFiveRaw: raw,
    bigFive: normalized,
    traitPad,
    statePad,
    targetPad,
    brightnessSaturation,
    hueDeg,
    hueBreakdown,
  };
}
