import { EVT_BY_ID } from './evtCatalog';
import {
  PAPER_BG_HEX,
  clamp,
  clampOklchToSrgb,
  contrastRatio,
  deriveAccessibleInk,
  formatOklchCss,
  maxSrgbChroma,
  normalizeHue,
  nudgeHueToward,
  oklchToHex,
} from './oklch';
import { runPsychometricMapping } from './psychometrics';
import type {
  AssessmentInput,
  CitationNote,
  ColorSwatch,
  EvtCardMeta,
  OklchColor,
  PersonalColorResult,
  PsychometricBreakdown,
} from './types';

interface HueFamilyNames {
  readonly maxHue: number;
  readonly deep: readonly [string, string];
  readonly balanced: readonly [string, string];
  readonly luminous: readonly [string, string];
}

// 12 equal 30° OKLCH hue families × 3 lightness moods = 36 poetic Vietnamese names
const HUE_NAME_TABLE: readonly HueFamilyNames[] = [
  {
    maxHue: 30,
    deep: ['Son Trầm Rượu Vang', 'Nhiệt huyết lắng sâu, điềm tĩnh mà bền bỉ'],
    balanced: ['San Hô Chạng Vạng', 'Ấm áp rõ nét, giàu sức sống nhưng không ồn ào'],
    luminous: ['Hồng Đào Sớm Mai', 'Dịu sáng, thân thiện và lan tỏa thiện cảm'],
  },
  {
    maxHue: 60,
    deep: ['Đất Nung Hoàng Hôn', 'Vững chãi, mộc mạc và giàu nội lực'],
    balanced: ['Hổ Phách Lửa Ấm', 'Gần gũi, nhiệt thành và tạo cảm giác tin cậy'],
    luminous: ['Mơ Chín Nắng Nhẹ', 'Nhẹ nhõm, cởi mở và đầy năng lượng tích cực'],
  },
  {
    maxHue: 90,
    deep: ['Gỗ Trầm Cà Phê', 'Điềm đạm, chắc chắn và thấu cảm chiều sâu'],
    balanced: ['Mật Ong Nắng Chiều', 'Ấm lòng, thực tế và mang lại cảm giác an trú'],
    luminous: ['Vàng Cát Bình Minh', 'Tươi sáng, khoáng đạt và dễ kết nối'],
  },
  {
    maxHue: 120,
    deep: ['Ô Liu Rêu Cổ', 'Kiên định, độc lập và không chạy theo số đông'],
    balanced: ['Lúa Chín Đồng Quê', 'Đủ đầy, hài hòa và sáng tỏ trong suy nghĩ'],
    luminous: ['Nắng Non Đầu Hạ', 'Lạc quan, nhanh nhạy và truyền cảm hứng'],
  },
  {
    maxHue: 150,
    deep: ['Lục Tùng Rừng Sâu', 'Tĩnh tại, tự chủ và có chiều sâu quan sát'],
    balanced: ['Mầm Non Sau Mưa', 'Tươi mới, cân bằng và linh hoạt thích nghi'],
    luminous: ['Lá Non Sương Sớm', 'Nhẹ nhàng, trong trẻo và giàu khả năng hồi phục'],
  },
  {
    maxHue: 180,
    deep: ['Rêu Đá Đêm Sương', 'Trầm ổn, kín đáo và bền sức trong tĩnh lặng'],
    balanced: ['Lục Trà Tĩnh Tâm', 'Cân bằng, điềm nhiên và mang lại sự dễ chịu'],
    luminous: ['Bạc Hà Gió Sớm', 'Thoáng đãng, dịu mắt và giàu sự khoan dung'],
  },
  {
    maxHue: 210,
    deep: ['Ngọc Lam Biển Thẳm', 'Sâu lắng, sắc sảo và giàu tư duy phân tích'],
    balanced: ['Suối Ngọc Thanh Lành', 'Mạch lạc, tự do và uyển chuyển trước thay đổi'],
    luminous: ['Thiên Thanh Sương Mai', 'Tươi mát, trong sáng và gợi mở trí tưởng tượng'],
  },
  {
    maxHue: 240,
    deep: ['Xanh Biếc Đêm Trường', 'Kỷ luật, sâu sắc và đáng tin cậy'],
    balanced: ['Lam Trời Quang Đãng', 'Bình thản, minh bạch và hướng tới sự rõ ràng'],
    luminous: ['Mây Xanh Gió Nhẹ', 'Thư thái, hiền hòa và rộng mở'],
  },
  {
    maxHue: 270,
    deep: ['Chàm Đáy Đại Dương', 'Nội tâm phong phú, kiên trì và giàu suy tư'],
    balanced: ['Chàm Hoàng Hôn', 'Trầm tĩnh, tinh tế và coi trọng giá trị cốt lõi'],
    luminous: ['Lam Sương Phố Sớm', 'Dịu êm, trầm lặng nhưng vẫn giữ độ sáng trong'],
  },
  {
    maxHue: 300,
    deep: ['Mực Tím Đêm Sao', 'Mộng mơ có chiều sâu, độc đáo và giàu trực giác'],
    balanced: ['Oải Hương Sương Mù', 'Tinh tế, nhạy cảm thẩm mỹ và giàu liên tưởng'],
    luminous: ['Tử Đinh Hương Nhạt', 'Bay bổng, mềm mại và dịu dàng với cảm xúc'],
  },
  {
    maxHue: 330,
    deep: ['Mận Chín Đêm Đông', 'Cá tính kín đáo, sâu sắc và có bản lĩnh riêng'],
    balanced: ['Thạch Anh Tím Hồng', 'Lãng mạn vừa đủ, sáng tạo và giàu đồng cảm'],
    luminous: ['Cánh Sen Sương Sớm', 'Thanh thoát, mềm dịu và cởi mở cảm xúc'],
  },
  {
    maxHue: 360,
    deep: ['Hồng Nhung Cổ Điển', 'Nồng hậu nhưng chừng mực, giàu chiều sâu tình cảm'],
    balanced: ['Mây Hồng Hoàng Hôn', 'Ấm áp, tinh tế và dễ tạo kết nối chân thành'],
    luminous: ['Hoa Đào Gió Xuân', 'Tươi tắn, nhẹ nhàng và giàu sức gợi'],
  },
] as const;

function minAngleDiff(a: number, b: number): number {
  const diff = Math.abs(normalizeHue(a) - normalizeHue(b)) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function pickPoeticName(color: OklchColor): readonly [string, string] {
  const h = normalizeHue(color.h);
  const family = HUE_NAME_TABLE.find((entry) => h < entry.maxHue) ?? HUE_NAME_TABLE[HUE_NAME_TABLE.length - 1];
  if (color.l < 0.545) return family.deep;
  if (color.l >= 0.638) return family.luminous;
  return family.balanced;
}

function buildSwatch(
  role: ColorSwatch['role'],
  roleLabelVi: string,
  color: OklchColor,
  nameOverride?: readonly [string, string],
): ColorSwatch {
  const safe = clampOklchToSrgb(color, 0.96);
  const hex = oklchToHex(safe);
  const [nameVi, taglineVi] = nameOverride ?? pickPoeticName(safe);
  return {
    role,
    roleLabelVi,
    nameVi,
    taglineVi,
    hex,
    oklch: safe,
    oklchCss: formatOklchCss(safe),
    contrastOnPaper: Number(contrastRatio(hex, PAPER_BG_HEX).toFixed(2)),
  };
}

/**
 * Calibrate Core OKLCH using Wilms & Oberfeld (2018) Hue × Saturation × Brightness
 * interaction findings so output stays psychologically faithful, legible, and never muddy or garish neon.
 */
function calibrateCoreOklch(
  psychometric: PsychometricBreakdown,
  selectedCards: readonly EvtCardMeta[],
): OklchColor {
  const { brightness, saturation } = psychometric.brightnessSaturation;
  const { pleasure, arousal, dominance } = psychometric.targetPad;
  const h = psychometric.hueDeg;

  const avgLightBias =
    selectedCards.length > 0
      ? selectedCards.reduce((sum, c) => sum + (c.lightnessBias ?? 0), 0) / selectedCards.length
      : 0;
  const avgChromaBias =
    selectedCards.length > 0
      ? selectedCards.reduce((sum, c) => sum + (c.chromaBias ?? 0), 0) / selectedCards.length
      : 0;

  // Wilms & Oberfeld (2018): On self-luminous displays, positive bright+vivid arousal lifts
  // perceived luminosity, while high-dominance negative-pleasure states deepen perceived tone.
  const displayNudge =
    arousal > 0 && pleasure > 0
      ? 0.024 * arousal * pleasure
      : pleasure < 0 && dominance > 0
        ? -0.024 * Math.abs(pleasure) * dominance
        : 0;
  let l = clamp(0.59 + 0.16 * brightness + avgLightBias + displayNudge, 0.43, 0.74);
  let c = 0.128 + 0.052 * saturation + avgChromaBias;

  // Wilms & Oberfeld (2018): Pure Red (~29° in OKLCH) elicits higher physiological arousal at equal L/C.
  // Dampen chroma gently when target arousal is not high so red doesn't feel harsh.
  if (minAngleDiff(h, 29) < 30 && arousal < 0.35) {
    const damp = 1 - 0.14 * ((0.35 - arousal) / 1.35);
    c *= damp;
  }

  // Wilms & Oberfeld (2018): Pure Blue (~260° in OKLCH) reaches highest positive valence when saturated.
  if (minAngleDiff(h, 260) < 35 && pleasure > 0) {
    c += 0.018 * pleasure;
  }

  // Soften joint bright+vivid excess for distinctly calm/low-arousal profiles.
  if (arousal < -0.25 && l > 0.64 && c > 0.135) {
    c -= 0.016 * Math.abs(arousal);
  }

  const maxC = maxSrgbChroma(l, h) * 0.88;
  const minC = Math.min(0.068, maxC);
  c = clamp(c, minC, Math.min(0.192, maxC));

  return clampOklchToSrgb({ l, c, h }, 0.96);
}

function buildContextColors(core: OklchColor): { focus: OklchColor; rest: OklchColor } {
  // Color-in-Context (Elliot & Maier, 2012):
  // Pure red impairs analytical focus via avoidance motivation; when core is near Red (~29° OKLCH),
  // steer Focus away from pure red toward grounded warm ochre/earth + stronger chroma restraint
  // instead of taking a short arc backward into crimson (11°).
  const isNearRed = minAngleDiff(core.h, 29) < 45;
  const hFocus = isNearRed ? normalizeHue(core.h + 24) : nudgeHueToward(core.h, 218, 14);
  const lFocus = clamp(core.l - 0.09, 0.34, Math.min(0.58, core.l - 0.06));
  const maxCFocus = maxSrgbChroma(lFocus, hFocus) * 0.86;
  const focusChromaFactor = isNearRed ? 0.72 : 0.9;
  const cFocus = clamp(
    core.c * focusChromaFactor,
    Math.min(0.062, maxCFocus),
    Math.min(0.15, maxCFocus),
  );

  // Rest increases lightness and reduces chroma (lowering Arousal while preserving high Pleasure).
  const hRest = nudgeHueToward(core.h, 165, 12);
  const lRest = clamp(core.l + 0.14, Math.max(0.66, core.l + 0.09), 0.84);
  const maxCRest = maxSrgbChroma(lRest, hRest) * 0.82;
  const cRest = clamp(core.c * 0.56, Math.min(0.046, maxCRest), Math.min(0.096, maxCRest));

  return {
    focus: clampOklchToSrgb({ l: lFocus, c: cFocus, h: hFocus }, 0.96),
    rest: clampOklchToSrgb({ l: lRest, c: cRest, h: hRest }, 0.96),
  };
}

function describeTraitSummary(psychometric: PsychometricBreakdown, coreName: string): string {
  const { pleasure, arousal, dominance } = psychometric.targetPad;
  const warmth =
    minAngleDiff(psychometric.hueDeg, 44) < 75
      ? 'nghiêng về dải ấm gần gũi'
      : minAngleDiff(psychometric.hueDeg, 224) < 75
        ? 'nghiêng về dải mát trong trẻo'
        : 'nằm ở giao điểm cân bằng giữa ấm và mát';

  const energy =
    arousal > 0.22
      ? 'nhịp năng lượng sôi nổi, linh hoạt'
      : arousal < -0.22
        ? 'nhịp nội tâm trầm tĩnh, sâu lắng'
        : 'nhịp cảm xúc điều độ, dễ giữ cân bằng';

  const tone =
    pleasure > 0.2 && dominance < 0.2
      ? 'cởi mở, dịu sáng'
      : dominance > 0.25
        ? 'vững vàng, có chiều sâu chủ động'
        : 'tinh tế, giàu sự tự chiêm nghiệm';

  return `“${coreName}” phản chiếu một sắc thái tâm lý ${warmth}, kết hợp giữa ${energy} và khí chất ${tone}.`;
}

function buildCitations(
  psychometric: PsychometricBreakdown,
  selectedCards: readonly EvtCardMeta[],
  core: ColorSwatch,
): readonly CitationNote[] {
  const { bigFive, targetPad } = psychometric;
  const traitEntries: Array<{
    readonly name: string;
    readonly value: number;
    readonly highDesc: string;
    readonly lowDesc: string;
  }> = [
    {
      name: 'Cởi mở trải nghiệm',
      value: bigFive.openness,
      highDesc: 'nổi trội cao — giàu trí tưởng tượng & tò mò',
      lowDesc: 'nghiêng về sự thực tế & ưa nề nếp quen thuộc',
    },
    {
      name: 'Tận tâm & kỷ luật',
      value: bigFive.conscientiousness,
      highDesc: 'nổi trội cao — ngăn nắp & tự giác',
      lowDesc: 'nghiêng về sự linh hoạt & ưa ngẫu hứng',
    },
    {
      name: 'Hướng ngoại',
      value: bigFive.extraversion,
      highDesc: 'nổi trội cao — cởi mở & giàu năng lượng giao tiếp',
      lowDesc: 'nghiêng về cực hướng nội, trầm lắng & kín đáo',
    },
    {
      name: 'Đồng cảm & hòa đồng',
      value: bigFive.agreeableness,
      highDesc: 'nổi trội cao — ấm áp & dễ thấu cảm',
      lowDesc: 'nghiêng về tư duy phản biện độc lập & thẳng thắn',
    },
    {
      name: 'Ổn định cảm xúc',
      value: bigFive.emotionalStability,
      highDesc: 'nổi trội cao — bình tĩnh & vững vàng nội tâm',
      lowDesc: 'nghiêng về độ nhạy cảm & giàu rung động cảm xúc',
    },
  ];
  const topTrait = traitEntries.sort((a, b) => Math.abs(b.value) - Math.abs(a.value))[0];
  const tipiInsight =
    Math.abs(topTrait.value) < 0.15
      ? `Cả 5 trục Big Five của bạn phân bố khá cân bằng quanh mức trung tính, định hình tọa độ cảm xúc nền P = ${targetPad.pleasure.toFixed(2)}, A = ${targetPad.arousal.toFixed(2)}, D = ${targetPad.dominance.toFixed(2)}.`
      : `Điểm nổi bật nhất của bạn nằm ở trục ${topTrait.name} (${topTrait.value >= 0 ? topTrait.highDesc : topTrait.lowDesc}), định hình tọa độ cảm xúc nền P = ${targetPad.pleasure.toFixed(2)}, A = ${targetPad.arousal.toFixed(2)}, D = ${targetPad.dominance.toFixed(2)}.`;
  const cardLabels = selectedCards.map((c) => c.labelVi).join(', ');

  return [
    {
      id: 'tipi-pad',
      study: 'Gosling, Rentfrow, & Swann (2003) • Mehrabian (1996)',
      roleVi: 'Khí chất Big Five → Tọa độ cảm xúc PAD',
      insightVi: tipiInsight,
    },
    {
      id: 'valdez-mehrabian',
      study: 'Valdez & Mehrabian (1994), Journal of Experimental Psychology: General',
      roleVi: 'Giải nghịch đảo Độ sáng (L) & Độ bão hòa (C)',
      insightVi: `Từ hệ phương trình thực nghiệm gắn PAD với Độ sáng và Độ bão hòa, hệ thống tính được L = ${(core.oklch.l * 100).toFixed(0)}% và Chroma C = ${core.oklch.c.toFixed(3)} trong không gian OKLCH đồng đều thị giác.`,
    },
    {
      id: 'ou-jonauskaite',
      study: 'Ou et al. (2004) • Jonauskaite et al. (2020, Psychological Science)',
      roleVi: 'Xác định dải sắc độ Hue xuyên văn hóa',
      insightVi: `Bốn trục cảm nhận (Ấm–Lạnh, Năng động–Tĩnh lặng, Nhẹ–Nặng, Mềm–Cứng) kết hợp bản đồ liên kết màu–cảm xúc phổ quát (r = 0.88 ở 30 quốc gia) neo dải màu quanh góc ${Math.round(core.oklch.h)}°.`,
    },
    {
      id: 'evt',
      study: 'Palmer & Schloss (2010), PNAS — Ecological Valence Theory',
      roleVi: 'Liên tưởng sinh thái không màu (Chặng C)',
      insightVi:
        selectedCards.length > 0
          ? `Các hình vẽ bạn chọn (${cardLabels}) tinh chỉnh góc sắc độ theo ký ức và cảm xúc tự nhiên gắn với sự vật đó mà không bị thiên kiến bởi màu sắc hiển thị sẵn.`
          : 'Không có thẻ sinh thái nào được chọn, nên sắc độ được tổng hợp thuần từ khí chất và 4 trục cảm nhận.',
    },
    {
      id: 'wilms-elliot',
      study: 'Wilms & Oberfeld (2018) • Elliot & Maier (2012, Color-in-Context)',
      roleVi: 'Hiệu chỉnh thẩm mỹ & tách 3 sắc độ ngữ cảnh',
      insightVi:
        'Màu Lõi được hiệu chỉnh tương tác Hue × Saturation × Brightness để tránh chói gắt hoặc xỉn đục, đồng thời tách thành Màu Tập trung (trầm rõ hơn) và Màu Hồi phục (sáng dịu, giảm kích thích sinh lý).',
    },
  ];
}

/**
 * Full 3-layer pure client-side engine: AssessmentInput -> PersonalColorResult.
 * Deterministic, zero side effects, zero DOM or network dependencies.
 */
export function synthesizePersonalColor(input: AssessmentInput): PersonalColorResult {
  const uniqueCardIds = Array.from(new Set(input.evtCards)).filter((id) => Boolean(EVT_BY_ID[id]));
  const selectedEvtCards = uniqueCardIds.map((id) => EVT_BY_ID[id]);

  const psychometric = runPsychometricMapping({
    ...input,
    evtCards: uniqueCardIds,
  });

  const coreOklch = calibrateCoreOklch(psychometric, selectedEvtCards);
  const { focus, rest } = buildContextColors(coreOklch);

  const coreColor = buildSwatch('core', 'Màu Lõi (Core)', coreOklch);
  const focusColor = buildSwatch('focus', 'Màu Tập trung (Focus)', focus, [
    pickPoeticName(focus)[0],
    'Giảm nhiễu thị giác, giữ độ tỉnh táo bền bỉ khi học tập và làm việc sâu',
  ]);
  const restColor = buildSwatch('rest', 'Màu Hồi phục (Rest)', rest, [
    pickPoeticName(rest)[0],
    'Độ sáng dịu và bão hòa thấp giúp hạ mức kích thích, thả lỏng tâm trí',
  ]);

  const accessibleInk = deriveAccessibleInk(coreColor.oklch, PAPER_BG_HEX, 4.5);
  const h = coreColor.oklch.h;

  // Strict single-hue 6-stop monochromatic tonal scale (0° hue drift) for ripple & revealed scenes
  const monoAt = (l: number, targetC: number, headroom: number) => {
    const maxC = maxSrgbChroma(l, h) * headroom;
    return clampOklchToSrgb({ l, c: clamp(targetC, 0.008, maxC), h }, 0.98);
  };

  const paperWash = monoAt(0.974, coreColor.oklch.c * 0.14, 0.7);
  const mist = monoAt(0.922, coreColor.oklch.c * 0.34, 0.78);
  const light = monoAt(0.832, coreColor.oklch.c * 0.62, 0.84);
  const deep = monoAt(0.38, coreColor.oklch.c * 0.92, 0.9);

  return {
    coreColor,
    contextPalette: {
      focusColor,
      restColor,
    },
    cssTokens: {
      monochromeHueDeg: h,
      personalColor: coreColor.hex,
      personalColorInk: oklchToHex(accessibleInk),
      personalColorSoft: formatOklchCss(coreColor.oklch, 0.16),
      tonePaperWash: oklchToHex(paperWash),
      toneMist: oklchToHex(mist),
      toneLight: oklchToHex(light),
      toneDeep: oklchToHex(deep),
      personalColorDot: formatOklchCss(coreColor.oklch, 0.17),
    },
    summaryVi: describeTraitSummary(psychometric, coreColor.nameVi),
    psychometric,
    selectedEvtCards,
    citations: buildCitations(psychometric, selectedEvtCards, coreColor),
  };
}
