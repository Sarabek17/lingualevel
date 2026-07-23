import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { AdminStudentRow, StuckStudent, WeakTopic } from '@/shared/api/types';

export function useAdminStudents() {
  return useQuery({
    queryKey: ['analytics', 'admin', 'students'],
    queryFn: async () => (await http.get<AdminStudentRow[]>('/analytics/admin/students')).data,
  });
}

export function useStuckStudents(minAttempts = 3) {
  return useQuery({
    queryKey: ['analytics', 'admin', 'stuck', minAttempts],
    queryFn: async () =>
      (await http.get<StuckStudent[]>('/analytics/admin/stuck', { params: { min_attempts: minAttempts } })).data,
  });
}

export function useWeakTopics() {
  return useQuery({
    queryKey: ['analytics', 'admin', 'weak-topics'],
    queryFn: async () => (await http.get<WeakTopic[]>('/analytics/admin/weak-topics')).data,
  });
}

/** xlsx blob'ni yuklab olish (brauzerda saqlash). */
export async function downloadStudentsXlsx(): Promise<void> {
  const resp = await http.get<Blob>('/analytics/admin/students/export', { responseType: 'blob' });
  const url = URL.createObjectURL(resp.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kursantlar.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
