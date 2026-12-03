import { useQuery } from '@tanstack/react-query';
import { ExternalLink, ShoppingBag } from 'lucide-react';
import { useFeature } from '@/shared/hooks/useMeta';
import { formatMoney } from '@/shared/lib/format';
import { playerApi } from '../api';

/** Gợi ý dụng cụ theo môn (link affiliate sang sàn TMĐT) */
export function AffiliateBox({ sport }: { sport: string }) {
  const enabled = useFeature('affiliate');
  const { data = [] } = useQuery({
    queryKey: ['affiliate', sport],
    queryFn: () => playerApi.affiliate(sport),
    enabled,
    staleTime: 10 * 60_000,
  });
  if (!enabled || data.length === 0) return null;
  return (
    <div className="card">
      <h3 className="icon-text">
        <ShoppingBag size={17} /> Dụng cụ gợi ý
      </h3>
      {data.map((p) => (
        <a
          key={p.id}
          className="affiliate-row"
          href={`/api/affiliate/${String(p.id)}/go`}
          target="_blank"
          rel="noopener sponsored"
        >
          <span>
            <b>{p.name}</b>
            <span className="tiny faint">
              {p.merchant} · {formatMoney(p.price)}
            </span>
          </span>
          <ExternalLink size={14} />
        </a>
      ))}
      <p className="tiny faint" style={{ margin: '6px 0 0' }}>
        Liên kết tiếp thị: SanGo có thể nhận hoa hồng khi bạn mua hàng.
      </p>
    </div>
  );
}
