/**
 * Yagona axios instance.
 *  - baseURL = /api/v1 (Vite dev-serverda backendga proksi qilinadi)
 *  - Har so'rovga Bearer token biriktiradi
 *  - 401 -> bir marta refresh -> qayta urinish; muvaffaqiyatsiz bo'lsa /login ga
 *  - Xatolikni yagona ApiError shakliga keltiradi
 */
import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { ApiError, ApiErrorEnvelope, TokenPair } from './types';
import { authActions } from '@/features/auth/model/authStore';

export const API_BASE = '/api/v1';

export const http: AxiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// ── So'rov: Bearer token ──
http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = authActions.getAccessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// ── Javob: 401 -> refresh -> retry ──
interface RetriableConfig extends AxiosRequestConfig {
  _retried?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = authActions.getRefreshToken();
  if (!refreshToken) return null;
  try {
    // Toza instance — interceptorlarga qayta kirmaslik uchun.
    const resp = await axios.post<TokenPair>(`${API_BASE}/auth/refresh`, {
      refresh_token: refreshToken,
    });
    authActions.setTokens(resp.data.access_token, resp.data.refresh_token);
    return resp.data.access_token;
  } catch {
    return null;
  }
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorEnvelope>) => {
    const original = error.config as (RetriableConfig & InternalAxiosRequestConfig) | undefined;
    const status = error.response?.status;

    const isRefreshCall = original?.url?.includes('/auth/refresh');
    const isLoginCall = original?.url?.includes('/auth/login');

    if (status === 401 && original && !original._retried && !isRefreshCall && !isLoginCall) {
      original._retried = true;
      // Bir vaqtda bir nechta 401 bo'lsa — bitta refresh.
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newToken = await refreshPromise;
      if (newToken) {
        original.headers.set('Authorization', `Bearer ${newToken}`);
        return http.request(original);
      }
      // Refresh muvaffaqiyatsiz — sessiyani tozalab, loginga.
      authActions.logout();
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }

    return Promise.reject(normalizeError(error));
  },
);

/** Har qanday xatoni {code, message, details} shakliga keltiradi. */
export function normalizeError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const env = error.response?.data as ApiErrorEnvelope | undefined;
    if (env?.error?.code) {
      return env.error;
    }
    if (error.code === 'ERR_NETWORK') {
      return {
        code: 'NETWORK_ERROR',
        message: 'Serverga ulanib bo‘lmadi. Tarmoqni tekshiring.',
      };
    }
    return {
      code: `HTTP_${error.response?.status ?? 'ERR'}`,
      message: error.message || 'Noma’lum xatolik',
    };
  }
  if (error instanceof Error) {
    return { code: 'CLIENT_ERROR', message: error.message };
  }
  return { code: 'UNKNOWN', message: 'Noma’lum xatolik' };
}

export function isApiError(x: unknown): x is ApiError {
  return (
    typeof x === 'object' &&
    x !== null &&
    'code' in x &&
    'message' in x &&
    typeof (x as ApiError).message === 'string'
  );
}
