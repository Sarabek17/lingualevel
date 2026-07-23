/**
 * usePolling — writing/speaking submission statusini kuzatish uchun.
 * TanStack Query'ning refetchInterval'i ustidan qulay o'rov: status
 * "tayyor" bo'lguncha berilgan interval bilan qayta so'raydi, keyin to'xtaydi.
 */
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

interface PollingOptions<T> {
  queryKey: unknown[];
  queryFn: () => Promise<T>;
  /** true qaytarsa polling to'xtaydi (masalan status === approved). */
  isDone: (data: T) => boolean;
  intervalMs?: number;
  enabled?: boolean;
}

export function usePolling<T>({
  queryKey,
  queryFn,
  isDone,
  intervalMs = 4000,
  enabled = true,
}: PollingOptions<T>): UseQueryResult<T> {
  return useQuery({
    queryKey,
    queryFn,
    enabled,
    refetchInterval: (query) => {
      const data = query.state.data as T | undefined;
      if (data && isDone(data)) return false;
      return intervalMs;
    },
    refetchOnWindowFocus: false,
  });
}
