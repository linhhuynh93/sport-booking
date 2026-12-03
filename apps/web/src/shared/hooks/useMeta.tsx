import type { BookingStatus, FeatureKey, Meta, SportInfo } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { createContext, useContext, type ReactNode } from 'react';
import { commonApi, queryKeys } from '../api/common';
import { FullPageSpinner } from '../ui/Spinner';

const MetaContext = createContext<Meta | null>(null);

/** Tải danh mục (môn, quận, cấu hình) 1 lần trước khi render app */
export function MetaProvider({ children }: { children: ReactNode }) {
  const { data, error } = useQuery({
    queryKey: queryKeys.meta,
    queryFn: commonApi.meta,
    staleTime: 5 * 60_000,
  });
  if (error) return <div className="empty">Không kết nối được máy chủ. Vui lòng thử lại sau.</div>;
  if (!data) return <FullPageSpinner />;
  return <MetaContext.Provider value={data}>{children}</MetaContext.Provider>;
}

export function useMeta(): Meta & {
  sport: (key: string) => SportInfo;
  statusLabel: (status: BookingStatus) => string;
} {
  const meta = useContext(MetaContext);
  if (!meta) throw new Error('useMeta phải dùng bên trong <MetaProvider>');
  return {
    ...meta,
    sport: (key) => meta.sports[key] ?? { name: key, short: key, icon: '', defaultPrice: 0 },
    statusLabel: (status) => meta.statuses[status],
  };
}

/** Chức năng (feature toggle) đang bật? */
export function useFeature(key: FeatureKey): boolean {
  return useMeta().features[key];
}
