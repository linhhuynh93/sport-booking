import type { AdPlacement } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { playerApi } from '../api';

/** Banner nhãn hàng (nguồn thu quảng cáo). Không có banner đang chạy thì không hiện gì. */
export function AdBanner({ placement, sport }: { placement: AdPlacement; sport?: string }) {
  const ad = useQuery({
    queryKey: ['ad', placement, sport ?? ''],
    queryFn: () => playerApi.ad(placement, sport),
    staleTime: 5 * 60_000,
  });
  const a = ad.data;
  if (!a) return null;
  return (
    <a className="ad-banner" href={`/api/ads/${String(a.id)}/go`} target="_blank" rel="noopener sponsored">
      <span className="ad-logo">{a.advertiser.slice(0, 2).toUpperCase()}</span>
      <span className="ad-text">
        <span className="ad-label">Tài trợ · {a.advertiser}</span>
        <b>{a.title}</b>
        {a.body && <span className="small muted">{a.body}</span>}
      </span>
      <span className="btn sm secondary">
        {a.cta} <ArrowUpRight size={15} />
      </span>
    </a>
  );
}
