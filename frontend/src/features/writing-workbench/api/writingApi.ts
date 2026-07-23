import { useMutation } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import { usePolling } from '@/shared/hooks/usePolling';
import type { SubmissionStatus, WritingSubmission } from '@/shared/api/types';

const TERMINAL: SubmissionStatus[] = ['needs_review', 'approved', 'failed'];

interface WritingInput {
  lesson_id?: string | null;
  prompt_text: string;
  text: string;
}

export function useSubmitWriting() {
  return useMutation({
    mutationFn: async (input: WritingInput) => {
      const { data } = await http.post<WritingSubmission>('/writing/submissions', input);
      return data;
    },
  });
}

/** Submission statusini pending/processing tugaguncha kuzatadi. */
export function useWritingSubmission(id: string | null) {
  return usePolling<WritingSubmission>({
    queryKey: ['writing', 'submission', id],
    queryFn: async () => {
      const { data } = await http.get<WritingSubmission>(`/writing/submissions/${id}`);
      return data;
    },
    isDone: (data) => TERMINAL.includes(data.status),
    intervalMs: 4000,
    enabled: Boolean(id),
  });
}
