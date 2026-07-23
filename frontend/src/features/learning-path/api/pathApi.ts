import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { Course, LearningPath, UUID } from '@/shared/api/types';

export const pathKeys = {
  courses: ['learn', 'courses'] as const,
  path: (courseId: UUID) => ['learn', 'path', courseId] as const,
};

/**
 * Kursant ko'radigan e'lon qilingan kurslar ro'yxati (backend: GET /learn/courses).
 */
export function useCourses() {
  return useQuery({
    queryKey: pathKeys.courses,
    queryFn: async () => {
      const { data } = await http.get<Course[]>('/learn/courses');
      return data;
    },
  });
}

export function useLearningPath(courseId: UUID | undefined) {
  return useQuery({
    queryKey: pathKeys.path(courseId ?? 'none'),
    queryFn: async () => {
      const { data } = await http.get<LearningPath>(`/learn/courses/${courseId}/path`);
      return data;
    },
    enabled: Boolean(courseId),
  });
}
