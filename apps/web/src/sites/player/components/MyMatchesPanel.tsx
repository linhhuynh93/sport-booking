import { Hand, Megaphone, Phone } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { playerApi, playerKeys } from '../api';
import { MatchCard } from './MatchCard';

const REQUEST_LABEL = { pending: 'Chờ duyệt', accepted: 'Đã nhận', rejected: 'Từ chối' } as const;
const REQUEST_TONE = { pending: 'orange', accepted: 'green', rejected: 'red' } as const;

export function MyMatchesPanel() {
  const { data, isLoading } = useQuery({ queryKey: playerKeys.myMatches, queryFn: playerApi.myMatches });
  const invalidate = [playerKeys.myMatches, playerKeys.matchesAll];
  const respond = useApiMutation(
    ({ id, action }: { id: number; action: 'accept' | 'reject' }) => playerApi.respondRequest(id, action),
    { success: 'Đã cập nhật', invalidate },
  );
  const close = useApiMutation((id: number) => playerApi.closeMatch(id), {
    success: 'Đã đóng kèo',
    invalidate,
  });

  if (isLoading || !data) return <Loading />;

  return (
    <div className="stack">
      <h3>Kèo tôi tạo</h3>
      {data.hosted.length === 0 && (
        <EmptyState
          icon={Megaphone}
          text="Bạn chưa tạo kèo nào. Vào “Lịch của tôi” để đăng kèo từ đơn đã đặt."
        />
      )}
      {data.hosted.map((m) => (
        <MatchCard key={m.id} match={m}>
          <Badge tone={m.status === 'open' ? 'green' : 'gray'}>{m.status}</Badge>
          {m.status !== 'closed' && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                close.mutate(m.id);
              }}
            >
              Đóng kèo
            </Button>
          )}
          <div style={{ width: '100%' }}>
            {m.requests.length === 0 && <div className="small faint">Chưa có ai xin vào.</div>}
            {m.requests.map((r) => (
              <div key={r.id} className="row between request-row">
                <div className="small">
                  <b>{r.name}</b> · uy tín {r.reputation}
                  {r.status === 'accepted' && <> · SĐT {r.phone}</>}
                  {r.message && <div className="muted">“{r.message}”</div>}
                </div>
                {r.status === 'pending' ? (
                  <div className="row nowrap">
                    <Button
                      size="sm"
                      onClick={() => {
                        respond.mutate({ id: r.id, action: 'accept' });
                      }}
                    >
                      Nhận
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        respond.mutate({ id: r.id, action: 'reject' });
                      }}
                    >
                      Từ chối
                    </Button>
                  </div>
                ) : (
                  <Badge tone={REQUEST_TONE[r.status]}>{REQUEST_LABEL[r.status]}</Badge>
                )}
              </div>
            ))}
          </div>
        </MatchCard>
      ))}

      <h3>Kèo tôi tham gia</h3>
      {data.joined.length === 0 && <EmptyState icon={Hand} text="Bạn chưa xin vào kèo nào." />}
      {data.joined.map((m) => (
        <MatchCard key={m.request_id} match={m}>
          <Badge tone={REQUEST_TONE[m.my_status]}>{REQUEST_LABEL[m.my_status]}</Badge>
          {m.host_phone && (
            <span className="small icon-text">
              <Phone size={13} /> Chủ kèo: {m.host_phone}
            </span>
          )}
        </MatchCard>
      ))}
    </div>
  );
}
