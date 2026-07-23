import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { StudentDashboard } from '@/shared/api/types';

export function useDashboard() {
  return useQuery({
    queryKey: ['analytics', 'me', 'dashboard'],
    queryFn: async () => {
      const { data } = await http.get<StudentDashboard>('/analytics/me/dashboard');
      return data;
    },
  });
}
