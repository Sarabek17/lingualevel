import { useMutation, useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { QuestionAdmin, QuestionCreate, Test, TestCreate, UUID } from '@/shared/api/types';

/** Darsga biriktirilgan test (bo'lmasa null) — muharrir shu orqali topadi. */
export function useLessonTest(lessonId: UUID | null) {
  return useQuery({
    queryKey: ['testing', 'lessonTest', lessonId],
    queryFn: async () =>
      (await http.get<Test | null>(`/testing/admin/lessons/${lessonId}/test`)).data,
    enabled: Boolean(lessonId),
  });
}

export function useCreateQuestion() {
  return useMutation({
    mutationFn: async (payload: QuestionCreate) =>
      (await http.post<QuestionAdmin>('/testing/admin/questions', payload)).data,
  });
}

export function useCreateTest() {
  return useMutation({
    mutationFn: async (payload: TestCreate) =>
      (await http.post<Test>('/testing/admin/tests', payload)).data,
  });
}

export function useAttachQuestions() {
  return useMutation({
    mutationFn: async ({ testId, questionIds }: { testId: UUID; questionIds: UUID[] }) =>
      (await http.post<Test>(`/testing/admin/tests/${testId}/questions`, { question_ids: questionIds }))
        .data,
  });
}
