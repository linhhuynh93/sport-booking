import type { MeResponse, AuthResponse, MyOrg, PublicUser } from '@sango/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { commonApi, queryKeys } from '../api/common';
import { setUnauthorizedHandler, tokenStorage } from '../api/http';

interface AuthContextValue {
  user: PublicUser | null;
  unread: number;
  /** Tổ chức chủ sân mà người dùng là thành viên */
  orgs: MyOrg[];
  /** Tài khoản doanh nghiệp (gói B2B) người dùng được dùng để trả tiền */
  corporate: MeResponse['corporate'];
  /** Quyền quản trị viên phụ (null = toàn quyền) */
  adminPermissions: MeResponse['admin_permissions'];
  isLoading: boolean;
  /** Đang tải lại thông tin tài khoản (VD ngay sau khi đăng nhập) */
  isRefreshing: boolean;
  /** Lưu phiên sau khi đăng nhập/đăng ký */
  signIn: (auth: AuthResponse) => void;
  signOut: () => Promise<void>;
  refresh: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const hasToken = !!tokenStorage.get();

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: commonApi.me,
    enabled: hasToken,
    retry: false,
    refetchInterval: 60_000, // cập nhật số thông báo chưa đọc
  });

  const clearSession = useCallback(() => {
    tokenStorage.set(null);
    queryClient.setQueryData(queryKeys.me, null);
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'meta' });
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: hasToken ? (meQuery.data?.user ?? null) : null,
      unread: meQuery.data?.unread ?? 0,
      orgs: meQuery.data?.orgs ?? [],
      corporate: meQuery.data?.corporate ?? null,
      adminPermissions: meQuery.data?.admin_permissions ?? null,
      isLoading: hasToken && meQuery.isLoading,
      isRefreshing: hasToken && meQuery.isFetching,
      signIn: (auth) => {
        tokenStorage.set(auth.token);
        queryClient.setQueryData(queryKeys.me, {
          user: auth.user,
          unread: 0,
          orgs: [],
          corporate: null,
          admin_permissions: null,
        });
        void queryClient.invalidateQueries({ queryKey: queryKeys.me });
      },
      signOut: async () => {
        await commonApi.logout().catch(() => undefined);
        clearSession();
      },
      refresh: () => void queryClient.invalidateQueries({ queryKey: queryKeys.me }),
    }),
    [hasToken, meQuery.data, meQuery.isLoading, meQuery.isFetching, queryClient, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải dùng bên trong <AuthProvider>');
  return ctx;
}
