/**
 * Tạo dữ liệu mẫu ở lần chạy đầu tiên (DB trống).
 * Tài khoản demo: xem README.md
 */
import { execute, queryOne, transaction } from '../connection.js';
import { hashPassword } from '../../lib/password.js';
import { addDays, isWeekend, todayVN } from '../../lib/time.js';
import { SPORTS } from '../../modules/catalog/catalog.js';
import { seedAds } from './ads.js';
import { seedBilling } from './billing.js';
import { ORGANIZATIONS, PLAYER_NAMES, REVIEW_COMMENTS, VENUES, WALKIN_NAMES } from './data.js';

interface SeedCourt {
  id: number;
  venueId: number;
  sport: string;
  open: number;
  close: number;
  price: number;
  peak: number;
  weekend: number;
}

/** Sinh số ngẫu nhiên có seed để dữ liệu mẫu ổn định giữa các lần reset */
function createRandom(seed: number): { next: () => number; pick: <T>(list: T[]) => T } {
  let state = seed;
  const next = (): number => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
  const pick = <T>(list: T[]): T => list[Math.floor(next() * list.length)] as T;
  return { next, pick };
}

const roundTo10k = (n: number): number => Math.round(n / 10_000) * 10_000;

function priceAt(court: SeedCourt, date: string, hour: number): number {
  if (isWeekend(date)) return court.weekend;
  if (hour >= 17 && hour < 22) return court.peak;
  return court.price;
}

export async function seedIfEmpty(): Promise<void> {
  const count = (await queryOne<{ n: number }>('SELECT COUNT(*) AS n FROM users'))?.n ?? 0;
  if (count > 0) return;
  console.info('Đang tạo dữ liệu mẫu...');
  await transaction(async () => {
    await seedAll();
  });
  console.info('Đã tạo dữ liệu mẫu.');
}

type Random = ReturnType<typeof createRandom>;
interface SeedPlayer {
  id: number;
  name: string;
  phone: string;
}
interface SeedBookings {
  completedOnline: { id: number; venueId: number; userId: number }[];
  futureOnline: { id: number; userId: number; sport: string; total: number }[];
}

async function seedAll(): Promise<void> {
  const random = createRandom(42);
  const today = todayVN();
  const { adminId, ownerIds, players } = await seedUsers();
  const orgIds = await seedOrganizations(ownerIds, players);
  const { venueIds, courts } = await seedVenues(ownerIds, orgIds, adminId);
  const bookings = await seedBookings(courts, players, random, today);
  await seedReviews(bookings.completedOnline, random, today);
  await seedMatches(bookings.futureOnline, random);
  await seedVouchers(venueIds[0] ?? null, today);
  await seedNotifications(adminId, players[0]);
  await seedBilling(orgIds, today);
  await seedAds(today);
}

async function seedUsers(): Promise<{ adminId: number; ownerIds: number[]; players: SeedPlayer[] }> {
  const insertUser = async (name: string, phone: string, password: string, role: string): Promise<number> =>
    (
      await execute(
        'INSERT INTO users(name, phone, password_hash, role) VALUES (?,?,?,?)',
        name,
        phone,
        hashPassword(password),
        role,
      )
    ).lastId;

  const adminId = await insertUser('Quản trị SanGo', '0900000000', 'admin123', 'admin');
  const ownerIds = [
    await insertUser('Nguyễn Văn Thành', '0911111111', 'owner123', 'owner'),
    await insertUser('Trần Thị Mai', '0922222222', 'owner123', 'owner'),
    await insertUser('Lê Quốc Nam', '0933333333', 'owner123', 'owner'),
  ];
  // SĐT: 0944444444, 0955555555, ... 0999999999
  const players: SeedPlayer[] = [];
  for (const [i, name] of PLAYER_NAMES.entries()) {
    const phone = `09${String(4 + i).repeat(8)}`;
    players.push({ id: await insertUser(name, phone, 'player123', 'player'), name, phone });
  }
  return { adminId, ownerIds, players };
}

/** 3 tổ chức mẫu, mỗi chủ sân 1 tổ chức; tổ chức đầu có thêm quản lý & nhân viên */
async function seedOrganizations(ownerIds: number[], players: SeedPlayer[]): Promise<number[]> {
  const orgIds: number[] = [];
  for (const [i, o] of ORGANIZATIONS.entries()) {
    orgIds.push(
      (
        await execute(
          `INSERT INTO organizations(name, slug, tagline, description, logo_emoji, brand_color, phone, email, facebook, bank_info)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
          o.name,
          o.slug,
          o.tagline,
          o.description,
          o.logo,
          o.color,
          o.phone,
          o.email,
          o.facebook,
          `Vietcombank - 0123400${String(i + 1)} - ${o.name.toUpperCase()}`,
        )
      ).lastId,
    );
  }
  const addMember = async (
    orgId: number | undefined,
    userId: number | undefined,
    role: string,
  ): Promise<void> => {
    if (orgId === undefined || userId === undefined) return;
    await execute(
      'INSERT INTO organization_members(organization_id, user_id, role) VALUES (?,?,?)',
      orgId,
      userId,
      role,
    );
  };
  for (const [i, ownerId] of ownerIds.entries()) {
    await addMember(orgIds[i], ownerId, 'owner');
  }
  // nhân sự mẫu: quản lý (tài khoản riêng) + nhân viên (là 1 người chơi kiêm nhân viên trực quầy)
  const managerId = (
    await execute(
      `INSERT INTO users(name, phone, password_hash, role) VALUES (?,?,?,'player')`,
      'Đỗ Quản Lý',
      '0901111111',
      hashPassword('staff123'),
    )
  ).lastId;
  const staffId = (
    await execute(
      `INSERT INTO users(name, phone, password_hash, role) VALUES (?,?,?,'player')`,
      'Lý Nhân Viên',
      '0902222222',
      hashPassword('staff123'),
    )
  ).lastId;
  await addMember(orgIds[0], managerId, 'manager');
  await addMember(orgIds[0], staffId, 'staff');
  await addMember(orgIds[1], players.at(-1)?.id, 'staff');
  return orgIds;
}

async function seedVenues(
  ownerIds: number[],
  orgIds: number[],
  adminId: number,
): Promise<{ venueIds: number[]; courts: SeedCourt[] }> {
  const courts: SeedCourt[] = [];
  const venueIds: number[] = [];
  for (const [index, v] of VENUES.entries()) {
    const venueId = (
      await execute(
        `INSERT INTO venues(organization_id, owner_id, name, address, district, lat, lng, description, amenities,
        open_hour, close_hour, phone, bank_info, auto_confirm, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        orgIds[v.owner] ?? null,
        ownerIds[v.owner] ?? adminId,
        v.name,
        v.address,
        v.district,
        v.lat,
        v.lng,
        v.description,
        JSON.stringify(v.amenities),
        v.open,
        v.close,
        `028${String(3_800_000 + index * 1_234).padStart(7, '0')}`,
        `Vietcombank - 01234${String(index + 1).padStart(5, '0')} - ${v.name.toUpperCase()}`,
        v.autoConfirm ? 1 : 0,
        v.status ?? 'active',
      )
    ).lastId;
    venueIds.push(venueId);
    for (const [name, sport, surface] of v.courts) {
      const price = SPORTS[sport]?.defaultPrice ?? 100_000;
      const peak = roundTo10k(price * 1.5);
      const weekend = roundTo10k(price * 1.6);
      const id = (
        await execute(
          'INSERT INTO courts(venue_id, name, sport, surface, price, peak_price, weekend_price) VALUES (?,?,?,?,?,?,?)',
          venueId,
          name,
          sport,
          surface,
          price,
          peak,
          weekend,
        )
      ).lastId;
      if (v.status !== 'pending') {
        courts.push({ id, venueId, sport, open: v.open, close: v.close, price, peak, weekend });
      }
    }
  }
  return { venueIds, courts };
}

/** Chọn khung giờ ngẫu nhiên (ưu tiên giờ cao điểm) chưa bị chiếm trong ngày */
function pickHours(court: SeedCourt, random: Random, usedHours: Set<number>): number[] | null {
  const start =
    random.next() < 0.6
      ? 17 + Math.floor(random.next() * 5)
      : court.open + Math.floor(random.next() * (court.close - court.open - 2));
  const isFootball = court.sport.startsWith('football');
  const length = isFootball ? 1 + (random.next() < 0.25 ? 1 : 0) : 1 + Math.floor(random.next() * 2);
  const end = Math.min(start + length, court.close);
  const hours = Array.from({ length: end - start }, (_, i) => start + i);
  if (hours.length === 0 || hours.some((h) => usedHours.has(h))) return null;
  hours.forEach((h) => usedHours.add(h));
  return hours;
}

/** Đơn đặt sân: 20 ngày trước → 6 ngày tới */
async function seedBookings(
  courts: SeedCourt[],
  players: SeedPlayer[],
  random: Random,
  today: string,
): Promise<SeedBookings> {
  let codeNumber = 1000;
  const result: SeedBookings = { completedOnline: [], futureOnline: [] };

  for (const court of courts) {
    for (let offset = -20; offset <= 6; offset++) {
      const date = addDays(today, offset);
      const usedHours = new Set<number>();
      const attempts = Math.floor(random.next() * (isWeekend(date) ? 6 : 4)) + (offset < 0 ? 1 : 0);

      for (let k = 0; k < attempts; k++) {
        const hours = pickHours(court, random, usedHours);
        if (!hours) continue;
        const start = hours[0] ?? 0;
        const end = start + hours.length;
        const total = hours.reduce((sum, h) => sum + priceAt(court, date, h), 0);
        const online = random.next() < 0.6;
        const player = random.pick(players);
        const status = pickStatus(offset, online, random.next);
        const paymentMethod = online ? random.pick(['cash', 'transfer', 'online']) : 'cash';
        const paymentStatus = status === 'completed' || paymentMethod === 'online' ? 'paid' : 'unpaid';
        const commission = online && status !== 'cancelled' ? Math.round(total * 0.1) : 0;
        const createdAt = `${addDays(date, -1 - Math.floor(random.next() * 3))} 09:00:00`;

        const id = (
          await execute(
            `INSERT INTO bookings(code, court_id, venue_id, user_id, customer_name, customer_phone, date, start_hour, end_hour,
            subtotal, total, commission, status, source, payment_method, payment_status, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            `SG${String(codeNumber++)}`,
            court.id,
            court.venueId,
            online ? player.id : null,
            online ? player.name : random.pick(WALKIN_NAMES),
            online ? player.phone : `09${String(Math.floor(10_000_000 + random.next() * 89_999_999))}`,
            date,
            start,
            end,
            total,
            total,
            commission,
            status,
            online ? 'online' : 'walkin',
            paymentMethod,
            paymentStatus,
            createdAt,
          )
        ).lastId;

        if (!online) continue;
        if (status === 'completed')
          result.completedOnline.push({ id, venueId: court.venueId, userId: player.id });
        if (offset >= 1 && status === 'confirmed') {
          result.futureOnline.push({ id, userId: player.id, sport: court.sport, total });
        }
      }
    }
  }
  return result;
}

async function seedReviews(
  completed: SeedBookings['completedOnline'],
  random: Random,
  today: string,
): Promise<void> {
  for (const b of completed) {
    if (random.next() > 0.35) continue;
    let rating = 3;
    if (random.next() < 0.55) rating = 5;
    else if (random.next() < 0.8) rating = 4;
    const reply = rating < 4 && random.next() < 0.7 ? 'Cảm ơn góp ý, sân sẽ cải thiện sớm ạ!' : null;
    await execute(
      'INSERT INTO reviews(venue_id, user_id, booking_id, rating, comment, reply, created_at) VALUES (?,?,?,?,?,?,?)',
      b.venueId,
      b.userId,
      b.id,
      rating,
      random.pick(REVIEW_COMMENTS[rating] ?? []),
      reply,
      `${today} 08:00:00`,
    );
  }
}

async function seedMatches(future: SeedBookings['futureOnline'], random: Random): Promise<void> {
  const hosts = new Set<number>();
  for (const b of future) {
    if (hosts.size >= 4 || hosts.has(b.userId)) continue;
    const findOpponent = b.sport.startsWith('football') && hosts.size % 2 === 0;
    hosts.add(b.userId);
    await execute(
      'INSERT INTO matches(booking_id, host_id, type, level, slots_needed, price_per_person, note) VALUES (?,?,?,?,?,?,?)',
      b.id,
      b.userId,
      findOpponent ? 'opponent' : 'players',
      random.pick(['Mới chơi', 'Trung bình', 'Khá']),
      findOpponent ? 1 : 3,
      findOpponent ? Math.round(b.total / 2) : Math.round(b.total / 4 / 1000) * 1000,
      findOpponent
        ? 'Đội mình 5 người, trình TB, tìm đội giao lưu vui vẻ, chia đôi tiền sân.'
        : 'Thiếu người, ai rảnh vào chơi cùng nhé, chia đều tiền sân.',
    );
  }
}

async function seedVouchers(firstVenueId: number | null, today: string): Promise<void> {
  const insertVoucher = async (
    venueId: number | null,
    code: string,
    description: string,
    type: string,
    values: [value: number, maxDiscount: number, minOrder: number, uses: number, days: number],
  ): Promise<void> => {
    const [value, maxDiscount, minOrder, uses, days] = values;
    await execute(
      `INSERT INTO vouchers(venue_id, code, description, type, value, max_discount, min_order, uses_left, valid_to)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      venueId,
      code,
      description,
      type,
      value,
      maxDiscount,
      minOrder,
      uses,
      addDays(today, days),
    );
  };
  await insertVoucher(
    null,
    'SANGO10',
    'Giảm 10% tối đa 50.000đ cho mọi sân',
    'percent',
    [10, 50_000, 100_000, 500, 60],
  );
  await insertVoucher(
    null,
    'NEWUSER',
    'Giảm 30.000đ cho đơn từ 150.000đ',
    'fixed',
    [30_000, 0, 150_000, 200, 30],
  );
  await insertVoucher(
    firstVenueId,
    'THANHCONG20',
    'Giảm 20% tại Sân bóng Thành Công',
    'percent',
    [20, 100_000, 0, 50, 30],
  );
}

async function seedNotifications(adminId: number, firstPlayer: SeedPlayer | undefined): Promise<void> {
  const insert = async (userId: number, title: string, body: string, link: string): Promise<void> => {
    await execute(
      'INSERT INTO notifications(user_id, title, body, link) VALUES (?,?,?,?)',
      userId,
      title,
      body,
      link,
    );
  };
  if (firstPlayer) {
    await insert(
      firstPlayer.id,
      'Chào mừng đến SanGo! ⚽',
      'Nhập mã SANGO10 để được giảm 10% cho lần đặt sân đầu tiên.',
      '/',
    );
  }
  await insert(adminId, 'Có cụm sân chờ duyệt', 'Nhà thi đấu Phương Nam đang chờ duyệt.', '/admin/venues');
}

function pickStatus(dayOffset: number, online: boolean, next: () => number): string {
  if (dayOffset < 0) {
    if (next() < 0.9) return 'completed';
    return next() < 0.5 ? 'cancelled' : 'no_show';
  }
  if (next() < 0.7 || !online) return 'confirmed';
  return 'pending';
}
