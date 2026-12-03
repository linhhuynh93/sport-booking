/** API dùng chung cho cả 3 site */
import type {
  AuthResponse,
  LoginInput,
  MeResponse,
  Meta,
  Notification,
  OkResponse,
  RegisterInput,
} from '@sango/shared';
import { http } from './http';

export const commonApi = {
  meta: () => http.get<Meta>('/meta'),
  login: (input: LoginInput) => http.post<AuthResponse>('/auth/login', input),
  register: (input: RegisterInput) => http.post<AuthResponse>('/auth/register', input),
  logout: () => http.post<OkResponse>('/auth/logout'),
  me: () => http.get<MeResponse>('/me'),
  updateMe: (input: { name: string; email: string; old_password?: string; new_password?: string }) =>
    http.put<{ user: MeResponse['user'] }>('/me', input),
  notifications: () => http.get<Notification[]>('/notifications'),
  readAllNotifications: () => http.post<OkResponse>('/notifications/read-all'),
};

/** Khoá cache React Query dùng chung */
export const queryKeys = {
  meta: ['meta'] as const,
  me: ['me'] as const,
  notifications: ['notifications'] as const,
};
