/** Dữ liệu mẫu: cụm sân, người chơi, bình luận */
export interface SeedVenue {
  owner: number;
  name: string;
  address: string;
  district: string;
  lat: number;
  lng: number;
  description: string;
  amenities: string[];
  open: number;
  close: number;
  autoConfirm: boolean;
  status?: string;
  courts: [name: string, sport: string, surface: string][];
}

export const VENUES: SeedVenue[] = [
  {
    owner: 0,
    name: 'Sân bóng Thành Công',
    address: '215 Lý Thường Kiệt',
    district: 'Quận 10',
    lat: 10.7685,
    lng: 106.659,
    description: 'Cụm sân cỏ nhân tạo thế hệ mới, đèn LED chiếu sáng ban đêm, có khán đài nhỏ.',
    amenities: ['Gửi xe miễn phí', 'Căng tin', 'Phòng thay đồ', 'Đèn đêm', 'Wifi'],
    open: 6,
    close: 23,
    autoConfirm: true,
    courts: [
      ['Sân 5A', 'football5', 'Cỏ nhân tạo'],
      ['Sân 5B', 'football5', 'Cỏ nhân tạo'],
      ['Sân 5C', 'football5', 'Cỏ nhân tạo'],
      ['Sân 7', 'football7', 'Cỏ nhân tạo'],
    ],
  },
  {
    owner: 0,
    name: 'CLB Cầu lông Ánh Dương',
    address: '88 Cách Mạng Tháng 8',
    district: 'Quận 3',
    lat: 10.7795,
    lng: 106.686,
    description: 'Nhà thi đấu trong nhà, thảm chuẩn thi đấu, máy lạnh.',
    amenities: ['Gửi xe', 'Máy lạnh', 'Cho thuê vợt', 'Bán cầu', 'Phòng thay đồ'],
    open: 5,
    close: 22,
    autoConfirm: false,
    courts: [
      ['Sân 1', 'badminton', 'Thảm PVC'],
      ['Sân 2', 'badminton', 'Thảm PVC'],
      ['Sân 3', 'badminton', 'Thảm PVC'],
      ['Sân 4', 'badminton', 'Thảm PVC'],
      ['Bàn 1', 'tabletennis', ''],
    ],
  },
  {
    owner: 0,
    name: 'Pickleball Sunrise',
    address: '12 Nguyễn Hữu Thọ',
    district: 'Quận 7',
    lat: 10.737,
    lng: 106.701,
    description: 'Sân pickleball ngoài trời có mái che, hướng dẫn miễn phí cho người mới.',
    amenities: ['Gửi xe', 'Mái che', 'Cho thuê vợt', 'Nước uống'],
    open: 5,
    close: 22,
    autoConfirm: true,
    courts: [
      ['Sân P1', 'pickleball', 'Acrylic'],
      ['Sân P2', 'pickleball', 'Acrylic'],
      ['Sân P3', 'pickleball', 'Acrylic'],
    ],
  },
  {
    owner: 1,
    name: 'Tennis Hồ Xanh',
    address: '45 Phan Xích Long',
    district: 'Phú Nhuận',
    lat: 10.8,
    lng: 106.685,
    description: 'Sân tennis mặt cứng tiêu chuẩn, có HLV cá nhân theo yêu cầu.',
    amenities: ['Gửi xe', 'Huấn luyện viên', 'Phòng tắm', 'Căng tin'],
    open: 5,
    close: 22,
    autoConfirm: false,
    courts: [
      ['Sân T1', 'tennis', 'Hard court'],
      ['Sân T2', 'tennis', 'Hard court'],
    ],
  },
  {
    owner: 1,
    name: 'Trung tâm Thể thao Đại Dương',
    address: '300 Điện Biên Phủ',
    district: 'Bình Thạnh',
    lat: 10.801,
    lng: 106.711,
    description: 'Khu liên hợp đa môn: bóng rổ, bóng chuyền, cầu lông, bóng bàn.',
    amenities: ['Gửi xe', 'Máy lạnh', 'Căng tin', 'Phòng thay đồ', 'Wifi'],
    open: 6,
    close: 22,
    autoConfirm: true,
    courts: [
      ['Sân bóng rổ', 'basketball', 'Gỗ'],
      ['Sân bóng chuyền', 'volleyball', 'Gỗ'],
      ['Cầu lông A', 'badminton', 'Thảm'],
      ['Cầu lông B', 'badminton', 'Thảm'],
      ['Bàn bóng bàn 1', 'tabletennis', ''],
      ['Bàn bóng bàn 2', 'tabletennis', ''],
    ],
  },
  {
    owner: 1,
    name: 'Sân bóng Cỏ Xanh',
    address: '99 Quang Trung',
    district: 'Gò Vấp',
    lat: 10.834,
    lng: 106.665,
    description: 'Sân rộng, giá sinh viên, có trọng tài theo yêu cầu.',
    amenities: ['Gửi xe miễn phí', 'Trọng tài', 'Nước uống', 'Đèn đêm'],
    open: 6,
    close: 23,
    autoConfirm: false,
    courts: [
      ['Sân 1', 'football5', 'Cỏ nhân tạo'],
      ['Sân 2', 'football5', 'Cỏ nhân tạo'],
      ['Sân 7 người', 'football7', 'Cỏ nhân tạo'],
      ['Sân 11 người', 'football11', 'Cỏ nhân tạo'],
    ],
  },
  {
    owner: 2,
    name: 'Sân bóng Mini Bình Minh',
    address: '17 Võ Văn Ngân',
    district: 'Thủ Đức',
    lat: 10.85,
    lng: 106.77,
    description: 'Gần các trường đại học, giờ sáng giảm giá.',
    amenities: ['Gửi xe', 'Căng tin', 'Đèn đêm'],
    open: 6,
    close: 23,
    autoConfirm: true,
    courts: [
      ['Sân A', 'football5', 'Cỏ nhân tạo'],
      ['Sân B', 'football5', 'Cỏ nhân tạo'],
    ],
  },
  {
    owner: 2,
    name: 'Nhà thi đấu Phương Nam',
    address: '210 Tân Kỳ Tân Quý',
    district: 'Tân Bình',
    lat: 10.801,
    lng: 106.63,
    description: 'Nhà thi đấu mới khai trương, đang chờ duyệt.',
    amenities: ['Gửi xe', 'Máy lạnh'],
    open: 6,
    close: 22,
    autoConfirm: false,
    status: 'pending',
    courts: [
      ['Bóng chuyền 1', 'volleyball', 'Gỗ'],
      ['Bóng rổ 1', 'basketball', 'Gỗ'],
    ],
  },
];

export const PLAYER_NAMES = [
  'Phạm Minh Tuấn',
  'Võ Thị Hồng',
  'Đặng Quang Huy',
  'Bùi Thanh Long',
  'Hoàng Gia Bảo',
  'Ngô Phương Linh',
];
export const WALKIN_NAMES = [
  'Anh Khoa',
  'Chị Thảo',
  'Đội FC Bạn Bè',
  'Anh Dũng',
  'Team Công ty ABC',
  'Anh Phát',
  'Chị Ngọc',
  'Đội Sinh viên BK',
];
export const REVIEW_COMMENTS: Record<number, string[]> = {
  5: [
    'Sân đẹp, chủ sân nhiệt tình, sẽ quay lại!',
    'Mặt sân tốt, đèn sáng, giá hợp lý.',
    'Tuyệt vời, đặt qua app rất nhanh.',
  ],
  4: ['Sân ổn, chỗ gửi xe hơi chật.', 'Tốt, nhưng giờ cao điểm hơi đông.', 'Sạch sẽ, nhân viên thân thiện.'],
  3: ['Bình thường, mặt sân hơi cũ.', 'Tạm được, nhà vệ sinh cần cải thiện.'],
};

/** Tổ chức mẫu – thứ tự khớp với chỉ số `owner` của VENUES */
export const ORGANIZATIONS = [
  {
    name: 'Thành Công Sports',
    slug: 'thanhcong',
    tagline: 'Hệ thống sân bóng, cầu lông & pickleball tại TP.HCM',
    description:
      'Thành Công Sports vận hành 3 cụm sân tại Quận 10, Quận 3 và Quận 7 với hơn 10 sân tiêu chuẩn. Đặt sân online 24/7, xác nhận ngay.',
    logo: '⚽',
    color: '#0f9d58',
    phone: '0911111111',
    email: 'lienhe@thanhcong.vn',
    facebook: 'facebook.com/thanhcongsports',
  },
  {
    name: 'Đại Dương Sport Center',
    slug: 'daiduong',
    tagline: 'Thể thao cho cả gia đình – tennis, bóng rổ, cầu lông',
    description:
      'Chuỗi trung tâm thể thao đa năng với không gian rộng, có máy lạnh, phòng thay đồ và căn tin.',
    logo: '🌊',
    color: '#2563eb',
    phone: '0922222222',
    email: 'hello@daiduong.vn',
    facebook: '',
  },
  {
    name: 'Bình Minh Arena',
    slug: 'binhminh',
    tagline: 'Sân bóng mini & nhà thi đấu khu Tân Bình',
    description: 'Sân cỏ nhân tạo thế hệ mới, đèn LED chiếu sáng ban đêm.',
    logo: '🌅',
    color: '#ea580c',
    phone: '0933333333',
    email: '',
    facebook: '',
  },
];
