import { useNavigate, useParams } from 'react-router-dom';
import { useLearningPath } from '@/features/learning-path/api/pathApi';
import { useMyLevels } from '@/features/level-exam/api/examApi';
import { PathView } from '@/features/learning-path/components/PathView';
import { QueryState } from '@/shared/ui';
import styles from '@/features/level-exam/components/exam.module.css';

export function PathPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch } = useLearningPath(courseId);
  const levels = useMyLevels();

  // Shu kurs qaysi darajaga tegishli — darslar tugagach imtihonga chaqiramiz
  const levelRow = levels.data?.find((row) => courseId && row.course_ids.includes(courseId));
  const exam = levelRow?.exam ?? null;
  const showExamCall = exam?.state === 'available' || exam?.state === 'passed';

  return (
    <QueryState
      isLoading={isLoading}
      isError={isError}
      error={error}
      onRetry={() => refetch()}
    >
      {data && (
        <div className="stack">
          {showExamCall && levelRow && (
            <div
              className={`${styles.examBar} ${
                exam.state === 'passed' ? styles.examBarPassed : styles.examBarReady
              }`}
              data-testid="path-exam-banner"
            >
              <div className={styles.examBarText}>
                <div className={styles.examBarTitle}>
                  {exam.state === 'passed'
                    ? `🏆 ${levelRow.level} daraja imtihonidan o‘tgansiz`
                    : `🎓 ${levelRow.level} daraja imtihoniga tayyorsiz!`}
                </div>
                <div className={styles.examBarSub}>
                  {exam.draw_count} ta savol · o‘tish uchun {exam.correct_needed} ta to‘g‘ri javob
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => navigate(`/exam/${levelRow.level}`)}>
                {exam.state === 'passed' ? 'Qayta topshirish' : 'Imtihonga kirish'} →
              </button>
            </div>
          )}
          <PathView path={data} />
        </div>
      )}
    </QueryState>
  );
}
