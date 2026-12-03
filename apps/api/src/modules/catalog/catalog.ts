import type { BookingStatus, SportInfo } from '@sango/shared';

/** Danh mục môn thể thao – client nhận qua /api/meta */
export const SPORTS: Record<string, SportInfo> = {
  football5: { name: 'Bóng đá 5 người', short: 'Bóng đá 5', icon: '⚽', defaultPrice: 300_000 },
  football7: { name: 'Bóng đá 7 người', short: 'Bóng đá 7', icon: '⚽', defaultPrice: 600_000 },
  football11: { name: 'Bóng đá 11 người', short: 'Bóng đá 11', icon: '⚽', defaultPrice: 1_500_000 },
  badminton: { name: 'Cầu lông', short: 'Cầu lông', icon: '🏸', defaultPrice: 80_000 },
  tennis: { name: 'Tennis', short: 'Tennis', icon: '🎾', defaultPrice: 200_000 },
  pickleball: { name: 'Pickleball', short: 'Pickleball', icon: '🥒', defaultPrice: 150_000 },
  basketball: { name: 'Bóng rổ', short: 'Bóng rổ', icon: '🏀', defaultPrice: 250_000 },
  volleyball: { name: 'Bóng chuyền', short: 'Bóng chuyền', icon: '🏐', defaultPrice: 200_000 },
  tabletennis: { name: 'Bóng bàn', short: 'Bóng bàn', icon: '🏓', defaultPrice: 50_000 },
};

export const DISTRICTS = [
  'Quận 1',
  'Quận 3',
  'Quận 4',
  'Quận 5',
  'Quận 7',
  'Quận 10',
  'Quận 12',
  'Bình Thạnh',
  'Gò Vấp',
  'Phú Nhuận',
  'Tân Bình',
  'Tân Phú',
  'Bình Tân',
  'Thủ Đức',
];

export const AMENITIES = [
  'Gửi xe miễn phí',
  'Gửi xe',
  'Căng tin',
  'Nước uống',
  'Phòng thay đồ',
  'Phòng tắm',
  'Đèn đêm',
  'Máy lạnh',
  'Mái che',
  'Wifi',
  'Cho thuê vợt',
  'Cho thuê bóng',
  'Bán cầu',
  'Trọng tài',
  'Huấn luyện viên',
];

export const BOOKING_STATUS: Record<BookingStatus, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  completed: 'Hoàn thành',
  cancelled: 'Đã huỷ',
  no_show: 'Không đến',
};

/** Các bước chuyển trạng thái chủ sân được phép thực hiện */
export const OWNER_TRANSITIONS: Partial<Record<BookingStatus, BookingStatus[]>> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled', 'no_show'],
  no_show: ['completed'],
};
