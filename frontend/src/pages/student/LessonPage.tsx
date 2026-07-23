import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLesson } from '@/features/lesson-player/api/lessonApi';
import { LessonPlayer } from '@/features/lesson-player/components/LessonPlayer';
import { Button, EmptyState, QueryState } from '@/shared/ui';
import { t } from '@/app/i18n';
import lessonStyles from '@/features/lesson-player/components/lesson.module.css';

/**
 * Dars sahifasi: kontent + "Mashqni boshlash".
 *
 * Test ID backend'dan keladi (GET /learn/lessons/{id} → test_id). Zaxira sifatida
 * `?test=<id>` query param ham qabul qilinadi.
 */
export function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch } = useLesson(lessonId);

  const goExercise = (testId: string) => {
    if (!testId) return;
    navigate(`/exercise/${testId.trim()}?lesson=${lessonId}`);
  };

  return (
    <div>
      <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 12 }}>
        ← {t('common.back')}
      </button>

      <QueryState isLoading={isLoading} isError={isError} error={error} onRetry={() => refetch()}>
        {data && (
          <>
            <LessonPlayer lesson={data} />
            <div className={lessonStyles.lessonFooter}>
              {(() => {
                const testId = data.test_id ?? searchParams.get('test');
                return testId ? (
                  <Button size="lg" block onClick={() => goExercise(testId)}>
                    {t('lesson.startExercise')} →
                  </Button>
                ) : (
                  <EmptyState
                    icon="📝"
                    title={t('lesson.noExercise')}
                    description={t('lesson.noExerciseHint')}
                  />
                );
              })()}
            </div>
          </>
        )}
      </QueryState>
    </div>
  );
}
