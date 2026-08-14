import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type {
  AdminLevelRow,
  AttemptStart,
  BankPage,
  BulkQuestionsResult,
  CEFRLevel,
  ExamAttemptDetail,
  ExamAttemptPage,
  ExamConfig,
  ExamConfigIn,
  ExamStudentResult,
  QuestionCreate,
  StudentLevel,
  UUID,
} from '@/shared/api/types';

export const examKeys = {
  levels: ['exams', 'levels'] as const,
  adminLevels: ['exams', 'admin', 'levels'] as const,
  bank: (level: CEFRLevel, page: number) => ['exams', 'admin', 'bank', level, page] as const,
  results: (level: CEFRLevel) => ['exams', 'admin', 'results', level] as const,
  attempts: (level: CEFRLevel, page: number) =>
    ['exams', 'admin', 'attempts', level, page] as const,
  attempt: (attemptId: UUID) => ['exams', 'admin', 'attempt', attemptId] as const,
};

// ─────────────── Kursant ───────────────

/** Darajalar xaritasi: qulf holati, darslar X/Y, imtihon holati. */
export function useMyLevels() {
  return useQuery({
    queryKey: examKeys.levels,
    queryFn: async () => {
      const { data } = await http.get<StudentLevel[]>('/exams/levels');
      return data;
    },
  });
}

/** Daraja imtihonini boshlaydi — bankdan 100 ta savol tushadi. */
export function useStartLevelExam() {
  return useMutation({
    mutationFn: async (level: CEFRLevel) => {
      const { data } = await http.post<AttemptStart>(`/exams/levels/${level}/attempts`);
      return data;
    },
  });
}

// ─────────────── O'qituvchi ───────────────
export function useAdminLevels() {
  return useQuery({
    queryKey: examKeys.adminLevels,
    queryFn: async () => {
      const { data } = await http.get<AdminLevelRow[]>('/exams/admin/levels');
      return data;
    },
  });
}

export function useSaveExamConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ level, config }: { level: CEFRLevel; config: ExamConfigIn }) => {
      const { data } = await http.post<ExamConfig>(`/exams/admin/levels/${level}/exam`, config);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['exams'] });
    },
  });
}

/** Imtihonni butunlay olib tashlaydi (daraja qulfi ham o'chadi). */
export function useDeleteExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (level: CEFRLevel) => {
      await http.delete(`/exams/admin/levels/${level}/exam`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['exams'] });
    },
  });
}

export function useExamBank(level: CEFRLevel | undefined, page: number, size = 20) {
  return useQuery({
    queryKey: examKeys.bank(level ?? 'A1', page),
    queryFn: async () => {
      const { data } = await http.get<BankPage>(
        `/exams/admin/levels/${level}/questions?page=${page}&size=${size}`,
      );
      return data;
    },
    enabled: Boolean(level),
  });
}

export function useAddBankQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ level, question }: { level: CEFRLevel; question: QuestionCreate }) => {
      const { data } = await http.post(`/exams/admin/levels/${level}/questions`, question);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['exams'] });
    },
  });
}

/** Ommaviy yuklash — o'qituvchi bir vaqtda istalgancha savol qo'shadi. */
export function useBulkAddQuestions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      level,
      questions,
    }: {
      level: CEFRLevel;
      questions: QuestionCreate[];
    }) => {
      const { data } = await http.post<BulkQuestionsResult>(
        `/exams/admin/levels/${level}/questions/bulk`,
        { questions },
      );
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['exams'] });
    },
  });
}

export function useDeleteBankQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ level, questionId }: { level: CEFRLevel; questionId: UUID }) => {
      await http.delete(`/exams/admin/levels/${level}/questions/${questionId}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['exams'] });
    },
  });
}

export function useExamResults(level: CEFRLevel | undefined) {
  return useQuery({
    queryKey: examKeys.results(level ?? 'A1'),
    queryFn: async () => {
      const { data } = await http.get<ExamStudentResult[]>(
        `/exams/admin/levels/${level}/results`,
      );
      return data;
    },
    enabled: Boolean(level),
  });
}

export function useExamAttempts(level: CEFRLevel | undefined, page: number, size = 25) {
  return useQuery({
    queryKey: examKeys.attempts(level ?? 'A1', page),
    queryFn: async () => {
      const { data } = await http.get<ExamAttemptPage>(
        `/exams/admin/levels/${level}/attempts?page=${page}&size=${size}`,
      );
      return data;
    },
    enabled: Boolean(level),
  });
}

export function useExamAttemptDetail(attemptId: UUID | null) {
  return useQuery({
    queryKey: examKeys.attempt(attemptId ?? 'none'),
    queryFn: async () => {
      const { data } = await http.get<ExamAttemptDetail>(`/exams/admin/attempts/${attemptId}`);
      return data;
    },
    enabled: Boolean(attemptId),
  });
}
