import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMyLevels, useStartLevelExam } from '@/features/level-exam/api/examApi';
import { ExerciseRunner } from '@/features/exercise-runner/components/ExerciseRunner';
import { Button, CenteredSpinner, EmptyState } from '@/shared/ui';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import { CEFR_LEVELS } from '@/shared/lib/constants';
import type { CEFRLevel, ExamState } from '@/shared/api/types';
import styles from '@/features/level-exam/components/exam.module.css';

/** Imtihon boshlanmaydigan holatlar uchun tushuntirish. */
const BLOCKED_TEXT: Record<string, string> = {
  none: 'Bu daraja uchun imtihon hali yaratilmagan. O‘qituvchi tayyorlaganda shu yerda paydo bo‘ladi.',
  locked: 'Avval oldingi daraja imtihonidan o‘ting.',
  not_ready: 'Imtihon tayyorlanmoqda — o‘qituvchi savollar bankini to‘ldirmoqda.',
  lessons_incomplete: 'Imtihonga kirish uchun avval darajaning barcha darslarini tugating.',
  attempts_exhausted: 'Imtihon urinishlari tugadi. O‘qituvchingizga murojaat qiling.',
};

export function LevelExamPage() {
  const { level } = useParams<{ level: string }>();
  const navigate = useNavigate();
  const levels = useMyLevels();
  const start = useStartLevelExam();
  const [started, setStarted] = useState(false);

  const cefr = (level ?? '').toUpperCase() as CEFRLevel;
  const valid = CEFR_LEVELS.includes(cefr);
  const row = levels.data?.find((l) => l.level === cefr);
  const exam = row?.exam ?? null;

  const begin = useCallback(() => {
    if (!valid) return;
    setStarted(true);
    start.mutate(cefr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cefr, valid]);

  const backToCourses = () => navigate('/courses');

  if (!valid) {
    return (
      <EmptyState
        icon="❓"
        title="Daraja topilmadi"
        description="Bunday CEFR darajasi mavjud emas."
        action={<Button onClick={backToCourses}>{t('path.courses')}</Button>}
      />
    );
  }

  // ── Imtihon boshlangan: savollar ekrani ──
  if (started) {
    if (start.isPending || start.isIdle) return <CenteredSpinner label="Imtihon tayyorlanmoqda…" />;
    if (start.isError) {
      const msg = isApiError(start.error)
        ? errorMessage(start.error.code, start.error.message)
        : t('common.error');
      return (
        <EmptyState
          icon="😕"
          title="Imtihonni boshlab bo‘lmadi"
          description={msg}
          action={
            <div className="row">
              <Button variant="ghost" onClick={() => setStarted(false)}>
                {t('common.back')}
              </Button>
              <Button onClick={begin}>{t('common.retry')}</Button>
            </div>
          }
        />
      );
    }
    if (start.data) {
      return (
        <ExerciseRunner
          attempt={start.data}
          onExit={backToCourses}
          onBackToPath={backToCourses}
          onRetry={begin}
        />
      );
    }
  }

  if (levels.isLoading) return <CenteredSpinner label={t('common.loading')} />;

  // ── Kirish ekrani ──
  const state: ExamState = exam?.state ?? 'none';
  const canStart = state === 'available' || state === 'passed';
  const lessonsLeft = row ? row.lessons_total - row.lessons_completed : 0;

  return (
    <div className={styles.intro}>
      <div className={styles.hero}>
        <span className={styles.heroBadge}>{cefr} DARAJA IMTIHONI</span>
        <div className={styles.heroTitle}>
          {state === 'passed' ? 'Siz bu imtihondan o‘tgansiz 🏆' : 'Yakuniy sinov'}
        </div>
        <p className={styles.heroSub}>
          {exam
            ? `${exam.draw_count} ta savol · kamida ${exam.correct_needed} tasiga to‘g‘ri javob bersangiz keyingi daraja ochiladi`
            : 'Imtihon hali tayyorlanmagan'}
        </p>
      </div>

      {exam && (
        <div className={styles.facts}>
          <div className={styles.fact}>
            <div className={styles.factValue}>{exam.draw_count}</div>
            <div className={styles.factLabel}>savol tushadi</div>
          </div>
          <div className={styles.fact}>
            <div className={styles.factValue}>{exam.correct_needed}</div>
            <div className={styles.factLabel}>to‘g‘ri javob kerak</div>
          </div>
          <div className={styles.fact}>
            <div className={styles.factValue}>
              {exam.time_limit_seconds ? `${Math.round(exam.time_limit_seconds / 60)}′` : '∞'}
            </div>
            <div className={styles.factLabel}>daqiqa</div>
          </div>
          <div className={styles.fact}>
            <div className={styles.factValue}>
              {exam.attempts_used}
              {exam.max_attempts ? `/${exam.max_attempts}` : ''}
            </div>
            <div className={styles.factLabel}>urinish</div>
          </div>
        </div>
      )}

      {row && (
        <div className={styles.rules}>
          <div className="strong">Imtihon qoidalari</div>
          <ul>
            <li>
              Savollar bankdan tasodifiy tanlanadi — har safar boshqacha variant tushadi.
            </li>
            <li>
              Darajaning darslari: <b>{row.lessons_completed}</b> / {row.lessons_total} tugatilgan.
            </li>
            {exam && exam.best_score > 0 && (
              <li>
                Eng yaxshi natijangiz: <b>{exam.best_score}%</b>.
              </li>
            )}
            <li>Boshlagach oxirigacha yeching — natija darhol chiqadi.</li>
            <li>Ba‘zi savollarda audio bo‘ladi: tinglab, so‘ng javob bering.</li>
          </ul>
        </div>
      )}

      {!canStart && (
        <div className={styles.blocked} data-testid="exam-blocked">
          <div style={{ fontSize: 28 }}>🔒</div>
          <div style={{ marginTop: 8 }}>
            {BLOCKED_TEXT[state] ?? 'Imtihonni hozir boshlab bo‘lmaydi.'}
            {state === 'lessons_incomplete' && lessonsLeft > 0 && (
              <div className="small" style={{ marginTop: 6 }}>
                Yana {lessonsLeft} ta dars qoldi.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
        <Button variant="ghost" onClick={backToCourses}>
          ← {t('path.courses')}
        </Button>
        {canStart && (
          <Button onClick={begin} data-testid="start-level-exam">
            {state === 'passed' ? 'Qayta topshirish' : 'Imtihonni boshlash'} →
          </Button>
        )}
      </div>
    </div>
  );
}
