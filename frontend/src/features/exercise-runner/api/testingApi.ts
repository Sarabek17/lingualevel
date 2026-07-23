import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { AttemptResult, AttemptStart, AnswerSubmit, UUID } from '@/shared/api/types';

export function useStartAttempt() {
  return useMutation({
    mutationFn: async (testId: UUID) => {
      const { data } = await http.post<AttemptStart>(`/testing/tests/${testId}/attempts`);
      return data;
    },
  });
}

interface SubmitInput {
  attemptId: UUID;
  answers: AnswerSubmit[];
}

export function useSubmitAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ attemptId, answers }: SubmitInput) => {
      const { data } = await http.post<AttemptResult>(
        `/testing/attempts/${attemptId}/submit`,
        { answers },
      );
      return data;
    },
    onSuccess: () => {
      // Progressiya XP/streak/path'ni o'zgartiradi — keshni yangilaymiz.
      void qc.invalidateQueries({ queryKey: ['learn'] });
      void qc.invalidateQueries({ queryKey: ['gamification'] });
      void qc.invalidateQueries({ queryKey: ['auth', 'me'] });
      void qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}
