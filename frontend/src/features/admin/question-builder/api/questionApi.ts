import { useMutation } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { QuestionAdmin, QuestionCreate, Test, TestCreate, UUID } from '@/shared/api/types';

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
