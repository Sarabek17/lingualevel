import { useMutation } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import { usePolling } from '@/shared/hooks/usePolling';
import type { Media, SpeakingSubmission, SubmissionStatus } from '@/shared/api/types';

const TERMINAL: SubmissionStatus[] = ['needs_review', 'approved', 'failed'];

/**
 * Audio blobni /media ga yuklaydi -> media_id.
 * ESLATMA: backendda POST /media staff bilan cheklangan bo'lishi mumkin; kursant
 * uchun 403 qaytsa, UI do'stona xabar ko'rsatadi (SpeakingRecorder ichida).
 */
export function useUploadAudio() {
  return useMutation({
    mutationFn: async (blob: Blob) => {
      const form = new FormData();
      const ext = blob.type.includes('webm') ? 'webm' : blob.type.includes('ogg') ? 'ogg' : 'wav';
      form.append('file', blob, `speaking.${ext}`);
      const { data } = await http.post<Media>('/media', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
  });
}

interface SpeakingInput {
  lesson_id?: string | null;
  prompt_text: string;
  reference_text?: string | null;
  audio_media_id: string;
}

export function useSubmitSpeaking() {
  return useMutation({
    mutationFn: async (input: SpeakingInput) => {
      const { data } = await http.post<SpeakingSubmission>('/speaking/submissions', input);
      return data;
    },
  });
}

export function useSpeakingSubmission(id: string | null) {
  return usePolling<SpeakingSubmission>({
    queryKey: ['speaking', 'submission', id],
    queryFn: async () => {
      const { data } = await http.get<SpeakingSubmission>(`/speaking/submissions/${id}`);
      return data;
    },
    isDone: (data) => TERMINAL.includes(data.status),
    intervalMs: 4000,
    enabled: Boolean(id),
  });
}
