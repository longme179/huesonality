import type { OuAxesInput } from '../engine/types';

export interface TipiQuestion {
  /** 0-based index into TipiAnswerTuple (0..9). */
  readonly index: number;
  readonly promptVi: string;
  readonly reversed: boolean;
}

export const TIPI_SCALE_LABELS: readonly string[] = [
  '1 · Hoàn toàn khác',
  '2 · Khá khác mình',
  '3 · Hơi khác mình',
  '4 · Ở mức giữa',
  '5 · Hơi giống mình',
  '6 · Khá giống mình',
  '7 · Rất giống mình',
] as const;

/**
 * Ten-Item Personality Inventory (Gosling, Rentfrow, & Swann, 2003)
 * adapted into natural, everyday, non-clinical Vietnamese while preserving exact trait polarity.
 * Reverse-scored items are 2, 4, 6, 8, 10 (indices 1, 3, 5, 7, 9).
 */
export const TIPI_QUESTIONS: readonly TipiQuestion[] = [
  {
    index: 0,
    promptVi: 'Hòa đồng, thích trò chuyện và thấy vui khi ở cùng mọi người',
    reversed: false,
  },
  {
    index: 1,
    promptVi: 'Thẳng tính, dễ thấy điểm chưa ổn và hay tranh cãi khi khác ý',
    reversed: true,
  },
  {
    index: 2,
    promptVi: 'Đáng tin cậy, tự giác và làm việc có kế hoạch, kỷ luật',
    reversed: false,
  },
  {
    index: 3,
    promptVi: 'Hay lo lắng, dễ căng thẳng hoặc nhanh bị ảnh hưởng tâm trạng',
    reversed: true,
  },
  {
    index: 4,
    promptVi: 'Thích thử những điều mới mẻ, tò mò và có nhiều ý tưởng sáng tạo',
    reversed: false,
  },
  {
    index: 5,
    promptVi: 'Ít nói, kín tiếng và thấy thoải mái hơn khi ở một mình',
    reversed: true,
  },
  {
    index: 6,
    promptVi: 'Ấm áp, dễ thông cảm và hay để ý đến cảm xúc của người khác',
    reversed: false,
  },
  {
    index: 7,
    promptVi: 'Hơi bừa bộn, đôi khi hay quên hoặc làm việc theo cảm hứng',
    reversed: true,
  },
  {
    index: 8,
    promptVi: 'Bình tĩnh, vững tâm và ít khi bị cuống khi gặp chuyện áp lực',
    reversed: false,
  },
  {
    index: 9,
    promptVi: 'Thích cách làm quen thuộc, thực tế và ít hứng thú với kiểu phá cách',
    reversed: true,
  },
] as const;

export interface OuAxisQuestion {
  readonly key: keyof OuAxesInput;
  readonly promptVi: string;
  readonly leftLabelVi: string;
  readonly rightLabelVi: string;
  readonly describeValue: (v: number) => string;
}

function bandLabel(v: number, strongLow: string, mildLow: string, mid: string, mildHigh: string, strongHigh: string): string {
  if (v <= -0.55) return strongLow;
  if (v <= -0.15) return mildLow;
  if (v < 0.15) return mid;
  if (v < 0.55) return mildHigh;
  return strongHigh;
}

/**
 * 4 cross-cultural color-emotion semantic axes (Ou, Luo, Woodcock, & Wright, 2004).
 */
export const OU_AXIS_QUESTIONS: readonly OuAxisQuestion[] = [
  {
    key: 'warmCool',
    promptVi: 'Không khí xung quanh kiểu nào khiến bạn thấy dễ chịu nhất lúc này?',
    leftLabelVi: 'Mát mẻ, trong lành',
    rightLabelVi: 'Ấm áp, gần gũi',
    describeValue: (v) => bandLabel(v, 'Rất mát mẻ', 'Hơi mát dịu', 'Ở mức giữa', 'Hơi ấm nhẹ', 'Rất ấm áp'),
  },
  {
    key: 'activePassive',
    promptVi: 'Nhịp năng lượng trong bạn lúc này đang giống kiểu nào hơn?',
    leftLabelVi: 'Chậm rãi, yên tĩnh',
    rightLabelVi: 'Nhanh nhẹn, sôi nổi',
    describeValue: (v) => bandLabel(v, 'Rất yên tĩnh', 'Hơi chậm rãi', 'Vừa nhịp', 'Khá năng động', 'Rất sôi nổi'),
  },
  {
    key: 'lightHeavy',
    promptVi: 'Tâm trí bạn lúc này thấy hợp với cảm giác không gian nào hơn?',
    leftLabelVi: 'Đằm sâu, chắc chắn',
    rightLabelVi: 'Nhẹ nhàng, thoáng đãng',
    describeValue: (v) => bandLabel(v, 'Rất đằm sâu', 'Hơi trầm lắng', 'Vừa vặn', 'Hơi nhẹ nhàng', 'Rất nhẹ thoáng'),
  },
  {
    key: 'softHard',
    promptVi: 'Phong thái hay cảm giác nào khiến bạn thấy đúng với mình lúc này?',
    leftLabelVi: 'Rõ nét, dứt khoát',
    rightLabelVi: 'Mềm mại, êm ái',
    describeValue: (v) => bandLabel(v, 'Rất dứt khoát', 'Hơi sắc nét', 'Hài hòa', 'Hơi mềm dịu', 'Rất mềm mại'),
  },
] as const;
