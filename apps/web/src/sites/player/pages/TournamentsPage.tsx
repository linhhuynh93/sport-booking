import type { Tournament, TournamentRegisterInput } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, MapPin, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/shared/auth/AuthProvider';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { dowLong, formatDate } from '@/shared/lib/date';
import { formatHourRange, formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Field, TextArea, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { Modal } from '@/shared/ui/Modal';
import { SportTag } from '@/shared/ui/Sport';
import { ChipGroup } from '@/shared/ui/Tabs';
import { playerApi, playerKeys } from '../api';
import { useLoginPrompt } from '../components/LoginPrompt';

export function TournamentsPage() {
  const { sports } = useMeta();
  const { user } = useAuth();
  const { requireLogin } = useLoginPrompt();
  const confirm = useConfirm();
  const [sport, setSport] = useState('');
  const [registering, setRegistering] = useState<Tournament | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: playerKeys.tournaments(sport),
    queryFn: () => playerApi.tournaments(sport || undefined),
  });
  const entries = useQuery({ queryKey: playerKeys.myEntries, queryFn: playerApi.myEntries, enabled: !!user });
  const cancel = useApiMutation((id: number) => playerApi.cancelEntry(id), {
    success: 'Đã huỷ đăng ký, lệ phí sẽ được hoàn 100%',
    invalidate: [playerKeys.tournamentsAll, playerKeys.myEntries],
  });

  return (
    <div className="container page">
      <div className="page-head">
        <span className="eyebrow">Giải đấu</span>
        <h1>Giải phong trào gần bạn</h1>
        <p className="muted">Đăng ký đội, đóng lệ phí online, nhận lịch thi đấu qua thông báo.</p>
      </div>
      <ChipGroup
        items={[
          { value: '', label: 'Tất cả' },
          ...Object.entries(sports).map(([value, s]) => ({ value, label: s.name })),
        ]}
        value={sport}
        onChange={setSport}
      />
      {isLoading && <Loading />}
      {!isLoading && data.length === 0 && (
        <EmptyState icon={Trophy} text="Chưa có giải đấu nào sắp diễn ra" />
      )}
      <div className="grid grid-3" style={{ marginTop: 16 }}>
        {data.map((t) => {
          const full = t.team_count >= t.max_teams;
          const entry = entries.data?.find((e) => e.tournament_id === t.id && e.status === 'registered');
          return (
            <div key={t.id} className="card tournament-card">
              <div className="row between">
                <SportTag sport={t.sport} />
                {t.status === 'open' && !full ? (
                  <Badge tone="green">Mở đăng ký</Badge>
                ) : (
                  <Badge tone="gray">{full ? 'Đã đủ đội' : 'Đóng đăng ký'}</Badge>
                )}
              </div>
              <h3 style={{ margin: '10px 0 4px' }}>{t.name}</h3>
              <div className="small muted">{t.org_name}</div>
              <div className="small" style={{ margin: '10px 0' }}>
                <div className="icon-text">
                  <CalendarDays size={14} /> {dowLong(t.date)}, {formatDate(t.date)} ·{' '}
                  {formatHourRange(t.start_hour, t.end_hour)}
                </div>
                <div className="icon-text">
                  <MapPin size={14} /> {t.venue_name}, {t.district}
                </div>
                <div className="icon-text">
                  <Users size={14} /> {t.team_count}/{t.max_teams} đội
                </div>
                {t.prize && (
                  <div className="icon-text">
                    <Trophy size={14} /> {t.prize}
                  </div>
                )}
              </div>
              {t.description && <p className="tiny faint">{t.description}</p>}
              <div className="row between" style={{ marginTop: 'auto' }}>
                <span className="price">{formatMoney(t.entry_fee)}</span>
                {entry ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      void confirm({
                        title: `Huỷ đăng ký ${entry.team_name}?`,
                        message: 'Lệ phí được hoàn 100% nếu huỷ trước ngày thi đấu ít nhất 1 ngày.',
                        confirmText: 'Huỷ đăng ký',
                        danger: true,
                      }).then((ok) => {
                        if (ok) cancel.mutate(entry.id);
                      });
                    }}
                  >
                    Đã đăng ký · Huỷ
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={t.status !== 'open' || full}
                    onClick={() => {
                      if (requireLogin()) setRegistering(t);
                    }}
                  >
                    Đăng ký đội
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {registering && (
        <RegisterModal
          tournament={registering}
          onClose={() => {
            setRegistering(null);
          }}
        />
      )}
    </div>
  );
}

function RegisterModal({ tournament, onClose }: { tournament: Tournament; onClose: () => void }) {
  const { user } = useAuth();
  const [form, setForm] = useState<TournamentRegisterInput>({
    team_name: '',
    phone: user?.phone ?? '',
    members: '',
  });
  const register = useApiMutation(() => playerApi.registerTournament(tournament.id, form), {
    success: 'Đăng ký thành công! Lịch thi đấu sẽ gửi qua thông báo.',
    invalidate: [playerKeys.tournamentsAll, playerKeys.myEntries],
    onSuccess: onClose,
  });
  return (
    <Modal
      title={`Đăng ký: ${tournament.name}`}
      onClose={onClose}
      footer={
        <Button
          block
          size="lg"
          loading={register.isPending}
          onClick={() => {
            register.mutate();
          }}
        >
          Thanh toán lệ phí & đăng ký · {formatMoney(tournament.entry_fee)}
        </Button>
      }
    >
      <Field label="Tên đội">
        <TextInput
          value={form.team_name}
          placeholder="VD: FC Văn Phòng"
          onChange={(e) => {
            setForm({ ...form, team_name: e.target.value });
          }}
        />
      </Field>
      <Field label="SĐT đội trưởng">
        <TextInput
          inputMode="tel"
          value={form.phone}
          onChange={(e) => {
            setForm({ ...form, phone: e.target.value });
          }}
        />
      </Field>
      <Field label="Thành viên" hint="Không bắt buộc – có thể bổ sung sau">
        <TextArea
          rows={3}
          value={form.members}
          placeholder="Mỗi người một dòng"
          onChange={(e) => {
            setForm({ ...form, members: e.target.value });
          }}
        />
      </Field>
      <p className="tiny faint" style={{ margin: 0 }}>
        Thanh toán qua ví điện tử / thẻ (mô phỏng). Huỷ trước ngày thi đấu 1 ngày được hoàn 100%.
      </p>
    </Modal>
  );
}
