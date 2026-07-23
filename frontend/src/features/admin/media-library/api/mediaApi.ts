import { useMutation } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { Media } from '@/shared/api/types';

export function useUploadMedia() {
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file, file.name);
      const { data } = await http.post<Media>('/media', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
  });
}
