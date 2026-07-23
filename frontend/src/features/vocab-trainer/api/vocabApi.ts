import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { ReviewCard, ReviewResult, VocabSet, VocabStats } from '@/shared/api/types';

export const vocabKeys = {
  sets: ['vocab', 'sets'] as const,
  session: (limit: number) => ['vocab', 'session', limit] as const,
  stats: ['vocab', 'stats'] as const,
};

export function useVocabSets() {
  return useQuery({
    queryKey: vocabKeys.sets,
    queryFn: async () => {
      const { data } = await http.get<VocabSet[]>('/vocab/sets');
      return data;
    },
  });
}

export function useVocabStats() {
  return useQuery({
    queryKey: vocabKeys.stats,
    queryFn: async () => {
      const { data } = await http.get<VocabStats>('/vocab/stats');
      return data;
    },
  });
}

export function useReviewSession(limit = 20, enabled = true) {
  return useQuery({
    queryKey: vocabKeys.session(limit),
    queryFn: async () => {
      const { data } = await http.get<ReviewCard[]>('/vocab/review/session', {
        params: { limit },
      });
      return data;
    },
    enabled,
    staleTime: 0,
    gcTime: 0,
  });
}

export function useGradeCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { word_id: string; quality: number }) => {
      const { data } = await http.post<ReviewResult>('/vocab/review/grade', input);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: vocabKeys.stats });
    },
  });
}
