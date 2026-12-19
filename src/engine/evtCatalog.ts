import type { EvtCardId, EvtCardMeta } from './types';

/**
 * 16 monochrome ecological anchors grounded in Ecological Valence Theory
 * (Palmer & Schloss, 2010, PNAS). Hues cover the 360° OKLCH wheel evenly
 * while UI displays them strictly in black ink on white paper to prevent visual color bias.
 */
export const EVT_CATALOG: readonly EvtCardMeta[] = [
  {
    id: 'pomegranate',
    labelVi: 'Quả lựu chín',
    cueVi: 'Căng tràn, nồng ấm và có sức hút',
    hueDeg: 18,
    chromaBias: 0.01,
  },
  {
    id: 'campfire',
    labelVi: 'Lửa trại đêm',
    cueVi: 'Ấm áp quây quần, ánh sáng bập bùng',
    hueDeg: 42,
    chromaBias: 0.012,
  },
  {
    id: 'terracotta',
    labelVi: 'Bình đất nung',
    cueVi: 'Mộc mạc, vững chãi và gần gũi',
    hueDeg: 52,
    lightnessBias: -0.015,
    chromaBias: -0.008,
  },
  {
    id: 'driftwood',
    labelVi: 'Gỗ mộc & hạt cà phê',
    cueVi: 'Trầm tĩnh, ấm sâu và điềm đạm',
    hueDeg: 64,
    lightnessBias: -0.025,
    chromaBias: -0.014,
  },
  {
    id: 'sunflower',
    labelVi: 'Nắng sớm hướng dương',
    cueVi: 'Rạng rỡ, cởi mở và tràn đầy hy vọng',
    hueDeg: 86,
    lightnessBias: 0.02,
    chromaBias: 0.01,
  },
  {
    id: 'wheat',
    labelVi: 'Đồng lúa chín',
    cueVi: 'Êm ả, đủ đầy và thân thuộc',
    hueDeg: 100,
    lightnessBias: 0.015,
  },
  {
    id: 'sprout',
    labelVi: 'Mầm non sau mưa',
    cueVi: 'Tươi mới, nhẹ nhõm và khởi đầu',
    hueDeg: 134,
    lightnessBias: 0.01,
  },
  {
    id: 'forest',
    labelVi: 'Rừng thông sâu',
    cueVi: 'Tĩnh tại, che chở và sâu sắc',
    hueDeg: 152,
    lightnessBias: -0.02,
  },
  {
    id: 'tea_leaf',
    labelVi: 'Búp trà & rêu đá',
    cueVi: 'Thanh dịu, cân bằng và thư thái',
    hueDeg: 170,
    chromaBias: -0.006,
  },
  {
    id: 'shallow_lagoon',
    labelVi: 'Dòng suối trong',
    cueVi: 'Mát lành, linh hoạt và thông thoáng',
    hueDeg: 196,
    lightnessBias: 0.01,
  },
  {
    id: 'pebble',
    labelVi: 'Đá cuội bờ suối',
    cueVi: 'Điềm tĩnh, tối giản và không phô trương',
    hueDeg: 216,
    chromaBias: -0.02,
  },
  {
    id: 'clear_sky',
    labelVi: 'Mây trắng trời quang',
    cueVi: 'Thoáng đãng, tự do và sáng rõ',
    hueDeg: 234,
    lightnessBias: 0.02,
  },
  {
    id: 'deep_ocean',
    labelVi: 'Đáy đại dương',
    cueVi: 'Sâu thẳm, bao la và trầm lắng',
    hueDeg: 254,
    lightnessBias: -0.025,
  },
  {
    id: 'night_stars',
    labelVi: 'Bầu trời đêm sao',
    cueVi: 'Chiêm nghiệm, mộng mơ và giàu nội tâm',
    hueDeg: 272,
    lightnessBias: -0.02,
  },
  {
    id: 'lavender',
    labelVi: 'Nhành oải hương',
    cueVi: 'Dịu êm, tinh tế và giàu tưởng tượng',
    hueDeg: 298,
  },
  {
    id: 'plum_blossom',
    labelVi: 'Mây hồng hoàng hôn',
    cueVi: 'Mềm mại, ấm lòng và giàu cảm xúc',
    hueDeg: 342,
    lightnessBias: 0.01,
  },
] as const;

export const EVT_BY_ID: Readonly<Record<EvtCardId, EvtCardMeta>> = Object.fromEntries(
  EVT_CATALOG.map((card) => [card.id, card]),
) as Record<EvtCardId, EvtCardMeta>;

/**
 * Deterministic non-rainbow presentation order so adjacent cards in the 4×4 grid
 * do not cluster by hue.
 */
export const EVT_DISPLAY_ORDER: readonly EvtCardId[] = [
  'clear_sky',
  'campfire',
  'forest',
  'plum_blossom',
  'pebble',
  'sunflower',
  'deep_ocean',
  'terracotta',
  'tea_leaf',
  'lavender',
  'pomegranate',
  'shallow_lagoon',
  'driftwood',
  'sprout',
  'night_stars',
  'wheat',
] as const;
