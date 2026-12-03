/** Fetch wrapper: gắn token, parse JSON, ném ApiError có message tiếng Việt */

const TOKEN_KEY = 'sango_token';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string | null): void => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  },
};

const ORG_KEY = 'sango_org';

/** Tổ chức đang làm việc ở trang chủ sân – gửi kèm header X-Org-Id cho /owner/* */
export const orgStorage = {
  get: (): number | null => Number(localStorage.getItem(ORG_KEY)) || null,
  set: (id: number | null): void => {
    if (id) localStorage.setItem(ORG_KEY, String(id));
    else localStorage.removeItem(ORG_KEY);
  },
};

type QueryValue = string | number | boolean | null | undefined;

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

/** Được gọi khi phiên đăng nhập hết hạn (401) */
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: () => void): void => {
  onUnauthorized = handler;
};

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, QueryValue>,
): Promise<T> {
  const token = tokenStorage.get();
  const orgId = path.startsWith('/owner/') ? orgStorage.get() : null;
  const response = await fetch(buildUrl(`/api${path}`, query), {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(orgId ? { 'X-Org-Id': String(orgId) } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token) {
      tokenStorage.set(null);
      onUnauthorized?.();
    }
    const message = (data as { error?: string } | null)?.error ?? 'Có lỗi xảy ra, vui lòng thử lại';
    throw new ApiError(response.status, message);
  }
  return data as T;
}

export const http = {
  delete: <T>(path: string): Promise<T> => request<T>('DELETE', path),
  get: <T>(path: string, query?: Record<string, QueryValue>): Promise<T> =>
    request<T>('GET', path, undefined, query),
  post: <T>(path: string, body?: unknown): Promise<T> => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body?: unknown): Promise<T> => request<T>('PUT', path, body ?? {}),
};

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Có lỗi xảy ra, vui lòng thử lại';
