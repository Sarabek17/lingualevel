import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { GamificationSummary, LeaderboardEntry } from '@/shared/api/types';

export const gamificationKeys = {
  summary: ['gamification', 'summary'] as const,
  leaderboard: (limit: number) => ['gamification', 'leaderboard', limit] as const,
};

export function useGamification() {
  return useQuery({
    queryKey: gamificationKeys.summary,
    queryFn: async () => {
      const { data } = await http.get<GamificationSummary>('/learn/gamification');
      return data;
    },
    staleTime: 15_000,
  });
}

export function useLeaderboard(limit = 20) {
  return useQuery({
    queryKey: gamificationKeys.leaderboard(limit),
    queryFn: async () => {
      const { data } = await http.get<LeaderboardEntry[]>('/learn/leaderboard', {
        params: { limit },
      });
      return data;
    },
  });
}
