import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { TokenPair, User } from '@/shared/api/types';
import { useAuthStore } from '../model/authStore';

export const authKeys = {
  me: ['auth', 'me'] as const,
};

async function fetchMe(): Promise<User> {
  const { data } = await http.get<User>('/auth/me');
  return data;
}

/** Joriy foydalanuvchi — token bo'lsa yuklanadi va storega yoziladi. */
export function useMe() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const setUser = useAuthStore((s) => s.setUser);

  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      const user = await fetchMe();
      setUser(user);
      return user;
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

interface LoginInput {
  username: string;
  password: string;
}

export function useLogin() {
  const setTokens = useAuthStore((s) => s.setTokens);
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const { data } = await http.post<TokenPair>('/auth/login', input);
      return data;
    },
    onSuccess: async (tokens) => {
      setTokens(tokens.access_token, tokens.refresh_token);
      await qc.invalidateQueries({ queryKey: authKeys.me });
    },
  });
}

export function useLogout() {
  const logout = useAuthStore((s) => s.logout);
  const qc = useQueryClient();
  return () => {
    logout();
    qc.clear();
  };
}
