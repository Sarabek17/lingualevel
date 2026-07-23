import { useCallback, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStartAttempt } from '@/features/exercise-runner/api/testingApi';
import { ExerciseRunner } from '@/features/exercise-runner/components/ExerciseRunner';
import { CenteredSpinner, EmptyState, Button } from '@/shared/ui';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';

export function ExercisePage() {
  const { testId } = useParams<{ testId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const start = useStartAttempt();

  const lessonId = searchParams.get('lesson');
  const lastCourse = localStorage.getItem('et.lastCourse');

  const begin = useCallback(() => {
    if (testId) start.mutate(testId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testId]);

  useEffect(() => {
    begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testId]);

  const backToPath = () => {
    if (lastCourse) navigate(`/learn/${lastCourse}`);
    else navigate('/');
  };

  const exit = () => {
    if (lessonId) navigate(`/lesson/${lessonId}`);
    else backToPath();
  };

  if (start.isPending || start.isIdle) {
    return <CenteredSpinner label={t('common.loading')} />;
  }

  if (start.isError) {
    const msg = isApiError(start.error)
      ? errorMessage(start.error.code, start.error.message)
      : t('common.error');
    return (
      <EmptyState
        icon="😕"
        title={t('common.error')}
        description={msg}
        action={
          <div className="row">
            <Button variant="ghost" onClick={exit}>
              {t('common.back')}
            </Button>
            <Button onClick={begin}>{t('common.retry')}</Button>
          </div>
        }
      />
    );
  }

  if (!start.data) return null;

  return (
    <ExerciseRunner
      attempt={start.data}
      onExit={exit}
      onBackToPath={backToPath}
      onRetry={begin}
    />
  );
}
