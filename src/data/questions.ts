import type { OuAxesInput } from '../engine/types';

export interface TipiQuestion {
  /** 0-based index into TipiAnswerTuple (0..9). */
  readonly index: number;
  readonly promptVi: string;
  readonly reversed: boolean;
}

export const TIPI_SCALE_LABELS: readonly string[] = [
  '1 · Rất không giống mình',
  '2 · Không giống mình',
  '3 · Hơi khác mình',
  '4 · Trung lập',
  '5 · Hơi giống mình',
  '6 · Khá giống mình',
  '7 · Rất giống mình',
] as const;

/**
 * Ten-Item Personality Inventory (Gosling, Rentfrow, & Swann, 2003)
 * adapted into natural, non-clinical reflective Vietnamese.
 * Reverse-scored items are 2, 4, 6, 8, 10 (indices 1, 3, 5, 7, 9).
 */
export const TIPI_QUESTIONS: readonly TipiQuestion[] = [
  {
    index: 0,
    promptVi: 'Cởi mở, hào hứng khi trò chuyện và kết nối cùng mọi người',
    reversed: false,
  },
  {
    index: 1,
    promptVi: 'Hay phản biện, dễ tranh luận gay gắt khi bất đồng quan điểm',
    reversed: true,
  },
  {
    index: 2,
    promptVi: 'Đáng tin cậy, tự giác và giữ kỷ luật với việc đã nhận',
    reversed: false,
  },
  {
    index: 3,
    promptVi: 'Dễ lo âu, hay bị cảm xúc bên trong làm xáo trộn',
    reversed: true,
  },
  {
    index: 4,
    promptVi: 'Thích trải nghiệm mới, giàu trí tưởng tượng và tò mò nhiều góc nhìn',
    reversed: false,
  },
  {
    index: 5,
    promptVi: 'Kín đáo, trầm lắng và thường thích giữ khoảng lặng riêng',
    reversed: true,
  },
  {
    index: 6,
    promptVi: 'Ấm áp, dễ đồng cảm và để tâm tới cảm xúc của người khác',
    reversed: false,
  },
  {
    index: 7,
    promptVi: 'Thiếu ngăn nắp, đôi khi hay quên hoặc làm việc ngẫu hứng',
    reversed: true,
  },
  {
    index: 8,
    promptVi: 'Bình tĩnh, điềm đạm và giữ được cân bằng trước áp lực',
    reversed: false,
  },
  {
    index: 9,
    promptVi: 'Ưa nề nếp quen thuộc, ít có nhu cầu phá cách hay mạo hiểm',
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
    promptVi: 'Nếu trạng thái bên trong bạn lúc này có một “nhiệt độ”...',
    leftLabelVi: 'Mát lạnh, trong trẻo',
    rightLabelVi: 'Ấm áp, rực nắng',
    describeValue: (v) => bandLabel(v, 'Mát lạnh rõ nét', 'Hơi mát dịu', 'Cân bằng', 'Hơi ấm nhẹ', 'Ấm áp nồng hậu'),
  },
  {
    key: 'activePassive',
    promptVi: 'Nhịp năng lượng tự nhiên đang chảy trong bạn...',
    leftLabelVi: 'Tĩnh lặng, chậm rãi',
    rightLabelVi: 'Năng động, sôi nổi',
    describeValue: (v) => bandLabel(v, 'Rất tĩnh tại', 'Hơi chậm rãi', 'Điều độ', 'Khá năng động', 'Rất sôi nổi'),
  },
  {
    key: 'lightHeavy',
    promptVi: 'Sức nặng của không gian khiến tâm trí bạn thấy dễ chịu...',
    leftLabelVi: 'Trầm sâu, vững chãi',
    rightLabelVi: 'Nhẹ bẫng, bay bổng',
    describeValue: (v) => bandLabel(v, 'Trầm sâu vững vàng', 'Hơi lắng trầm', 'Vừa vặn', 'Hơi nhẹ nhàng', 'Nhẹ bẫng thoáng đãng'),
  },
  {
    key: 'softHard',
    promptVi: 'Chất liệu tinh thần bạn đang nghiêng về nhiều hơn...',
    leftLabelVi: 'Sắc nét, cứng cáp',
    rightLabelVi: 'Mềm mại, dịu dàng',
    describeValue: (v) => bandLabel(v, 'Sắc nét, dứt khoát', 'Hơi cứng cáp', 'Hài hòa', 'Hơi mềm dịu', 'Mềm mại, êm ái'),
  },
] as const;
