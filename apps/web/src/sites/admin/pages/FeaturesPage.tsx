import type { FeatureInfo, FeatureKey } from '@sango/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ToggleLeft } from 'lucide-react';
import { queryKeys } from '@/shared/api/common';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { cn } from '@/shared/lib/format';
import { Badge, type Tone } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { Loading } from '@/shared/ui/Spinner';
import { adminApi, adminKeys } from '../api';

const PHASES: { phase: 2 | 3; title: string; hint: string }[] = [
  { phase: 2, title: 'Giai đoạn 2', hint: 'Tăng doanh thu trên mỗi người chơi, công cụ cho chủ sân' },
  {
    phase: 3,
    title: 'Giai đoạn 3',
    hint: 'Mở rộng hệ sinh thái: giải đấu, HLV, doanh nghiệp, vận hành tự động',
  },
];

/** Bật/tắt chức năng theo giai đoạn – tắt thì API trả 404 và giao diện ẩn mục tương ứng */
export function FeaturesPage() {
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: adminKeys.features, queryFn: adminApi.features });
  const set = useApiMutation(
    ({ keys, enabled }: { keys: FeatureKey[]; enabled: boolean }) => adminApi.setFeatures(keys, enabled),
    {
      success: (list) =>
        `Đang bật ${String(list.filter((f) => f.enabled).length)}/${String(list.length)} chức năng`,
      onSuccess: (list) => {
        queryClient.setQueryData(adminKeys.features, list);
        // menu admin (Affiliate, Doanh nghiệp, HLV…) phụ thuộc cờ chức năng trong /meta
        void queryClient.invalidateQueries({ queryKey: queryKeys.meta });
      },
    },
  );

  const ask = (features: FeatureInfo[], enabled: boolean, title: string): void => {
    void confirm({
      title,
      message: (
        <>
          {enabled ? 'Sẽ mở cho người dùng: ' : 'Sẽ ẩn khỏi người dùng (dữ liệu vẫn được giữ): '}
          <b>{features.map((f) => f.name).join(', ')}</b>.
        </>
      ),
      confirmText: enabled ? 'Bật' : 'Tắt',
      danger: !enabled,
    }).then((ok) => {
      if (ok) set.mutate({ keys: features.map((f) => f.key), enabled });
    });
  };

  return (
    <>
      <PageHeader
        title="Bật/tắt chức năng"
        sub="Mở dần chức năng theo giai đoạn. Tắt không xoá dữ liệu – bật lại là dùng tiếp."
      />
      {isLoading && <Loading />}
      {PHASES.map(({ phase, title, hint }) => {
        const list = data.filter((f) => f.phase === phase);
        if (!list.length) return null;
        const on = list.filter((f) => f.enabled).length;
        let tone: Tone = on ? 'orange' : 'gray';
        if (on === list.length) tone = 'green';
        return (
          <div key={phase} className="card">
            <div className="row between" style={{ marginBottom: 10 }}>
              <div>
                <h3 style={{ margin: 0 }}>
                  {title}{' '}
                  <Badge tone={tone}>
                    {on}/{list.length} đang bật
                  </Badge>
                </h3>
                <div className="small muted">{hint}</div>
              </div>
              <div className="row">
                <Button
                  size="sm"
                  disabled={on === list.length}
                  onClick={() => {
                    ask(
                      list.filter((f) => !f.enabled),
                      true,
                      `Bật toàn bộ ${title}?`,
                    );
                  }}
                >
                  Bật cả giai đoạn
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={on === 0}
                  onClick={() => {
                    ask(
                      list.filter((f) => f.enabled),
                      false,
                      `Tắt toàn bộ ${title}?`,
                    );
                  }}
                >
                  Tắt cả
                </Button>
              </div>
            </div>
            {list.map((f) => (
              <div key={f.key} className="feature-row">
                <div style={{ flex: 1 }}>
                  <b>{f.name}</b> <span className="tiny faint">· {f.group}</span>
                  <div className="small muted">{f.description}</div>
                  <div className="tiny faint">Ở đâu: {f.where}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={f.enabled}
                  aria-label={`${f.enabled ? 'Tắt' : 'Bật'} ${f.name}`}
                  className={cn('switch', f.enabled && 'on')}
                  onClick={() => {
                    ask([f], !f.enabled, `${f.enabled ? 'Tắt' : 'Bật'} "${f.name}"?`);
                  }}
                >
                  <i />
                </button>
              </div>
            ))}
          </div>
        );
      })}
      <p className="small faint icon-text">
        <ToggleLeft size={15} /> Thay đổi áp dụng ngay cho cả 3 site (người dùng tải lại trang để thấy).
      </p>
    </>
  );
}
