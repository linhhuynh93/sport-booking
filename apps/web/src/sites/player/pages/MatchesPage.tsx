import type { MatchView } from '@sango/shared';
import { Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/shared/auth/AuthProvider';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Field, Select, TextArea } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { Loading } from '@/shared/ui/Spinner';
import { Tabs } from '@/shared/ui/Tabs';
import { playerApi, playerKeys } from '../api';
import { useLoginPrompt } from '../components/LoginPrompt';
import { MatchCard } from '../components/MatchCard';
import { MyMatchesPanel } from '../components/MyMatchesPanel';

type Tab = 'open' | 'mine';

export function MatchesPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'mine' && user ? 'mine' : 'open';

  return (
    <div className="container page">
      <h1>Ghép kèo</h1>
      <p className="muted">Thiếu người? Tìm đồng đội hoặc đội đối cùng trình độ để chia tiền sân.</p>
      <Tabs
        items={[
          { value: 'open', label: 'Kèo đang mở' },
          ...(user ? [{ value: 'mine' as const, label: 'Kèo của tôi' }] : []),
        ]}
        value={tab}
        onChange={(t) => {
          setParams(t === 'mine' ? { tab: 'mine' } : {});
        }}
      />
      {tab === 'open' ? <OpenMatches /> : <MyMatchesPanel />}
    </div>
  );
}

function OpenMatches() {
  const { sports, districts } = useMeta();
  const { requireLogin } = useLoginPrompt();
  const [filter, setFilter] = useState({ sport: '', district: '' });
  const [joining, setJoining] = useState<MatchView | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: playerKeys.matches(filter),
    queryFn: () => playerApi.matches(filter),
  });

  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}>
        <Select
          value={filter.sport}
          onChange={(e) => {
            setFilter({ ...filter, sport: e.target.value });
          }}
        >
          <option value="">Tất cả môn</option>
          {Object.entries(sports).map(([key, s]) => (
            <option key={key} value={key}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select
          value={filter.district}
          onChange={(e) => {
            setFilter({ ...filter, district: e.target.value });
          }}
        >
          <option value="">Tất cả quận</option>
          {districts.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
      </div>
      {isLoading && <Loading />}
      {!isLoading && data.length === 0 && <EmptyState icon={Users} text="Chưa có kèo nào phù hợp" />}
      <div className="grid grid-3">
        {data.map((m) => (
          <MatchCard key={m.id} match={m}>
            {m.is_host && <Badge tone="green">Kèo của bạn</Badge>}
            {m.my_request && <Badge tone="blue">Đã xin vào ({m.my_request})</Badge>}
            {!m.is_host && !m.my_request && (
              <Button
                size="sm"
                onClick={() => {
                  if (requireLogin()) setJoining(m);
                }}
              >
                Xin vào kèo
              </Button>
            )}
          </MatchCard>
        ))}
      </div>
      {joining && (
        <JoinModal
          match={joining}
          onClose={() => {
            setJoining(null);
          }}
        />
      )}
    </>
  );
}

function JoinModal({ match, onClose }: { match: MatchView; onClose: () => void }) {
  const [message, setMessage] = useState('');
  const join = useApiMutation(() => playerApi.joinMatch(match.id, message), {
    success: 'Đã gửi yêu cầu, chờ chủ kèo duyệt',
    invalidate: [playerKeys.matchesAll, playerKeys.myMatches],
    onSuccess: onClose,
  });
  return (
    <Modal
      title="Xin vào kèo"
      onClose={onClose}
      footer={
        <Button
          block
          loading={join.isPending}
          onClick={() => {
            join.mutate();
          }}
        >
          Gửi yêu cầu
        </Button>
      }
    >
      <p className="small muted">
        Kèo của {match.host_name} tại {match.venue_name}. Số điện thoại của bạn sẽ được chia sẻ khi chủ kèo
        chấp nhận.
      </p>
      <Field label="Lời nhắn">
        <TextArea
          rows={3}
          value={message}
          placeholder="VD: Mình đánh trình trung bình, đi 1 người"
          onChange={(e) => {
            setMessage(e.target.value);
          }}
        />
      </Field>
    </Modal>
  );
}
