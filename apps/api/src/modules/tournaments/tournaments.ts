/** Giải đấu & sự kiện: chủ sân tổ chức, người chơi đăng ký đội, sàn thu % lệ phí */
import type { Tournament, TournamentEntry } from '@sango/shared';
import { Router } from 'express';
import { execute, queryAll, queryOne, sqlIdList, transaction } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { formatMoney } from '../../lib/format.js';
import { addDays, todayVN } from '../../lib/time.js';
import {
  dateSchema,
  hourSchema,
  idSchema,
  optional,
  parse,
  phoneSchema,
  textSchema,
  z,
} from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { commissionOf } from '../bookings/pricing.js';
import { SPORTS } from '../catalog/catalog.js';
import { requireFeature } from '../features/features.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { organizationsService } from '../organizations/organizations.service.js';
import { resolveSite } from '../organizations/site.js';
import { currentOrg, requirePerm } from '../owner/org-context.js';
import { orgVenueIds, ownVenue } from '../owner/ownership.js';
import { settingsRepository } from '../settings/settings.repository.js';

const LIST_SQL = `SELECT t.*, o.name AS org_name, v.name AS venue_name, v.district,
  (SELECT COUNT(*) FROM tournament_entries e WHERE e.tournament_id = t.id AND e.status = 'registered') AS team_count,
  EXISTS (SELECT 1 FROM tournament_entries e WHERE e.tournament_id = t.id AND e.user_id = ? AND e.status = 'registered')::int
    AS registered
  FROM tournaments t JOIN organizations o ON o.id = t.organization_id JOIN venues v ON v.id = t.venue_id`;

type Row = Omit<Tournament, 'registered'> & { registered: number };
const toTournament = (r: Row): Tournament => ({ ...r, registered: r.registered === 1 });

const ENTRY_SQL = `SELECT e.*, t.name AS tournament_name, u.name AS captain_name
  FROM tournament_entries e JOIN tournaments t ON t.id = e.tournament_id JOIN users u ON u.id = e.user_id`;

const tournamentSchema = z
  .object({
    venue_id: idSchema,
    name: z.string().trim().min(4, 'Tên giải quá ngắn').max(120),
    sport: z.string().refine((s) => s in SPORTS, 'Môn thể thao không hợp lệ'),
    date: dateSchema,
    start_hour: hourSchema,
    end_hour: hourSchema,
    description: textSchema(2000),
    entry_fee: z.coerce.number().int().min(0).max(50_000_000),
    max_teams: z.coerce.number().int().min(2).max(128),
    prize: textSchema(200),
    status: z.enum(['open', 'closed', 'cancelled']).default('open'),
  })
  .refine((t) => t.start_hour < t.end_hour, { error: 'Giờ thi đấu không hợp lệ', path: ['end_hour'] });

const registerSchema = z.object({
  team_name: z.string().trim().min(2, 'Tên đội quá ngắn').max(60),
  phone: phoneSchema,
  members: textSchema(500),
});

async function find(id: number, userId = 0): Promise<Tournament> {
  const row = await queryOne<Row>(`${LIST_SQL} WHERE t.id = ?`, userId, id);
  if (!row) return notFound('Không tìm thấy giải đấu');
  return toTournament(row);
}

export const tournamentsService = {
  async register(userId: number, id: number, input: z.infer<typeof registerSchema>): Promise<void> {
    const t = await find(id, userId);
    if (t.status !== 'open' || t.date < todayVN()) badRequest('Giải đã đóng đăng ký');
    if (t.registered) badRequest('Bạn đã đăng ký đội cho giải này');
    const commission = commissionOf(t.entry_fee, settingsRepository.get().tournament_commission_rate);
    await transaction(async () => {
      const n = (
        await queryOne<{ n: number }>(
          "SELECT COUNT(*) AS n FROM tournament_entries WHERE tournament_id = ? AND status = 'registered'",
          id,
        )
      )?.n;
      if ((n ?? 0) >= t.max_teams) badRequest('Giải đã đủ số đội');
      // lệ phí thanh toán online (mô phỏng cổng thanh toán)
      await execute(
        `INSERT INTO tournament_entries(tournament_id, user_id, team_name, phone, members, fee, commission)
         VALUES (?,?,?,?,?,?,?)`,
        id,
        userId,
        input.team_name,
        input.phone,
        input.members,
        t.entry_fee,
        commission,
      );
    });
    await organizationsService.notifyVenueTeam(t.venue_id, ['owner', 'manager'], {
      title: '🏆 Đội mới đăng ký giải',
      body: `${input.team_name} đăng ký ${t.name}.`,
      link: '/tournaments',
    });
    await notificationsService.notify(
      userId,
      '🏆 Đăng ký giải thành công',
      `${input.team_name} – ${t.name} ngày ${t.date}. Lệ phí ${formatMoney(t.entry_fee)} đã thanh toán.`,
      '/tournaments',
    );
  },

  /** Huỷ trước ngày thi đấu ít nhất 1 ngày → hoàn 100% lệ phí */
  async cancelEntry(userId: number, entryId: number): Promise<void> {
    const entry = await queryOne<TournamentEntry & { date: string }>(
      `SELECT e.*, t.date FROM tournament_entries e JOIN tournaments t ON t.id = e.tournament_id WHERE e.id = ?`,
      entryId,
    );
    if (entry?.user_id !== userId || entry.status !== 'registered') return notFound('Không tìm thấy đăng ký');
    if (entry.date < addDays(todayVN(), 1)) badRequest('Chỉ huỷ được trước ngày thi đấu ít nhất 1 ngày');
    await execute("UPDATE tournament_entries SET status = 'cancelled', commission = 0 WHERE id = ?", entryId);
  },

  async revenueByDay(month: string): Promise<Record<string, number>> {
    const rows = await queryAll<{ d: string; amount: number }>(
      `SELECT date(created_at, '+7 hours') AS d, SUM(commission) AS amount FROM tournament_entries
       WHERE status = 'registered' AND substr(date(created_at, '+7 hours'), 1, 7) = ? GROUP BY d`,
      month,
    );
    return Object.fromEntries(rows.map((r) => [r.d, r.amount]));
  },
};

/** /api/tournaments – người chơi */
export const tournamentsRouter = Router();
tournamentsRouter.use(
  ['/tournaments', '/tournament-entries', '/my/tournament-entries'],
  requireFeature('tournaments'),
);

tournamentsRouter.get('/tournaments', async (req, res) => {
  const { sport } = parse(z.object({ sport: optional(z.string().max(30)) }), req.query);
  const site = await resolveSite(req);
  const params: (string | number)[] = [req.user?.id ?? 0, addDays(todayVN(), -1)];
  let where = "t.status != 'cancelled' AND t.date >= ?";
  if (sport) {
    where += ' AND t.sport = ?';
    params.push(sport);
  }
  if (site) {
    where += ' AND t.organization_id = ?';
    params.push(site.id);
  }
  res.json(
    (await queryAll<Row>(`${LIST_SQL} WHERE ${where} ORDER BY t.date, t.start_hour`, ...params)).map(
      toTournament,
    ),
  );
});

tournamentsRouter.post('/tournaments/:id/register', requireAuth(), async (req, res) => {
  await tournamentsService.register(
    currentUser(req).id,
    parse(idSchema, req.params.id),
    parse(registerSchema, req.body),
  );
  res.json({ ok: true });
});

tournamentsRouter.get('/my/tournament-entries', requireAuth(), async (req, res) => {
  res.json(
    await queryAll<TournamentEntry>(
      `${ENTRY_SQL} WHERE e.user_id = ? ORDER BY e.id DESC`,
      currentUser(req).id,
    ),
  );
});

tournamentsRouter.post('/tournament-entries/:id/cancel', requireAuth(), async (req, res) => {
  await tournamentsService.cancelEntry(currentUser(req).id, parse(idSchema, req.params.id));
  res.json({ ok: true });
});

/** /api/owner/tournaments – chủ sân */
export const ownerTournamentsRouter = Router();
ownerTournamentsRouter.use('/tournaments', requireFeature('tournaments'), requirePerm('tournaments'));

ownerTournamentsRouter.get('/tournaments', async (req, res) => {
  const ids = await orgVenueIds(currentOrg(req));
  res.json(
    (await queryAll<Row>(`${LIST_SQL} WHERE t.venue_id IN (${sqlIdList(ids)}) ORDER BY t.date DESC`, 0)).map(
      toTournament,
    ),
  );
});

ownerTournamentsRouter.post('/tournaments', async (req, res) => {
  const ctx = currentOrg(req);
  const t = parse(tournamentSchema, req.body);
  await ownVenue(ctx, t.venue_id);
  if (t.date < todayVN()) badRequest('Ngày thi đấu đã qua');
  const id = (
    await execute(
      `INSERT INTO tournaments(organization_id, venue_id, name, sport, date, start_hour, end_hour, description,
      entry_fee, max_teams, prize, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      ctx.org.id,
      t.venue_id,
      t.name,
      t.sport,
      t.date,
      t.start_hour,
      t.end_hour,
      t.description,
      t.entry_fee,
      t.max_teams,
      t.prize,
      t.status,
    )
  ).lastId;
  res.json({ id });
});

ownerTournamentsRouter.put('/tournaments/:id', async (req, res) => {
  const ctx = currentOrg(req);
  const current = await find(parse(idSchema, req.params.id));
  await ownVenue(ctx, current.venue_id);
  const t = parse(tournamentSchema, req.body);
  await ownVenue(ctx, t.venue_id);
  await execute(
    `UPDATE tournaments SET venue_id=?, name=?, sport=?, date=?, start_hour=?, end_hour=?, description=?,
      entry_fee=?, max_teams=?, prize=?, status=? WHERE id = ?`,
    t.venue_id,
    t.name,
    t.sport,
    t.date,
    t.start_hour,
    t.end_hour,
    t.description,
    t.entry_fee,
    t.max_teams,
    t.prize,
    t.status,
    current.id,
  );
  // huỷ giải → hoàn lệ phí cho mọi đội
  if (t.status === 'cancelled' && current.status !== 'cancelled') {
    const entries = await queryAll<{ user_id: number }>(
      "SELECT user_id FROM tournament_entries WHERE tournament_id = ? AND status = 'registered'",
      current.id,
    );
    await execute(
      "UPDATE tournament_entries SET status = 'cancelled', commission = 0 WHERE tournament_id = ? AND status = 'registered'",
      current.id,
    );
    for (const e of entries) {
      await notificationsService.notify(
        e.user_id,
        '❌ Giải đấu bị huỷ',
        `${current.name} đã bị huỷ. Lệ phí sẽ được hoàn 100%.`,
        '/tournaments',
      );
    }
  }
  res.json({ ok: true });
});

ownerTournamentsRouter.get('/tournaments/:id/entries', async (req, res) => {
  const t = await find(parse(idSchema, req.params.id));
  await ownVenue(currentOrg(req), t.venue_id);
  res.json(await queryAll<TournamentEntry>(`${ENTRY_SQL} WHERE e.tournament_id = ? ORDER BY e.id`, t.id));
});
