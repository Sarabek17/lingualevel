import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { Page, User, UserCreate, UserRole, UserUpdate } from '@/shared/api/types';

export const userKeys = {
  list: (page: number, size: number, role?: UserRole) =>
    ['users', 'list', page, size, role ?? 'all'] as const,
};

export function useUsers(page: number, size: number, role?: UserRole) {
  return useQuery({
    queryKey: userKeys.list(page, size, role),
    queryFn: async () => {
      const { data } = await http.get<Page<User>>('/users', {
        params: { page, size, ...(role ? { role } : {}) },
      });
      return data;
    },
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UserCreate) => {
      const { data } = await http.post<User>('/users', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: UserUpdate }) => {
      const { data } = await http.patch<User>(`/users/${id}`, patch);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ id, new_password }: { id: string; new_password: string }) => {
      await http.post(`/users/${id}/reset-password`, { new_password });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/users/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
