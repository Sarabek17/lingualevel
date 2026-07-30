import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { Progression, UUID } from '@/shared/api/types';

interface GameResultInput {
  sectionId: UUID;
  scorePercent: number;
}

/** O'yin natijasini yuboradi — backend progress/XP/streak'ni yangilaydi. */
export function useSubmitGameResult() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ sectionId, scorePercent }: GameResultInput) => {
      const { data } = await http.post<Progression>(
        `/learn/sections/${sectionId}/game-result`,
        { score_percent: scorePercent },
      );
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['learn'] });
      void qc.invalidateQueries({ queryKey: ['gamification'] });
      void qc.invalidateQueries({ queryKey: ['analytics'] });
      void qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
