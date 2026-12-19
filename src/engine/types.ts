export type TipiAnswerTuple = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export type EvtCardId =
  | 'pomegranate'
  | 'campfire'
  | 'terracotta'
  | 'driftwood'
  | 'sunflower'
  | 'wheat'
  | 'sprout'
  | 'forest'
  | 'tea_leaf'
  | 'shallow_lagoon'
  | 'pebble'
  | 'clear_sky'
  | 'deep_ocean'
  | 'night_stars'
  | 'lavender'
  | 'plum_blossom';

export interface EvtCardMeta {
  readonly id: EvtCardId;
  readonly labelVi: string;
  readonly cueVi: string;
  /** Ecological anchor hue in OKLCH degrees [0, 360). */
  readonly hueDeg: number;
  /** Subtle OKLCH lightness nudge for grounded/airy motifs. */
  readonly lightnessBias?: number;
  /** Subtle OKLCH chroma nudge for mineral/vivid motifs. */
  readonly chromaBias?: number;
}

export interface OuAxesInput {
  /** -1 = Cool (Mát lạnh) ... +1 = Warm (Ấm áp) */
  readonly warmCool: number;
  /** -1 = Passive (Tĩnh lặng) ... +1 = Active (Năng động) */
  readonly activePassive: number;
  /** -1 = Heavy (Trầm nặng) ... +1 = Light (Nhẹ bẫng) */
  readonly lightHeavy: number;
  /** -1 = Hard (Cứng cáp) ... +1 = Soft (Mềm mại) */
  readonly softHard: number;
}

export interface AssessmentInput {
  /** 10 TIPI ratings in [1, 7]; items 2, 4, 6, 8, 10 (1-based) are reverse-scored. */
  readonly tipi: TipiAnswerTuple;
  /** 4 semantic differential sliders from Ou et al. (2004) in [-1, +1]. */
  readonly ou: OuAxesInput;
  /** 1 to 6 selected monochrome EVT cards (standard flow picks 4). */
  readonly evtCards: readonly EvtCardId[];
}

export interface BigFiveProfile {
  /** Openness to Experience (Cởi mở trải nghiệm), [-1, +1] */
  readonly openness: number;
  /** Conscientiousness (Tận tâm / Kỷ luật), [-1, +1] */
  readonly conscientiousness: number;
  /** Extraversion (Hướng ngoại), [-1, +1] */
  readonly extraversion: number;
  /** Agreeableness (Hòa đồng / Đồng cảm), [-1, +1] */
  readonly agreeableness: number;
  /** Emotional Stability (Ổn định cảm xúc — inverse of Neuroticism), [-1, +1] */
  readonly emotionalStability: number;
}

export interface PadCoordinates {
  /** Pleasure / Valence, [-1, +1] */
  readonly pleasure: number;
  /** Arousal / Activation, [-1, +1] */
  readonly arousal: number;
  /** Dominance / Control, [-1, +1] */
  readonly dominance: number;
}

export interface BrightnessSaturationSolution {
  /** Unbounded least-squares brightness before tanh squashing. */
  readonly rawBrightness: number;
  /** Unbounded least-squares saturation before tanh squashing. */
  readonly rawSaturation: number;
  /** Smoothly bounded brightness factor in [-1, +1]. */
  readonly brightness: number;
  /** Smoothly bounded saturation factor in [-1, +1]. */
  readonly saturation: number;
}

export interface OklchColor {
  /** Perceptual lightness in [0, 1]. */
  readonly l: number;
  /** Chroma (colorfulness) >= 0. */
  readonly c: number;
  /** Hue angle in degrees [0, 360). */
  readonly h: number;
}

export interface ColorSwatch {
  readonly role: 'core' | 'focus' | 'rest';
  readonly roleLabelVi: string;
  readonly nameVi: string;
  readonly taglineVi: string;
  readonly hex: string;
  readonly oklch: OklchColor;
  readonly oklchCss: string;
  readonly contrastOnPaper: number;
}

export interface CssThemeTokens {
  /** Exact core Hue angle [0, 360) shared strictly by all monochrome scene & ripple tokens. */
  readonly monochromeHueDeg: number;
  /** True core personal color HEX for swatches and accents. */
  readonly personalColor: string;
  /** WCAG AA (>= 4.5:1) legible ink on #FDFDFB paper sharing the core hue. */
  readonly personalColorInk: string;
  /** Translucent tint for RoughNotation highlights and radar fills. */
  readonly personalColorSoft: string;
  /** Whisper-soft paper tint (L≈97.5%) sharing exact core Hue. */
  readonly tonePaperWash: string;
  /** Distant mist / watercolor wash (L≈92.5%) sharing exact core Hue. */
  readonly toneMist: string;
  /** Mid-background botanical / hatch shade (L≈83%) sharing exact core Hue. */
  readonly toneLight: string;
  /** Foreground deep silhouette / line-art shade (L≈38%) sharing exact core Hue. */
  readonly toneDeep: string;
  /** Translucent dot-grid ink sharing exact core Hue. */
  readonly personalColorDot: string;
}

export interface CitationNote {
  readonly id: string;
  readonly study: string;
  readonly roleVi: string;
  readonly insightVi: string;
}

export interface PsychometricBreakdown {
  readonly bigFiveRaw: {
    readonly openness: number;
    readonly conscientiousness: number;
    readonly extraversion: number;
    readonly agreeableness: number;
    readonly emotionalStability: number;
  };
  readonly bigFive: BigFiveProfile;
  readonly traitPad: PadCoordinates;
  readonly statePad: PadCoordinates;
  readonly targetPad: PadCoordinates;
  readonly brightnessSaturation: BrightnessSaturationSolution;
  readonly hueDeg: number;
  readonly hueBreakdown: {
    readonly evtDeg: number | null;
    readonly jonauskaiteDeg: number;
    readonly ouWarmCoolDeg: number;
  };
}

export interface PersonalColorResult {
  readonly coreColor: ColorSwatch;
  readonly contextPalette: {
    readonly focusColor: ColorSwatch;
    readonly restColor: ColorSwatch;
  };
  readonly cssTokens: CssThemeTokens;
  readonly summaryVi: string;
  readonly psychometric: PsychometricBreakdown;
  readonly selectedEvtCards: readonly EvtCardMeta[];
  readonly citations: readonly CitationNote[];
}
