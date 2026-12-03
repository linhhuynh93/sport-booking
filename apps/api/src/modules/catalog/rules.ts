/** Hằng số quy tắc nghiệp vụ */
export const BOOKING_RULES = {
  /** Điểm uy tín bị trừ khi không đến sân */
  noShowPenalty: 15,
  /** Dưới mức này phải thanh toán trước, không được chọn trả tại sân */
  lowReputation: 70,
  /** Số tuần tối đa khi đặt lịch cố định */
  maxRepeatWeeks: 12,
} as const;
