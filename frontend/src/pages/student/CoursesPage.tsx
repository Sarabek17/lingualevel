import { useNavigate } from 'react-router-dom';
import { useCourses } from '@/features/learning-path/api/pathApi';
import { Card, CenteredSpinner, EmptyState } from '@/shared/ui';
import type { CEFRLevel, Course } from '@/shared/api/types';
import { CEFR_LEVELS } from '@/shared/lib/constants';
import { t } from '@/app/i18n';

const LAST_COURSE_KEY = 'et.lastCourse';

// CEFR darajalari uchun o'zbekcha tavsif (bo'lim sarlavhasida ko'rsatiladi).
const LEVEL_NAMES: Record<CEFRLevel, string> = {
  A1: 'Boshlang‘ich',
  A2: 'Elementar',
  B1: 'O‘rta',
  B2: 'O‘rta-yuqori',
  C1: 'Ilg‘or',
  C2: 'Malakali',
};

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
  gap: 'var(--space-4)',
} as const;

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

  // Kurslarni CEFR darajasi bo'yicha guruhlaymiz (A1 -> C2 tartibida).
  const byLevel = new Map<CEFRLevel, Course[]>();
  for (const c of data) {
    const list = byLevel.get(c.level) ?? [];
    list.push(c);
    byLevel.set(c.level, list);
  }
  const orderedLevels = CEFR_LEVELS.filter((lvl) => (byLevel.get(lvl)?.length ?? 0) > 0);

  return (
    <div className="stack">
      <div>
        <h1>{t('path.courses')}</h1>
        <p className="muted">{t('path.chooseCourse')}</p>
      </div>

      {orderedLevels.map((lvl) => (
        <section key={lvl} className="stack-sm">
          <div className="row" style={{ alignItems: 'center', gap: 'var(--space-2)' }}>
            <span className="pill pill-blue" style={{ fontSize: '0.95rem', fontWeight: 800 }}>
              {lvl}
            </span>
            <h2 style={{ margin: 0 }}>{LEVEL_NAMES[lvl]}</h2>
            <span className="muted small">({byLevel.get(lvl)!.length})</span>
          </div>
          <div style={gridStyle}>
            {byLevel.get(lvl)!.map((course) => (
              <Card key={course.id} hover onClick={() => open(course)}>
                <div className="stack-sm">
                  {course.status === 'draft' && (
                    <div className="row-between">
                      <span className="pill pill-red">{t('admin.draft')}</span>
                    </div>
                  )}
                  <h3>{course.title}</h3>
                  <p className="muted small">{course.description || '—'}</p>
                  <div className="row" style={{ color: 'var(--c-primary-dark)', fontWeight: 800 }}>
                    {t('path.startLesson')} →
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
