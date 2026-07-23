import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { SpeakingSubmission, WritingSubmission } from '@/shared/api/types';

export const reviewKeys = {
  writing: ['review', 'writing'] as const,
  speaking: ['review', 'speaking'] as const,
};

export function useWritingQueue() {
  return useQuery({
    queryKey: reviewKeys.writing,
    queryFn: async () => (await http.get<WritingSubmission[]>('/writing/review/queue')).data,
  });
}

export function useSpeakingQueue() {
  return useQuery({
    queryKey: reviewKeys.speaking,
    queryFn: async () => (await http.get<SpeakingSubmission[]>('/speaking/review/queue')).data,
  });
}

interface ReviewInput {
  id: string;
  final_score: number;
  teacher_comment: string;
}

export function useReviewWriting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, final_score, teacher_comment }: ReviewInput) =>
      (await http.post<WritingSubmission>(`/writing/review/${id}`, { final_score, teacher_comment })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: reviewKeys.writing }),
  });
}

export function useReviewSpeaking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, final_score, teacher_comment }: ReviewInput) =>
      (await http.post<SpeakingSubmission>(`/speaking/review/${id}`, { final_score, teacher_comment })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: reviewKeys.speaking }),
  });
}
