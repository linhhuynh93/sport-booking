import type { Tournament, TournamentInput, TournamentStatus } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDate } from '@/shared/lib/date';
import { formatHourRange, formatMoney } from '@/shared/lib/format';
import { Badge, type Tone } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Field, HourSelect, Select, TextArea, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { Modal } from '@/shared/ui/Modal';
import { ownerApi, ownerKeys } from '../api';
import { useOwnerVenues } from '../components/useOwnerVenues';

const STATUS: Record<TournamentStatus, [string, Tone]> = {
  open: ['Mở đăng ký', 'green'],
  closed: ['Đóng đăng ký', 'blue'],
  cancelled: ['Đã huỷ', 'red'],
};

export function TournamentsPage() {
  const { settings } = useMeta();
  const [editing, setEditing] = useState<Tournament | 'new' | null>(null);
  const [viewing, setViewing] = useState<Tournament | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: ownerKeys.tournaments,
    queryFn: ownerApi.tournaments,
  });

  return (
    <>
      <PageHeader
        title="Giải đấu"
        sub={`Tổ chức giải phong trào, thu lệ phí online. SanGo thu ${String(settings.tournament_commission_rate)}% lệ phí.`}
      >
        <Button
          onClick={() => {
            setEditing('new');
          }}
        >
          <Plus size={17} /> Tạo giải
        </Button>
      </PageHeader>
      <div className="card table-card">
        {isLoading && <Loading />}
        {!isLoading && data.length === 0 && <EmptyState icon={Trophy} text="Chưa có giải đấu nào" />}
        {data.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Giải</th>
                  <th>Thời gian</th>
                  <th className="right">Lệ phí</th>
                  <th className="right">Đội</th>
                  <th className="right">Thu về</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((t) => (
                  <tr key={t.id}>
                    <td style={{ minWidth: 200 }}>
                      <b>{t.name}</b>
                      <div className="tiny faint">
                        {t.venue_name} · {t.prize || 'Chưa công bố giải thưởng'}
                      </div>
                    </td>
                    <td className="small nowrap">
                      {formatDate(t.date)}
                      <div className="faint">{formatHourRange(t.start_hour, t.end_hour)}</div>
                    </td>
                    <td className="right num nowrap">{formatMoney(t.entry_fee)}</td>
                    <td className="right num">
                      {t.team_count}/{t.max_teams}
                    </td>
                    <td className="right num nowrap">
                      {formatMoney(
                        Math.round(
                          (t.entry_fee * t.team_count * (100 - settings.tournament_commission_rate)) / 100,
                        ),
                      )}
                    </td>
                    <td>
                      <Badge tone={STATUS[t.status][1]}>{STATUS[t.status][0]}</Badge>
                    </td>
                    <td className="right nowrap">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setViewing(t);
                        }}
                      >
                        <Users size={14} /> Đội
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditing(t);
                        }}
                      >
                        Sửa
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editing && (
        <TournamentFormModal
          tournament={editing === 'new' ? undefined : editing}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
      {viewing && (
        <EntriesModal
          tournament={viewing}
          onClose={() => {
            setViewing(null);
          }}
        />
      )}
    </>
  );
}

function TournamentFormModal({ tournament, onClose }: { tournament?: Tournament; onClose: () => void }) {
  const { today, sports } = useMeta();
  const confirm = useConfirm();
  const { venues } = useOwnerVenues();
  const [form, setForm] = useState<TournamentInput>(
    tournament ?? {
      venue_id: venues[0]?.id ?? 0,
      name: '',
      sport: venues[0]?.courts[0]?.sport ?? 'football',
      date: today,
      start_hour: 7,
      end_hour: 17,
      description: '',
      entry_fee: 300_000,
      max_teams: 8,
      prize: '',
      status: 'open',
    },
  );
  const save = useApiMutation(
    async () => {
      if (tournament) await ownerApi.updateTournament(tournament.id, form);
      else await ownerApi.createTournament(form);
    },
    { success: 'Đã lưu giải đấu', invalidate: [ownerKeys.tournaments], onSuccess: onClose },
  );
  const set = <K extends keyof TournamentInput>(key: K, value: TournamentInput[K]): void => {
    setForm({ ...form, [key]: value });
  };
  const submit = (): void => {
    if (tournament && form.status === 'cancelled' && tournament.status !== 'cancelled') {
      void confirm({
        title: 'Huỷ giải đấu?',
        message: `${String(tournament.team_count)} đội đã đăng ký sẽ được hoàn 100% lệ phí và nhận thông báo huỷ.`,
        confirmText: 'Huỷ giải',
        danger: true,
      }).then((ok) => {
        if (ok) save.mutate();
      });
      return;
    }
    save.mutate();
  };

  return (
    <Modal
      title={tournament ? 'Sửa giải đấu' : 'Tạo giải đấu'}
      onClose={onClose}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Lưu
          </Button>
        </>
      }
    >
      <Field label="Tên giải">
        <TextInput
          value={form.name}
          placeholder="VD: Giải bóng đá phong trào mùa hè"
          onChange={(e) => {
            set('name', e.target.value);
          }}
        />
      </Field>
      <div className="grid grid-3" style={{ gap: 10 }}>
        <Field label="Cụm sân">
          <Select
            value={form.venue_id}
            onChange={(e) => {
              set('venue_id', Number(e.target.value));
            }}
          >
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Môn">
          <Select
            value={form.sport}
            onChange={(e) => {
              set('sport', e.target.value);
            }}
          >
            {Object.entries(sports).map(([key, s]) => (
              <option key={key} value={key}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ngày thi đấu">
          <TextInput
            type="date"
            value={form.date}
            min={today}
            onChange={(e) => {
              set('date', e.target.value);
            }}
          />
        </Field>
        <Field label="Bắt đầu">
          <HourSelect
            value={form.start_hour}
            onChange={(h) => {
              set('start_hour', h);
            }}
          />
        </Field>
        <Field label="Kết thúc">
          <HourSelect
            value={form.end_hour}
            onChange={(h) => {
              set('end_hour', h);
            }}
          />
        </Field>
        <Field label="Trạng thái">
          <Select
            value={form.status}
            onChange={(e) => {
              set('status', e.target.value as TournamentStatus);
            }}
          >
            {(Object.keys(STATUS) as TournamentStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS[s][0]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Lệ phí mỗi đội">
          <TextInput
            type="number"
            min={0}
            step={10000}
            value={form.entry_fee}
            onChange={(e) => {
              set('entry_fee', Number(e.target.value));
            }}
          />
        </Field>
        <Field label="Số đội tối đa">
          <TextInput
            type="number"
            min={2}
            max={128}
            value={form.max_teams}
            onChange={(e) => {
              set('max_teams', Number(e.target.value));
            }}
          />
        </Field>
        <Field label="Giải thưởng">
          <TextInput
            value={form.prize}
            placeholder="Cúp + 5.000.000đ"
            onChange={(e) => {
              set('prize', e.target.value);
            }}
          />
        </Field>
      </div>
      <Field label="Thể lệ / mô tả">
        <TextArea
          rows={3}
          value={form.description}
          onChange={(e) => {
            set('description', e.target.value);
          }}
        />
      </Field>
    </Modal>
  );
}

function EntriesModal({ tournament, onClose }: { tournament: Tournament; onClose: () => void }) {
  const { data = [], isLoading } = useQuery({
    queryKey: ownerKeys.entries(tournament.id),
    queryFn: () => ownerApi.tournamentEntries(tournament.id),
  });
  return (
    <Modal title={`Đội đăng ký – ${tournament.name}`} onClose={onClose} wide>
      {isLoading && <Loading />}
      {!isLoading && data.length === 0 && <p className="faint">Chưa có đội nào đăng ký.</p>}
      {data.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th>Đội</th>
              <th>Đội trưởng</th>
              <th>Thành viên</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {data.map((e) => (
              <tr key={e.id}>
                <td>
                  <b>{e.team_name}</b>
                </td>
                <td className="small">
                  {e.captain_name}
                  <div className="faint">{e.phone}</div>
                </td>
                <td className="small muted">{e.members || '—'}</td>
                <td>
                  {e.status === 'registered' ? (
                    <Badge tone="green">Đã đóng phí</Badge>
                  ) : (
                    <Badge>Đã huỷ</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
