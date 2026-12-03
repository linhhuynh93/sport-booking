/**
 * Dữ liệu mẫu cho chức năng giai đoạn 2–3 và phân quyền chi tiết.
 * Chạy cả trên DB cũ: mỗi phần chỉ tạo khi bảng tương ứng còn trống.
 */
import { execute, queryAll, queryOne, transaction } from '../connection.js';
import { hashPassword } from '../../lib/password.js';
import { addDays, todayVN } from '../../lib/time.js';

const count = (table: string): number =>
  queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)?.n ?? 0;
const userId = (phone: string): number | undefined =>
  queryOne<{ id: number }>('SELECT id FROM users WHERE phone = ?', phone)?.id;

export function seedGrowthIfEmpty(): void {
  if (count('users') === 0) return;
  transaction(() => {
    const today = todayVN();
    seedAddons();
    seedAffiliate();
    seedTournaments(today);
    seedCoaches(today);
    seedCorporate();
    seedPlus(today);
    seedAccess();
  });
}

function seedAddons(): void {
  if (count('venue_addons')) return;
  const venues = queryAll<{ id: number; sports: string }>(
    `SELECT v.id, GROUP_CONCAT(DISTINCT c.sport) AS sports FROM venues v JOIN courts c ON c.venue_id = v.id
     WHERE v.status = 'active' GROUP BY v.id`,
  );
  const bySport: Record<string, [string, number][]> = {
    football: [
      ['Thuê bóng', 20_000],
      ['Thuê áo bib (10 cái)', 30_000],
      ['Trọng tài', 150_000],
    ],
    badminton: [
      ['Thuê vợt', 30_000],
      ['Ống cầu (12 quả)', 220_000],
    ],
    tennis: [
      ['Thuê vợt', 50_000],
      ['Bóng tennis (3 quả)', 90_000],
      ['Nhặt bóng', 80_000],
    ],
    pickleball: [
      ['Thuê vợt pickleball', 40_000],
      ['Bóng pickleball', 30_000],
    ],
  };
  for (const v of venues) {
    const items: [string, number][] = [
      ['Nước suối (thùng 24 chai)', 120_000],
      ['Quay video trận (1 giờ)', 100_000],
    ];
    for (const sport of v.sports.split(',')) items.unshift(...(bySport[sport] ?? []));
    for (const [name, price] of items.slice(0, 5)) {
      execute('INSERT INTO venue_addons(venue_id, name, price) VALUES (?,?,?)', v.id, name, price);
    }
  }
}

function seedAffiliate(): void {
  if (count('affiliate_products')) return;
  const items: [string | null, string, string, number, string][] = [
    ['badminton', 'Vợt cầu lông carbon 4U', 'Shopee', 890_000, 'https://example.com/shopee/vot-cau-long'],
    [
      'badminton',
      'Giày cầu lông chống lật cổ chân',
      'Tiki',
      1_250_000,
      'https://example.com/tiki/giay-cau-long',
    ],
    ['football', 'Giày đá bóng sân cỏ nhân tạo TF', 'Lazada', 690_000, 'https://example.com/lazada/giay-tf'],
    ['football', 'Bóng đá số 5 khâu tay', 'Shopee', 320_000, 'https://example.com/shopee/bong-da'],
    ['tennis', 'Vợt tennis 285g cho người mới', 'Tiki', 1_890_000, 'https://example.com/tiki/vot-tennis'],
    [
      'pickleball',
      'Bộ 2 vợt pickleball + 4 bóng',
      'Shopee',
      750_000,
      'https://example.com/shopee/pickleball',
    ],
    [null, 'Băng gối thể thao co giãn', 'Lazada', 145_000, 'https://example.com/lazada/bang-goi'],
  ];
  items.forEach(([sport, name, merchant, price, url], i) => {
    execute(
      'INSERT INTO affiliate_products(sport, name, merchant, price, url, commission_rate, clicks) VALUES (?,?,?,?,?,?,?)',
      sport,
      name,
      merchant,
      price,
      url,
      merchant === 'Tiki' ? 6 : 4,
      [214, 87, 160, 132, 41, 95, 58][i] ?? 0,
    );
  });
}

function seedTournaments(today: string): void {
  if (count('tournaments')) return;
  const venues = queryAll<{ id: number; organization_id: number; sport: string }>(
    `SELECT v.id, v.organization_id, MIN(c.sport) AS sport FROM venues v JOIN courts c ON c.venue_id = v.id
     WHERE v.status = 'active' AND v.organization_id IS NOT NULL GROUP BY v.id ORDER BY v.id LIMIT 3`,
  );
  const players = queryAll<{ id: number; phone: string; name: string }>(
    "SELECT id, phone, name FROM users WHERE role = 'player' ORDER BY id LIMIT 6",
  );
  const names = ['Giải phong trào mùa hè', 'Cúp giao hữu cuối tuần', 'Giải đôi nam nữ mở rộng'];
  venues.forEach((v, i) => {
    const fee = [500_000, 300_000, 200_000][i] ?? 300_000;
    const id = execute(
      `INSERT INTO tournaments(organization_id, venue_id, name, sport, date, start_hour, end_hour, description,
        entry_fee, max_teams, prize) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      v.organization_id,
      v.id,
      names[i] ?? 'Giải giao hữu',
      v.sport,
      addDays(today, 10 + i * 7),
      7,
      17,
      'Thi đấu vòng bảng buổi sáng, loại trực tiếp buổi chiều. Có nước uống và trọng tài.',
      fee,
      [16, 8, 12][i] ?? 8,
      ['Cúp + 5.000.000đ', 'Cúp + 2.000.000đ', 'Huy chương + quà tặng'][i] ?? '',
    ).lastId;
    players.slice(0, 4 - i).forEach((p, j) => {
      execute(
        `INSERT INTO tournament_entries(tournament_id, user_id, team_name, phone, members, fee, commission)
         VALUES (?,?,?,?,?,?,?)`,
        id,
        p.id,
        `Đội ${p.name.split(' ').pop() ?? ''} ${String(j + 1)}`,
        p.phone,
        '',
        fee,
        Math.round(fee * 0.1),
      );
    });
  });
}

function seedCoaches(today: string): void {
  if (count('coaches')) return;
  const coachA = userId('0944444444');
  const coachB = userId('0955555555');
  const students = queryAll<{ id: number }>(
    "SELECT id FROM users WHERE role = 'player' ORDER BY id LIMIT 6 OFFSET 2",
  );
  if (!coachA || !coachB) return;
  const a = execute(
    `INSERT INTO coaches(user_id, sport, district, bio, price_per_hour, experience_years, status)
     VALUES (?,?,?,?,?,?,'active')`,
    coachA,
    'badminton',
    'Quận 7',
    'Cựu vận động viên cầu lông thành phố, 8 năm dạy kèm 1-1 và nhóm nhỏ. Chuyên sửa kỹ thuật cầm vợt, bộ chân.',
    250_000,
    8,
  ).lastId;
  execute(
    `INSERT INTO coaches(user_id, sport, district, bio, price_per_hour, experience_years, status)
     VALUES (?,?,?,?,?,?,'pending')`,
    coachB,
    'tennis',
    'Quận 2',
    'Huấn luyện viên tennis có chứng chỉ, dạy người mới bắt đầu và trẻ em từ 6 tuổi.',
    400_000,
    5,
  );
  students.forEach((s, i) => {
    const date = addDays(today, i - 3);
    let status = i % 2 ? 'confirmed' : 'pending';
    if (date < today) status = 'completed';
    execute(
      `INSERT INTO coach_sessions(coach_id, user_id, date, start_hour, hours, price, commission, note, status)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      a,
      s.id,
      date,
      18,
      2,
      500_000,
      75_000,
      '',
      status,
    );
  });
}

function seedCorporate(): void {
  if (count('corporate_accounts')) return;
  const id = execute(
    `INSERT INTO corporate_accounts(name, tax_code, contact_name, contact_phone, email, credit)
     VALUES (?,?,?,?,?,?)`,
    'Công ty TNHH Phần mềm Sao Việt (demo)',
    '0312345678',
    'Phạm Thu Hà',
    '0901234567',
    'hr@example.com',
    4_750_000,
  ).lastId;
  execute(
    'INSERT INTO corporate_topups(account_id, amount, fee, note) VALUES (?,?,?,?)',
    id,
    5_000_000,
    250_000,
    'Nạp quý 3',
  );
  for (const phone of ['0966666666', '0977777777']) {
    const uid = userId(phone);
    if (uid) execute('INSERT INTO corporate_members(account_id, user_id) VALUES (?,?)', id, uid);
  }
}

function seedPlus(today: string): void {
  if (count('plus_orders')) return;
  const uid = userId('0944444444');
  if (!uid) return;
  execute(
    'INSERT INTO plus_orders(code, user_id, months, amount) VALUES (?,?,?,?)',
    'PLDEMO1',
    uid,
    1,
    49_000,
  );
  execute('UPDATE users SET plus_until = ? WHERE id = ?', addDays(today, 20), uid);
}

/** Vai trò admin phụ + vai trò tuỳ chỉnh của tổ chức đầu tiên */
function seedAccess(): void {
  if (!count('admin_roles')) {
    const support = execute(
      'INSERT INTO admin_roles(name, permissions) VALUES (?,?)',
      'Chăm sóc khách hàng',
      JSON.stringify(['dashboard', 'users', 'bookings', 'reviews', 'venues']),
    ).lastId;
    execute(
      'INSERT INTO admin_roles(name, permissions) VALUES (?,?)',
      'Kế toán',
      JSON.stringify(['dashboard', 'revenue', 'invoices', 'payouts', 'corporate']),
    );
    if (!userId('0908888888')) {
      execute(
        "INSERT INTO users(name, phone, password_hash, role, admin_role_id) VALUES (?,?,?,'admin',?)",
        'Võ Minh CSKH',
        '0908888888',
        hashPassword('admin123'),
        support,
      );
    }
  }
  if (!count('org_custom_roles')) {
    const org = queryOne<{ id: number }>('SELECT id FROM organizations ORDER BY id LIMIT 1');
    const staff = userId('0902222222');
    if (!org) return;
    const roleId = execute(
      'INSERT INTO org_custom_roles(organization_id, name, permissions) VALUES (?,?,?)',
      org.id,
      'Thu ngân',
      JSON.stringify(['schedule', 'bookings.view', 'bookings.walkin', 'bookings.payment', 'customers']),
    ).lastId;
    const venue = queryOne<{ id: number }>(
      'SELECT id FROM venues WHERE organization_id = ? ORDER BY id LIMIT 1',
      org.id,
    );
    if (staff && venue) {
      execute(
        'UPDATE organization_members SET custom_role_id = ? WHERE organization_id = ? AND user_id = ?',
        roleId,
        org.id,
        staff,
      );
      execute(
        'INSERT OR IGNORE INTO member_venues(organization_id, user_id, venue_id) VALUES (?,?,?)',
        org.id,
        staff,
        venue.id,
      );
    }
  }
}
