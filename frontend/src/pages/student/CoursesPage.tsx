import { useNavigate } from 'react-router-dom';
import { useCourses } from '@/features/learning-path/api/pathApi';
import { Card, CenteredSpinner, EmptyState } from '@/shared/ui';
import type { Course } from '@/shared/api/types';
import { t } from '@/app/i18n';

const LAST_COURSE_KEY = 'et.lastCourse';

export function CoursesPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useCourses();

  const open = (course: Course) => {
    localStorage.setItem(LAST_COURSE_KEY, course.id);
    navigate(`/learn/${course.id}`);
  };

  if (isLoading) return <CenteredSpinner label={t('common.loading')} />;

  if (isError || !data || data.length === 0) {
    // Kursant uchun kurs-ro'yxati endpointi cheklangan bo'lishi mumkin.
    const lastId = localStorage.getItem(LAST_COURSE_KEY);
    return (
      <EmptyState
        icon="📚"
        title={t('path.noCourses')}
        description="Kurslar admin tomonidan e'lon qilingandan so'ng shu yerda paydo bo'ladi."
        action={
          lastId ? (
            <button className="btn" onClick={() => navigate(`/learn/${lastId}`)}>
              {t('common.continue')}
            </button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="stack">
      <div>
        <h1>{t('path.courses')}</h1>
        <p className="muted">{t('path.chooseCourse')}</p>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        {data.map((course) => (
          <Card key={course.id} hover onClick={() => open(course)}>
            <div className="stack-sm">
              <div className="row-between">
                <span className="pill pill-blue">{course.level}</span>
                {course.status === 'draft' && <span className="pill pill-red">{t('admin.draft')}</span>}
              </div>
              <h3>{course.title}</h3>
              <p className="muted small">{course.description || '—'}</p>
              <div className="row" style={{ color: 'var(--c-primary-dark)', fontWeight: 800 }}>
                {t('path.startLesson')} →
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
