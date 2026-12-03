import type { Coach, CoachInput, CoachSession, CoachSessionInput, CoachSessionStatus } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { Award, GraduationCap, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/shared/auth/AuthProvider';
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
import { SportTag } from '@/shared/ui/Sport';
import { Tabs } from '@/shared/ui/Tabs';
import { playerApi, playerKeys } from '../api';
import { useLoginPrompt } from '../components/LoginPrompt';

type Tab = 'find' | 'mine';

const SESSION_STATUS: Record<CoachSessionStatus, [string, Tone]> = {
  pending: ['Chờ HLV xác nhận', 'orange'],
  confirmed: ['Đã xác nhận', 'green'],
  completed: ['Hoàn thành', 'blue'],
  cancelled: ['Đã huỷ', 'gray'],
};

export function CoachesPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'mine' && user ? 'mine' : 'find';
  return (
    <div className="container page">
      <h1>Huấn luyện viên</h1>
      <p className="muted">
        Học cùng HLV đã được SanGo xác minh. Thanh toán online, huỷ trước ngày học hoàn 100%.
      </p>
      <Tabs
        items={[
          { value: 'find', label: 'Tìm HLV' },
          ...(user ? [{ value: 'mine' as const, label: 'Lịch học & dạy của tôi' }] : []),
        ]}
        value={tab}
        onChange={(t) => {
          setParams(t === 'mine' ? { tab: 'mine' } : {});
        }}
      />
      {tab === 'find' ? <FindCoaches /> : <MyCoaching />}
    </div>
  );
}

function FindCoaches() {
  const { sports, districts } = useMeta();
  const { requireLogin } = useLoginPrompt();
  const [filter, setFilter] = useState({ sport: '', district: '' });
  const [booking, setBooking] = useState<Coach | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: playerKeys.coaches(filter),
    queryFn: () => playerApi.coaches(filter),
  });
  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}>
        <Select
          value={filter.sport}
          style={{ width: 'auto' }}
          onChange={(e) => {
            setFilter({ ...filter, sport: e.target.value });
          }}
        >
          <option value="">Mọi môn</option>
          {Object.entries(sports).map(([k, s]) => (
            <option key={k} value={k}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select
          value={filter.district}
          style={{ width: 'auto' }}
          onChange={(e) => {
            setFilter({ ...filter, district: e.target.value });
          }}
        >
          <option value="">Mọi khu vực</option>
          {districts.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
      </div>
      {isLoading && <Loading />}
      {!isLoading && data.length === 0 && <EmptyState icon={GraduationCap} text="Chưa có HLV phù hợp" />}
      <div className="grid grid-3">
        {data.map((c) => (
          <div key={c.id} className="card coach-card">
            <div className="row between">
              <SportTag sport={c.sport} />
              <span className="tiny faint">{c.session_count} buổi đã dạy</span>
            </div>
            <h3 style={{ margin: '10px 0 2px' }}>{c.name}</h3>
            <div className="small muted icon-text">
              <MapPin size={13} /> {c.district} · <Award size={13} /> {c.experience_years} năm kinh nghiệm
            </div>
            <p className="small" style={{ flex: 1 }}>
              {c.bio}
            </p>
            <div className="row between">
              <span>
                <span className="price">{formatMoney(c.price_per_hour)}</span>
                <span className="tiny faint">/giờ</span>
              </span>
              <Button
                size="sm"
                onClick={() => {
                  if (requireLogin()) setBooking(c);
                }}
              >
                Đặt buổi học
              </Button>
            </div>
          </div>
        ))}
      </div>
      {booking && (
        <BookCoachModal
          coach={booking}
          onClose={() => {
            setBooking(null);
          }}
        />
      )}
    </>
  );
}

function BookCoachModal({ coach, onClose }: { coach: Coach; onClose: () => void }) {
  const { today } = useMeta();
  const [form, setForm] = useState<CoachSessionInput>({ date: today, start_hour: 18, hours: 1, note: '' });
  const book = useApiMutation(() => playerApi.bookCoach(coach.id, form), {
    success: 'Đã đặt buổi học, chờ HLV xác nhận',
    invalidate: [playerKeys.myCoaching],
    onSuccess: onClose,
  });
  return (
    <Modal
      title={`Đặt buổi học với ${coach.name}`}
      onClose={onClose}
      footer={
        <Button
          block
          size="lg"
          loading={book.isPending}
          onClick={() => {
            book.mutate();
          }}
        >
          Thanh toán & đặt · {formatMoney(coach.price_per_hour * form.hours)}
        </Button>
      }
    >
      <div className="grid grid-3" style={{ gap: 10 }}>
        <Field label="Ngày">
          <TextInput
            type="date"
            min={today}
            value={form.date}
            onChange={(e) => {
              setForm({ ...form, date: e.target.value });
            }}
          />
        </Field>
        <Field label="Bắt đầu">
          <HourSelect
            from={5}
            to={22}
            value={form.start_hour}
            onChange={(h) => {
              setForm({ ...form, start_hour: h });
            }}
          />
        </Field>
        <Field label="Số giờ">
          <Select
            value={form.hours}
            onChange={(e) => {
              setForm({ ...form, hours: Number(e.target.value) });
            }}
          >
            {[1, 2, 3, 4].map((h) => (
              <option key={h} value={h}>
                {h} giờ
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Mục tiêu / ghi chú cho HLV">
        <TextArea
          rows={2}
          value={form.note}
          placeholder="VD: mới chơi, muốn sửa kỹ thuật đánh cầu trên tay"
          onChange={(e) => {
            setForm({ ...form, note: e.target.value });
          }}
        />
      </Field>
      <p className="tiny faint" style={{ margin: 0 }}>
        Địa điểm học do HLV hẹn với bạn sau khi xác nhận. Thanh toán qua ví điện tử / thẻ (mô phỏng).
      </p>
    </Modal>
  );
}

function MyCoaching() {
  const confirm = useConfirm();
  const [applying, setApplying] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: playerKeys.myCoaching, queryFn: playerApi.myCoaching });
  const change = useApiMutation(
    ({ id, status }: { id: number; status: Exclude<CoachSessionStatus, 'pending'> }) =>
      playerApi.coachSessionStatus(id, status),
    { success: 'Đã cập nhật buổi học', invalidate: [playerKeys.myCoaching] },
  );
  if (isLoading || !data) return <Loading />;
  const act = (s: CoachSession, status: Exclude<CoachSessionStatus, 'pending'>, title: string): void => {
    void confirm({
      title,
      message: status === 'cancelled' ? 'Học phí được hoàn 100% cho học viên.' : '',
      confirmText: title.replace('?', ''),
      danger: status === 'cancelled',
    }).then((ok) => {
      if (ok) change.mutate({ id: s.id, status });
    });
  };

  return (
    <>
      <div className="card">
        <div className="row between">
          <div>
            <h3 style={{ margin: 0 }}>Hồ sơ HLV của bạn</h3>
            {data.profile ? (
              <div className="small muted">
                {data.profile.status === 'active' && <Badge tone="green">Đang nhận học viên</Badge>}
                {data.profile.status === 'pending' && <Badge tone="orange">Chờ SanGo duyệt</Badge>}
                {data.profile.status === 'suspended' && <Badge tone="red">Tạm ngưng</Badge>}{' '}
                {formatMoney(data.profile.price_per_hour)}/giờ · {data.profile.district}
              </div>
            ) : (
              <div className="small muted">Bạn là HLV? Đăng hồ sơ để nhận học viên qua SanGo.</div>
            )}
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setApplying(true);
            }}
          >
            {data.profile ? 'Sửa hồ sơ' : 'Đăng ký làm HLV'}
          </Button>
        </div>
      </div>

      {data.profile && (
        <SessionList
          title="Học viên đặt với bạn"
          rows={data.teaching}
          who={(s) => `${s.student_name} · ${s.student_phone}`}
          actions={(s) => (
            <>
              {s.status === 'pending' && (
                <Button
                  size="sm"
                  onClick={() => {
                    act(s, 'confirmed', 'Nhận buổi học?');
                  }}
                >
                  Nhận
                </Button>
              )}
              {s.status === 'confirmed' && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    act(s, 'completed', 'Hoàn thành buổi học?');
                  }}
                >
                  Hoàn thành
                </Button>
              )}
              {(s.status === 'pending' || s.status === 'confirmed') && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    act(s, 'cancelled', 'Huỷ buổi học?');
                  }}
                >
                  Huỷ
                </Button>
              )}
            </>
          )}
        />
      )}
      <SessionList
        title="Buổi học bạn đã đặt"
        rows={data.learning}
        who={(s) => `HLV ${s.coach_name} · ${s.coach_phone}`}
        actions={(s) =>
          s.status === 'pending' || s.status === 'confirmed' ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                act(s, 'cancelled', 'Huỷ buổi học?');
              }}
            >
              Huỷ
            </Button>
          ) : null
        }
      />
      {applying && (
        <ApplyModal
          profile={data.profile}
          onClose={() => {
            setApplying(false);
          }}
        />
      )}
    </>
  );
}

function SessionList({
  title,
  rows,
  who,
  actions,
}: {
  title: string;
  rows: CoachSession[];
  who: (s: CoachSession) => string;
  actions: (s: CoachSession) => React.ReactNode;
}) {
  return (
    <div className="card">
      <h3>{title}</h3>
      {rows.length === 0 && <p className="small faint">Chưa có buổi học nào.</p>}
      {rows.map((s) => (
        <div key={s.id} className="list-row split">
          <div style={{ flex: 1 }}>
            <b>
              {formatDate(s.date)} · {formatHourRange(s.start_hour, s.start_hour + s.hours)}
            </b>{' '}
            <Badge tone={SESSION_STATUS[s.status][1]}>{SESSION_STATUS[s.status][0]}</Badge>
            <div className="small muted">
              {who(s)} · {formatMoney(s.price)}
            </div>
            {s.note && <div className="tiny faint">“{s.note}”</div>}
          </div>
          <div className="row nowrap">{actions(s)}</div>
        </div>
      ))}
    </div>
  );
}

function ApplyModal({ profile, onClose }: { profile: Coach | null; onClose: () => void }) {
  const { sports, districts } = useMeta();
  const [form, setForm] = useState<CoachInput>(
    profile ?? {
      sport: 'badminton',
      district: districts[0] ?? '',
      bio: '',
      price_per_hour: 200_000,
      experience_years: 1,
    },
  );
  const save = useApiMutation(() => playerApi.applyCoach(form), {
    success: profile ? 'Đã cập nhật hồ sơ' : 'Đã gửi hồ sơ, SanGo sẽ duyệt trong 24 giờ',
    invalidate: [playerKeys.myCoaching],
    onSuccess: onClose,
  });
  return (
    <Modal
      title={profile ? 'Sửa hồ sơ HLV' : 'Đăng ký làm huấn luyện viên'}
      onClose={onClose}
      footer={
        <Button
          loading={save.isPending}
          onClick={() => {
            save.mutate();
          }}
        >
          {profile ? 'Lưu' : 'Gửi hồ sơ'}
        </Button>
      }
    >
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Môn">
          <Select
            value={form.sport}
            onChange={(e) => {
              setForm({ ...form, sport: e.target.value });
            }}
          >
            {Object.entries(sports).map(([k, s]) => (
              <option key={k} value={k}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Khu vực dạy">
          <Select
            value={form.district}
            onChange={(e) => {
              setForm({ ...form, district: e.target.value });
            }}
          >
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
        </Field>
        <Field label="Học phí / giờ">
          <TextInput
            type="number"
            min={50000}
            step={10000}
            value={form.price_per_hour}
            onChange={(e) => {
              setForm({ ...form, price_per_hour: Number(e.target.value) });
            }}
          />
        </Field>
        <Field label="Số năm kinh nghiệm">
          <TextInput
            type="number"
            min={0}
            value={form.experience_years}
            onChange={(e) => {
              setForm({ ...form, experience_years: Number(e.target.value) });
            }}
          />
        </Field>
      </div>
      <Field label="Giới thiệu" hint="Thành tích, chứng chỉ, phương pháp dạy (ít nhất 20 ký tự)">
        <TextArea
          rows={4}
          value={form.bio}
          onChange={(e) => {
            setForm({ ...form, bio: e.target.value });
          }}
        />
      </Field>
      <p className="tiny faint" style={{ margin: 0 }}>
        SanGo giữ học phí và chuyển cho bạn khi đối soát, sau khi trừ phí nền tảng.
      </p>
    </Modal>
  );
}
