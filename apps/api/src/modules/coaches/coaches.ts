/** Huấn luyện viên: hồ sơ HLV, đặt buổi học, sàn thu % học phí */
import type { Coach, CoachSession, CoachSessionStatus, MyCoaching } from '@sango/shared';
import { Router } from 'express';
import { execute, queryAll, queryOne } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { formatMoney, formatSlot } from '../../lib/format.js';
import { addDays, todayVN } from '../../lib/time.js';
import { dateSchema, hourSchema, idSchema, optional, parse, textSchema, z } from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { commissionOf } from '../bookings/pricing.js';
import { DISTRICTS, SPORTS } from '../catalog/catalog.js';
import { requireFeature } from '../features/features.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { settingsRepository } from '../settings/settings.repository.js';
import { usersRepository } from '../users/users.repository.js';

const COACH_SQL = `SELECT c.*, u.name, u.phone,
  (SELECT COUNT(*) FROM coach_sessions s WHERE s.coach_id = c.id AND s.status IN ('confirmed','completed'))
    AS session_count
  FROM coaches c JOIN users u ON u.id = c.user_id`;

const SESSION_SQL = `SELECT s.*, cu.name AS coach_name, cu.phone AS coach_phone, c.sport,
  su.name AS student_name, su.phone AS student_phone
  FROM coach_sessions s JOIN coaches c ON c.id = s.coach_id JOIN users cu ON cu.id = c.user_id
  JOIN users su ON su.id = s.user_id`;

const profileSchema = z.object({
  sport: z.string().refine((s) => s in SPORTS, 'Môn thể thao không hợp lệ'),
  district: z.string().refine((d) => DISTRICTS.includes(d), 'Vui lòng chọn quận/huyện'),
  bio: z.string().trim().min(20, 'Giới thiệu ít nhất 20 ký tự').max(1500),
  price_per_hour: z.coerce.number().int().min(50_000, 'Học phí tối thiểu 50.000đ/giờ').max(5_000_000),
  experience_years: z.coerce.number().int().min(0).max(60),
});
const sessionSchema = z.object({
  date: dateSchema,
  start_hour: hourSchema.refine((h) => h >= 5 && h <= 22, 'Giờ học từ 5h đến 22h'),
  hours: z.coerce.number().int().min(1).max(4),
  note: textSchema(300),
});

const findCoach = async (where: string, ...params: (string | number)[]): Promise<Coach | undefined> =>
  await queryOne<Coach>(`${COACH_SQL} WHERE ${where}`, ...params);

const findSession = async (id: number): Promise<CoachSession> =>
  (await queryOne<CoachSession>(`${SESSION_SQL} WHERE s.id = ?`, id)) ?? notFound('Không tìm thấy buổi học');

/** Chuyển trạng thái hợp lệ: [ai được làm, từ trạng thái nào] */
const TRANSITIONS: Record<
  Exclude<CoachSessionStatus, 'pending'>,
  { by: 'coach' | 'any'; from: CoachSessionStatus[] }
> = {
  confirmed: { by: 'coach', from: ['pending'] },
  completed: { by: 'coach', from: ['confirmed'] },
  cancelled: { by: 'any', from: ['pending', 'confirmed'] },
};

export const coachesService = {
  async mine(userId: number): Promise<MyCoaching> {
    const profile = (await findCoach('c.user_id = ?', userId)) ?? null;
    return {
      profile,
      teaching: profile
        ? await queryAll<CoachSession>(
            `${SESSION_SQL} WHERE s.coach_id = ? ORDER BY s.date DESC, s.start_hour DESC LIMIT 100`,
            profile.id,
          )
        : [],
      learning: await queryAll<CoachSession>(
        `${SESSION_SQL} WHERE s.user_id = ? ORDER BY s.date DESC, s.start_hour DESC LIMIT 100`,
        userId,
      ),
    };
  },

  async apply(userId: number, input: z.infer<typeof profileSchema>): Promise<void> {
    const existing = await findCoach('c.user_id = ?', userId);
    if (existing) {
      await execute(
        'UPDATE coaches SET sport=?, district=?, bio=?, price_per_hour=?, experience_years=? WHERE id = ?',
        input.sport,
        input.district,
        input.bio,
        input.price_per_hour,
        input.experience_years,
        existing.id,
      );
      return;
    }
    await execute(
      'INSERT INTO coaches(user_id, sport, district, bio, price_per_hour, experience_years) VALUES (?,?,?,?,?,?)',
      userId,
      input.sport,
      input.district,
      input.bio,
      input.price_per_hour,
      input.experience_years,
    );
    for (const adminId of await usersRepository.adminIds()) {
      await notificationsService.notify(
        adminId,
        '🎓 Hồ sơ HLV mới chờ duyệt',
        `Môn ${input.sport}, ${input.district}`,
        '/coaches',
      );
    }
  },

  async book(userId: number, coachId: number, input: z.infer<typeof sessionSchema>): Promise<void> {
    const coach =
      (await findCoach("c.id = ? AND c.status = 'active'", coachId)) ?? notFound('Không tìm thấy HLV');
    if (coach.user_id === userId) badRequest('Không thể tự đặt buổi học với chính mình');
    if (input.date < todayVN() || input.date > addDays(todayVN(), 60))
      badRequest('Ngày học không hợp lệ (trong 60 ngày tới)');
    const end = input.start_hour + input.hours;
    const clash = await queryOne(
      `SELECT 1 FROM coach_sessions WHERE coach_id = ? AND date = ? AND status IN ('pending','confirmed')
       AND start_hour < ? AND start_hour + hours > ?`,
      coach.id,
      input.date,
      end,
      input.start_hour,
    );
    if (clash) badRequest('HLV đã có lịch dạy vào giờ này, hãy chọn giờ khác');
    const price = coach.price_per_hour * input.hours;
    // học phí thanh toán online (mô phỏng); sàn giữ tiền và trả HLV khi đối soát
    await execute(
      `INSERT INTO coach_sessions(coach_id, user_id, date, start_hour, hours, price, commission, note)
       VALUES (?,?,?,?,?,?,?,?)`,
      coach.id,
      userId,
      input.date,
      input.start_hour,
      input.hours,
      price,
      commissionOf(price, settingsRepository.get().coach_commission_rate),
      input.note,
    );
    await notificationsService.notify(
      coach.user_id,
      '🎓 Có học viên đặt buổi học',
      `${formatSlot(input.date, input.start_hour, end)} · ${formatMoney(price)}. Vào mục HLV để xác nhận.`,
      '/coaches',
    );
  },

  async changeStatus(
    userId: number,
    sessionId: number,
    to: Exclude<CoachSessionStatus, 'pending'>,
  ): Promise<void> {
    const s = await findSession(sessionId);
    const coach = await findCoach('c.id = ?', s.coach_id);
    const isCoach = coach?.user_id === userId;
    if (!isCoach && s.user_id !== userId) return notFound('Không tìm thấy buổi học');
    const rule = TRANSITIONS[to];
    if (rule.by === 'coach' && !isCoach) badRequest('Chỉ HLV mới thực hiện được thao tác này');
    if (!rule.from.includes(s.status)) badRequest('Trạng thái buổi học không cho phép thao tác này');
    if (to === 'cancelled' && !isCoach && s.date <= todayVN()) badRequest('Chỉ huỷ được trước ngày học');
    await execute(
      `UPDATE coach_sessions SET status = ?${to === 'cancelled' ? ', commission = 0' : ''} WHERE id = ?`,
      to,
      s.id,
    );
    const other = isCoach ? s.user_id : (coach?.user_id ?? s.user_id);
    const label = {
      confirmed: '✅ HLV đã xác nhận buổi học',
      completed: '🏁 Buổi học đã hoàn thành',
      cancelled: '❌ Buổi học đã bị huỷ',
    }[to];
    await notificationsService.notify(
      other,
      label,
      `${formatSlot(s.date, s.start_hour, s.start_hour + s.hours)} – môn ${s.sport}.${to === 'cancelled' ? ' Học phí được hoàn 100%.' : ''}`,
      '/coaches',
    );
  },

  async revenueByDay(month: string): Promise<Record<string, number>> {
    const rows = await queryAll<{ d: string; amount: number }>(
      `SELECT date AS d, SUM(commission) AS amount FROM coach_sessions
       WHERE status IN ('confirmed','completed') AND substr(date, 1, 7) = ? GROUP BY date`,
      month,
    );
    return Object.fromEntries(rows.map((r) => [r.d, r.amount]));
  },
};

/** /api – người chơi & HLV */
export const coachesRouter = Router();
coachesRouter.use(['/coaches', '/coach-sessions', '/my/coaching'], requireFeature('coaches'));

coachesRouter.get('/coaches', async (req, res) => {
  const q = parse(
    z.object({ sport: optional(z.string().max(30)), district: optional(z.string().max(60)) }),
    req.query,
  );
  let where = "c.status = 'active'";
  const params: string[] = [];
  if (q.sport) {
    where += ' AND c.sport = ?';
    params.push(q.sport);
  }
  if (q.district) {
    where += ' AND c.district = ?';
    params.push(q.district);
  }
  res.json(await queryAll<Coach>(`${COACH_SQL} WHERE ${where} ORDER BY session_count DESC, c.id`, ...params));
});

coachesRouter.get('/my/coaching', requireAuth(), async (req, res) => {
  res.json(await coachesService.mine(currentUser(req).id));
});

coachesRouter.post('/coaches/apply', requireAuth(), async (req, res) => {
  await coachesService.apply(currentUser(req).id, parse(profileSchema, req.body));
  res.json({ ok: true });
});

coachesRouter.post('/coaches/:id/sessions', requireAuth(), async (req, res) => {
  await coachesService.book(
    currentUser(req).id,
    parse(idSchema, req.params.id),
    parse(sessionSchema, req.body),
  );
  res.json({ ok: true });
});

coachesRouter.post('/coach-sessions/:id/status', requireAuth(), async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['confirmed', 'completed', 'cancelled']) }), req.body);
  await coachesService.changeStatus(currentUser(req).id, parse(idSchema, req.params.id), status);
  res.json({ ok: true });
});

/** /api/admin/coaches */
export const adminCoachesRouter = Router();
adminCoachesRouter.use('/coaches', requireFeature('coaches'));

adminCoachesRouter.get('/coaches', async (_req, res) => {
  res.json(await queryAll<Coach>(`${COACH_SQL} ORDER BY c.status = 'pending' DESC, c.id DESC`));
});

adminCoachesRouter.post('/coaches/:id/status', async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['active', 'suspended']) }), req.body);
  const coach =
    (await findCoach('c.id = ?', parse(idSchema, req.params.id))) ?? notFound('Không tìm thấy HLV');
  await execute('UPDATE coaches SET status = ? WHERE id = ?', status, coach.id);
  await notificationsService.notify(
    coach.user_id,
    status === 'active' ? '🎓 Hồ sơ HLV đã được duyệt' : '⚠️ Hồ sơ HLV bị tạm ngưng',
    status === 'active'
      ? 'Học viên đã có thể tìm và đặt buổi học với bạn.'
      : 'Liên hệ SanGo để biết thêm chi tiết.',
    '/coaches',
  );
  res.json({ ok: true });
});
