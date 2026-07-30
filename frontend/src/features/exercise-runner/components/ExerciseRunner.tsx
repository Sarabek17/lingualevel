import { useEffect, useMemo, useState } from 'react';
import type {
  AnswerSubmit,
  AttemptStart,
  QuestionResponse,
  UUID,
} from '@/shared/api/types';
import { Button, ProgressBar } from '@/shared/ui';
import { SmartMedia } from '@/shared/media';
import { formatDuration } from '@/shared/lib/format';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import { questionRegistry, hasAnswer } from '../question-types/registry';
import { useSubmitAttempt } from '../api/testingApi';
import { AttemptResult } from './AttemptResult';
import styles from './exercise.module.css';

interface ExerciseRunnerProps {
  attempt: AttemptStart;
  onExit: () => void;
  onBackToPath: () => void;
  onRetry: () => void;
}

export function ExerciseRunner({ attempt, onExit, onBackToPath, onRetry }: ExerciseRunnerProps) {
  const questions = attempt.questions;
  const [step, setStep] = useState(0);
  const [responses, setResponses] = useState<Record<UUID, QuestionResponse>>({});
  const submit = useSubmitAttempt();

  const total = questions.length;
  const question = questions[step];
  const isLast = step === total - 1;

  // ── Vaqt limiti (ixtiyoriy) ──
  const [timeLeft, setTimeLeft] = useState<number | null>(attempt.time_limit_seconds ?? null);
  useEffect(() => {
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      void doSubmit();
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((v) => (v === null ? null : v - 1)), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const answers: AnswerSubmit[] = useMemo(
    () =>
      questions.map((q) => ({
        question_id: q.id,
        response: responses[q.id] ?? {},
      })),
    [questions, responses],
  );

  const doSubmit = async () => {
    if (submit.isPending || submit.isSuccess) return;
    await submit.mutateAsync({ attemptId: attempt.attempt_id, answers });
  };

  // Natija tayyor bo'lsa — natija ekrani.
  if (submit.isSuccess && submit.data) {
    return (
      <AttemptResult
        result={submit.data}
        questions={questions}
        onBackToPath={onBackToPath}
        onRetry={onRetry}
      />
    );
  }

  if (!question) {
    return (
      <div className={styles.runner}>
        <p className="muted text-center">Bu testda savollar yo‘q.</p>
        <Button onClick={onBackToPath}>{t('exercise.backToPath')}</Button>
      </div>
    );
  }

  const Component = questionRegistry[question.type];
  const answered = hasAnswer(question.type, responses[question.id]);
  const lowTime = timeLeft !== null && timeLeft <= 15;

  const setResponse = (r: QuestionResponse) =>
    setResponses((prev) => ({ ...prev, [question.id]: r }));

  return (
    <div className={styles.runner}>
      <div className={styles.topBar}>
        <button className={styles.closeX} onClick={onExit} aria-label={t('common.close')}>
          ×
        </button>
        <div className="grow">
          <ProgressBar value={step + 1} max={total} height={8} />
        </div>
        <span className="small muted" style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
          {step + 1} / {total}
        </span>
        {timeLeft !== null && (
          <span className={`${styles.timer} ${lowTime ? styles.timerLow : ''}`}>
            ⏱ {formatDuration(timeLeft)}
          </span>
        )}
      </div>

      {/* key={step} — har savol yangi kirish animatsiyasi bilan keladi */}
      <div className={`${styles.qBody} animate-rise`} key={step}>
        <div className={styles.promptLabel}>{t('exercise.question')}</div>
        <div className={styles.prompt}>{question.prompt}</div>

        {question.media_id && (
          <div style={{ marginBottom: 'var(--space-5)' }}>
            {/* Savol mediasi: turi meta orqali aniqlanadi (listening=audio, reading=rasm...) */}
            <SmartMedia mediaId={question.media_id} />
          </div>
        )}

        {Component ? (
          <Component question={question} value={responses[question.id]} onChange={setResponse} />
        ) : (
          <div className="card card-tight muted">
            Bu savol turi ({question.type}) alohida oqimda baholanadi.
          </div>
        )}
      </div>

      {submit.isError && (
        <div className="pill pill-red" style={{ padding: '10px 14px', marginTop: 12 }}>
          {isApiError(submit.error) ? errorMessage(submit.error.code, submit.error.message) : t('common.error')}
        </div>
      )}

      <div className={styles.footer}>
        {step > 0 && (
          <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
            ← {t('common.back')}
          </Button>
        )}
        <div className="spacer" />
        {isLast ? (
          <Button onClick={doSubmit} loading={submit.isPending} disabled={!answered}>
            {t('exercise.finish')}
          </Button>
        ) : (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!answered}>
            {t('common.continue')} →
          </Button>
        )}
      </div>
    </div>
  );
}
