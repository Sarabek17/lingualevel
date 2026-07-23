import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type {
  Course,
  CourseIn,
  Lesson,
  LessonDetail,
  LessonIn,
  Module,
  ModuleIn,
  PublishStatus,
  ReorderItem,
  Section,
  SectionIn,
  UUID,
} from '@/shared/api/types';

export const contentKeys = {
  courses: ['content', 'courses'] as const,
  modules: (courseId: UUID) => ['content', 'modules', courseId] as const,
  lessons: (moduleId: UUID) => ['content', 'lessons', moduleId] as const,
  lessonDetail: (lessonId: UUID) => ['content', 'lesson', lessonId] as const,
};

// ── Courses ──
export function useAdminCourses() {
  return useQuery({
    queryKey: contentKeys.courses,
    queryFn: async () => (await http.get<Course[]>('/content/courses')).data,
  });
}

export function useModules(courseId: UUID | null) {
  return useQuery({
    queryKey: contentKeys.modules(courseId ?? 'none'),
    queryFn: async () => (await http.get<Module[]>(`/content/courses/${courseId}/modules`)).data,
    enabled: Boolean(courseId),
  });
}

export function useLessons(moduleId: UUID | null) {
  return useQuery({
    queryKey: contentKeys.lessons(moduleId ?? 'none'),
    queryFn: async () => (await http.get<Lesson[]>(`/content/modules/${moduleId}/lessons`)).data,
    enabled: Boolean(moduleId),
  });
}

export function useLessonDetail(lessonId: UUID | null) {
  return useQuery({
    queryKey: contentKeys.lessonDetail(lessonId ?? 'none'),
    queryFn: async () => (await http.get<LessonDetail>(`/content/lessons/${lessonId}`)).data,
    enabled: Boolean(lessonId),
  });
}

// ── Mutations ──
function useInvalidate() {
  const qc = useQueryClient();
  return (key: readonly unknown[]) => qc.invalidateQueries({ queryKey: key });
}

export function useCreateCourse() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (payload: CourseIn) => (await http.post<Course>('/content/courses', payload)).data,
    onSuccess: () => inv(contentKeys.courses),
  });
}
export function useUpdateCourse() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: UUID; payload: CourseIn }) =>
      (await http.put<Course>(`/content/courses/${id}`, payload)).data,
    onSuccess: () => inv(contentKeys.courses),
  });
}
export function useSetCourseStatus() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, status }: { id: UUID; status: PublishStatus }) =>
      (await http.post<Course>(`/content/courses/${id}/status`, { status })).data,
    onSuccess: () => inv(contentKeys.courses),
  });
}
export function useDeleteCourse() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (id: UUID) => {
      await http.delete(`/content/courses/${id}`);
    },
    onSuccess: () => inv(contentKeys.courses),
  });
}

export function useCreateModule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ courseId, payload }: { courseId: UUID; payload: ModuleIn }) =>
      (await http.post<Module>(`/content/courses/${courseId}/modules`, payload)).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.modules(v.courseId) }),
  });
}
export function useUpdateModule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: UUID; payload: ModuleIn; courseId: UUID }) =>
      (await http.put<Module>(`/content/modules/${id}`, payload)).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.modules(v.courseId) }),
  });
}
export function useSetModuleStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: UUID; status: PublishStatus; courseId: UUID }) =>
      (await http.post<Module>(`/content/modules/${id}/status`, { status })).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.modules(v.courseId) }),
  });
}
export function useReorderModules() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ courseId, items }: { courseId: UUID; items: ReorderItem[] }) =>
      (await http.post<Module[]>(`/content/courses/${courseId}/modules/reorder`, { items })).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.modules(v.courseId) }),
  });
}

export function useCreateLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ moduleId, payload }: { moduleId: UUID; payload: LessonIn }) =>
      (await http.post<Lesson>(`/content/modules/${moduleId}/lessons`, payload)).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.lessons(v.moduleId) }),
  });
}
export function useUpdateLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: UUID; payload: LessonIn; moduleId: UUID }) =>
      (await http.put<Lesson>(`/content/lessons/${id}`, payload)).data,
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: contentKeys.lessons(v.moduleId) });
      void qc.invalidateQueries({ queryKey: contentKeys.lessonDetail(v.id) });
    },
  });
}
export function useSetLessonStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: UUID; status: PublishStatus; moduleId: UUID }) =>
      (await http.post<Lesson>(`/content/lessons/${id}/status`, { status })).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.lessons(v.moduleId) }),
  });
}
export function useReorderLessons() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ moduleId, items }: { moduleId: UUID; items: ReorderItem[] }) =>
      (await http.post<Lesson[]>(`/content/modules/${moduleId}/lessons/reorder`, { items })).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.lessons(v.moduleId) }),
  });
}

// ── Sections ──
export function useAddSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ lessonId, payload }: { lessonId: UUID; payload: SectionIn }) =>
      (await http.post<Section>(`/content/lessons/${lessonId}/sections`, payload)).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.lessonDetail(v.lessonId) }),
  });
}
export function useUpdateSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: UUID; payload: SectionIn; lessonId: UUID }) =>
      (await http.put<Section>(`/content/sections/${id}`, payload)).data,
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.lessonDetail(v.lessonId) }),
  });
}
export function useDeleteSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: UUID; lessonId: UUID }) => {
      await http.delete(`/content/sections/${id}`);
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: contentKeys.lessonDetail(v.lessonId) }),
  });
}
