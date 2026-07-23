/**
 * Auth sessiya holati — yagona global klient holati (Zustand).
 * Tokenlar localStorage'da saqlanadi (LAN, offline; brauzer yopilsa ham sessiya qoladi).
 * Server holati (foydalanuvchi ma'lumoti) TanStack Query'da — bu yerda faqat tokenlar.
 */
import { create } from 'zustand';
import type { User } from '@/shared/api/types';

const STORAGE_KEY = 'et.auth';

interface PersistedAuth {
  accessToken: string | null;
  refreshToken: string | null;
}

function load(): PersistedAuth {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { accessToken: null, refreshToken: null };
    const parsed = JSON.parse(raw) as PersistedAuth;
    return {
      accessToken: parsed.accessToken ?? null,
      refreshToken: parsed.refreshToken ?? null,
    };
  } catch {
    return { accessToken: null, refreshToken: null };
  }
}

function persist(state: PersistedAuth): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* localStorage mavjud emas — e'tiborsiz qoldiramiz */
  }
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setTokens: (access: string, refresh: string) => void;
  setUser: (user: User | null) => void;
  logout: () => void;
}

const initial = load();

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: initial.accessToken,
  refreshToken: initial.refreshToken,
  user: null,
  isAuthenticated: Boolean(initial.accessToken),
  setTokens: (access, refresh) => {
    persist({ accessToken: access, refreshToken: refresh });
    set({ accessToken: access, refreshToken: refresh, isAuthenticated: true });
  },
  setUser: (user) => set({ user }),
  logout: () => {
    persist({ accessToken: null, refreshToken: null });
    set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false });
  },
}));

// React'dan tashqarida (axios interceptor) foydalanish uchun yordamchilar.
export const authActions = {
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  setTokens: (a: string, r: string) => useAuthStore.getState().setTokens(a, r),
  logout: () => useAuthStore.getState().logout(),
};
