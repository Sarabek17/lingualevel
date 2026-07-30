import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { AppNotification, Page, UUID } from '@/shared/api/types';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: ['notifications', 'list'] as const,
  unread: ['notifications', 'unread'] as const,
};

/** Qo'ng'iroqcha badge'i — har daqiqada yangilanadi (LAN polling). */
export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: async () =>
      (await http.get<{ count: number }>('/notifications/unread-count')).data.count,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useNotifications(enabled: boolean) {
  return useQuery({
    queryKey: notificationKeys.list,
    queryFn: async () =>
      (await http.get<Page<AppNotification>>('/notifications?page=1&size=30')).data,
    enabled,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: UUID) =>
      (await http.post<AppNotification>(`/notifications/${id}/read`)).data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await http.post('/notifications/read-all')).data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}
