import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { LessonDetail, UUID } from '@/shared/api/types';

export const lessonKeys = {
  detail: (lessonId: UUID) => ['learn', 'lesson', lessonId] as const,
};

/**
 * Kursant darsni ochilish tekshiruvi bilan oladi (403 LESSON_LOCKED bo'lishi mumkin).
 */
export function useLesson(lessonId: UUID | undefined) {
  return useQuery({
    queryKey: lessonKeys.detail(lessonId ?? 'none'),
    queryFn: async () => {
      const { data } = await http.get<LessonDetail>(`/learn/lessons/${lessonId}`);
      return data;
    },
    enabled: Boolean(lessonId),
  });
}
