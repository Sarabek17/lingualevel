import { useState } from 'react';
import { Button, Card, CenteredSpinner } from '@/shared/ui';
import { formatDuration } from '@/shared/lib/format';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import { useRecorder } from '../hooks/useRecorder';
import { useUploadAudio, useSubmitSpeaking, useSpeakingSubmission } from '../api/speakingApi';
import { SpeakingReport } from './SpeakingReport';
import styles from './speaking.module.css';

const PROMPTS = [
  { prompt: 'Read the sentence aloud clearly.', reference: 'The mission requires careful planning and strong teamwork.' },
  { prompt: 'Describe what you did yesterday. Speak for 30-60 seconds.', reference: '' },
  { prompt: 'Introduce yourself and your role. Speak for about 45 seconds.', reference: '' },
];

interface SpeakingRecorderProps {
  lessonId?: string | null;
}

export function SpeakingRecorder({ lessonId }: SpeakingRecorderProps) {
  const [promptIdx, setPromptIdx] = useState(0);
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  const rec = useRecorder();
  const upload = useUploadAudio();
  const submit = useSubmitSpeaking();
  const poll = useSpeakingSubmission(submissionId);

  const active = PROMPTS[promptIdx]!;
  const submission = poll.data;

  const isEvaluating =
    submissionId !== null &&
    (poll.isLoading || submission?.status === 'pending' || submission?.status === 'processing');
  const isDone = submission?.status === 'needs_review' || submission?.status === 'approved';
  const isFailed = submission?.status === 'failed';

  const busy = upload.isPending || submit.isPending;
  const submitError = upload.error ?? submit.error;

  const onSubmit = async () => {
    if (!rec.blob) return;
    try {
      const media = await upload.mutateAsync(rec.blob);
      const created = await submit.mutateAsync({
        lesson_id: lessonId ?? null,
        prompt_text: active.prompt,
        reference_text: active.reference || null,
        audio_media_id: media.id,
      });
      setSubmissionId(created.id);
    } catch {
      /* xato pastda */
    }
  };

  const reset = () => {
    setSubmissionId(null);
    rec.reset();
  };

  // ── Natija ──
  if (isDone && submission?.ai_report) {
    return (
      <div className={styles.workbench}>
        <SpeakingReport
          report={submission.ai_report}
          finalScore={submission.final_score}
          needsReview={submission.status === 'needs_review'}
        />
        <div className="text-center" style={{ marginTop: 'var(--space-5)' }}>
          <Button variant="ghost" onClick={reset}>
            🎙️ Yana yozib ko‘rish
          </Button>
        </div>
      </div>
    );
  }

  if (isEvaluating) {
    return (
      <div className={styles.workbench}>
        <Card>
          <div className={styles.recorder}>
            <CenteredSpinner />
            <h3>{t('speaking.evaluating')}</h3>
            <p className="muted small">Status: {submission?.status ?? 'pending'}</p>
          </div>
        </Card>
      </div>
    );
  }

  if (isFailed) {
    return (
      <div className={styles.workbench}>
        <Card>
          <div className={styles.recorder}>
            <div style={{ fontSize: '2.5rem' }}>😕</div>
            <h3>{t('common.error')}</h3>
            <Button onClick={reset}>{t('common.retry')}</Button>
          </div>
        </Card>
      </div>
    );
  }

  // ── Yozish ekrani ──
  const micBlocked = rec.status === 'unsupported' || rec.status === 'denied';

  return (
    <div className={`${styles.workbench} stack`}>
      <h1>{t('speaking.title')}</h1>

      <div className="field">
        <label>{t('speaking.prompt')}</label>
        <select
          className="select"
          value={promptIdx}
          onChange={(e) => {
            setPromptIdx(Number(e.target.value));
            rec.reset();
          }}
        >
          {PROMPTS.map((p, i) => (
            <option key={i} value={i}>
              {p.prompt}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.promptBox}>
        <span className="strong">🗣️ {active.prompt}</span>
      </div>

      {active.reference && (
        <div>
          <div className="small muted" style={{ marginBottom: 6 }}>
            {t('speaking.referenceText')}:
          </div>
          <div className={styles.refText}>“{active.reference}”</div>
        </div>
      )}

      {micBlocked && (
        <div className={styles.notice}>
          <strong>⚠️ {t('speaking.micError')}</strong>
        </div>
      )}

      <Card>
        <div className={styles.recorder}>
          {rec.status === 'recording' ? (
            <>
              <button
                className={`${styles.micBtn} ${styles.recording}`}
                onClick={rec.stop}
                aria-label={t('speaking.stop')}
              >
                ⏹
              </button>
              <div className={styles.timer}>{formatDuration(rec.seconds)}</div>
              <p className="muted">{t('speaking.stop')}</p>
            </>
          ) : rec.status === 'recorded' && rec.url ? (
            <>
              <audio className={styles.playback} src={rec.url} controls />
              <div className="row">
                <Button variant="ghost" onClick={rec.reset} disabled={busy}>
                  ↺ {t('speaking.rerecord')}
                </Button>
                <Button onClick={onSubmit} loading={busy}>
                  {t('speaking.submit')}
                </Button>
              </div>
            </>
          ) : (
            <>
              <button
                className={styles.micBtn}
                onClick={rec.start}
                aria-label={t('speaking.record')}
                disabled={micBlocked}
              >
                🎙️
              </button>
              <p className="muted">{t('speaking.record')}</p>
            </>
          )}
        </div>
      </Card>

      {submitError && (
        <div className="pill pill-red" style={{ padding: '10px 14px' }}>
          {isApiError(submitError) ? errorMessage(submitError.code, submitError.message) : t('common.error')}
        </div>
      )}
    </div>
  );
}
