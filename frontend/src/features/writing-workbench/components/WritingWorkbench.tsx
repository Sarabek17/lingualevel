import { useMemo, useState } from 'react';
import { Button, Card, CenteredSpinner } from '@/shared/ui';
import { countWords } from '@/shared/lib/format';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import { useSubmitWriting, useWritingSubmission } from '../api/writingApi';
import { FeedbackView } from './FeedbackView';
import styles from './writing.module.css';

interface WritingWorkbenchProps {
  defaultPrompt?: string;
  lessonId?: string | null;
}

const PROMPTS = [
  'Describe your daily routine in the military academy. (60-100 words)',
  'Write about your hometown and why it is important to you. (80-120 words)',
  'Explain the importance of teamwork in a mission. (100-150 words)',
];

export function WritingWorkbench({ defaultPrompt, lessonId }: WritingWorkbenchProps) {
  const [prompt, setPrompt] = useState(defaultPrompt ?? PROMPTS[0]!);
  const [text, setText] = useState('');
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  const submit = useSubmitWriting();
  const poll = useWritingSubmission(submissionId);

  const wordCount = useMemo(() => countWords(text), [text]);

  const submission = poll.data;
  const isEvaluating =
    submissionId !== null &&
    (poll.isLoading || submission?.status === 'pending' || submission?.status === 'processing');
  const isDone =
    submission?.status === 'needs_review' || submission?.status === 'approved';
  const isFailed = submission?.status === 'failed';

  const onSubmit = async () => {
    try {
      const created = await submit.mutateAsync({
        lesson_id: lessonId ?? null,
        prompt_text: prompt,
        text,
      });
      setSubmissionId(created.id);
    } catch {
      /* xato pastda ko'rsatiladi */
    }
  };

  const reset = () => {
    setSubmissionId(null);
    setText('');
  };

  // Natija tayyor
  if (isDone && submission?.ai_feedback) {
    return (
      <div className={styles.workbench}>
        <FeedbackView
          feedback={submission.ai_feedback}
          text={submission.text}
          finalScore={submission.final_score}
          needsReview={submission.status === 'needs_review'}
        />
        <div className="text-center" style={{ marginTop: 'var(--space-5)' }}>
          <Button variant="ghost" onClick={reset}>
            ✍️ Yangi matn yozish
          </Button>
        </div>
      </div>
    );
  }

  // Baholanmoqda
  if (isEvaluating) {
    return (
      <div className={styles.workbench}>
        <Card>
          <div className={styles.evaluating}>
            <CenteredSpinner />
            <h3>{t('writing.evaluating')}</h3>
            <p className="muted small">Status: {submission?.status ?? 'pending'}</p>
          </div>
        </Card>
      </div>
    );
  }

  // Xatolik bilan tugadi
  if (isFailed) {
    return (
      <div className={styles.workbench}>
        <Card>
          <div className={styles.evaluating}>
            <div style={{ fontSize: '2.5rem' }}>😕</div>
            <h3>{t('common.error')}</h3>
            <p className="muted">AI baholash bajarilmadi. Qayta urinib ko‘ring.</p>
            <Button onClick={reset}>{t('common.retry')}</Button>
          </div>
        </Card>
      </div>
    );
  }

  // Yozish formasi
  return (
    <div className={`${styles.workbench} stack`}>
      <div>
        <h1>{t('writing.title')}</h1>
      </div>

      <div className="field">
        <label>{t('writing.prompt')}</label>
        <select className="select" value={prompt} onChange={(e) => setPrompt(e.target.value)}>
          {PROMPTS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.promptBox}>
        <span className="strong">📝 {prompt}</span>
      </div>

      <div className="field">
        <label>{t('writing.yourText')}</label>
        <textarea
          className="textarea"
          style={{ minHeight: 260 }}
          placeholder={t('writing.placeholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className={styles.counter}>
          <span className="small muted">
            {wordCount} {t('writing.words')}
          </span>
        </div>
      </div>

      {submit.isError && (
        <div className="pill pill-red" style={{ padding: '10px 14px' }}>
          {isApiError(submit.error) ? errorMessage(submit.error.code, submit.error.message) : t('common.error')}
        </div>
      )}

      <Button
        size="lg"
        onClick={onSubmit}
        loading={submit.isPending}
        disabled={wordCount < 3}
      >
        {t('writing.submit')}
      </Button>
    </div>
  );
}
