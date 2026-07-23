import { useState } from 'react';
import { Button, Card, QueryState, EmptyState, toast } from '@/shared/ui';
import { AudioPlayer } from '@/shared/media';
import { formatDateTime } from '@/shared/lib/format';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { SpeakingSubmission, WritingSubmission } from '@/shared/api/types';
import {
  useWritingQueue,
  useSpeakingQueue,
  useReviewWriting,
  useReviewSpeaking,
} from '../api/reviewApi';
import styles from '../../admin.module.css';

type Tab = 'writing' | 'speaking';

export function ReviewQueue() {
  const [tab, setTab] = useState<Tab>('writing');
  const writing = useWritingQueue();
  const speaking = useSpeakingQueue();

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1>{t('admin.reviewQueue')}</h1>
          <p className="muted">AI baholarini tasdiqlang yoki to‘g‘rilang</p>
        </div>
        <div className="row">
          <Button variant={tab === 'writing' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('writing')}>
            ✍️ Writing {writing.data ? `(${writing.data.length})` : ''}
          </Button>
          <Button variant={tab === 'speaking' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('speaking')}>
            🎙️ Speaking {speaking.data ? `(${speaking.data.length})` : ''}
          </Button>
        </div>
      </div>

      {tab === 'writing' ? (
        <QueryState isLoading={writing.isLoading} isError={writing.isError} error={writing.error} onRetry={() => writing.refetch()}>
          {writing.data && writing.data.length > 0 ? (
            <div className="stack">
              {writing.data.map((s) => (
                <WritingReviewCard key={s.id} sub={s} />
              ))}
            </div>
          ) : (
            <EmptyState icon="🎉" title="Navbat bo‘sh" description="Tasdiqlash kutayotgan writing yo‘q." />
          )}
        </QueryState>
      ) : (
        <QueryState isLoading={speaking.isLoading} isError={speaking.isError} error={speaking.error} onRetry={() => speaking.refetch()}>
          {speaking.data && speaking.data.length > 0 ? (
            <div className="stack">
              {speaking.data.map((s) => (
                <SpeakingReviewCard key={s.id} sub={s} />
              ))}
            </div>
          ) : (
            <EmptyState icon="🎉" title="Navbat bo‘sh" description="Tasdiqlash kutayotgan speaking yo‘q." />
          )}
        </QueryState>
      )}
    </div>
  );
}

function ApproveForm({
  defaultScore,
  onApprove,
  pending,
}: {
  defaultScore: number;
  onApprove: (score: number, comment: string) => void;
  pending: boolean;
}) {
  const [score, setScore] = useState(defaultScore);
  const [comment, setComment] = useState('');
  return (
    <div className="row wrap" style={{ marginTop: 'var(--space-3)', gap: 'var(--space-2)' }}>
      <div className="field" style={{ width: 120 }}>
        <label>{t('admin.finalScore')}</label>
        <input className="input" type="number" min={0} max={100} value={score} onChange={(e) => setScore(Number(e.target.value))} />
      </div>
      <div className="field grow">
        <label>{t('admin.teacherComment')}</label>
        <input className="input" value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>
      <Button onClick={() => onApprove(score, comment)} loading={pending} style={{ alignSelf: 'flex-end' }}>
        ✓ {t('admin.approve')}
      </Button>
    </div>
  );
}

function WritingReviewCard({ sub }: { sub: WritingSubmission }) {
  const review = useReviewWriting();
  const approve = async (final_score: number, teacher_comment: string) => {
    try {
      await review.mutateAsync({ id: sub.id, final_score, teacher_comment });
      toast.success('Tasdiqlandi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };
  return (
    <Card>
      <div className="row-between wrap">
        <span className="pill pill-blue">✍️ Writing</span>
        <span className="faint small">{formatDateTime(sub.created_at)}</span>
      </div>
      {sub.prompt_text && <p className="muted small" style={{ marginTop: 8 }}>📝 {sub.prompt_text}</p>}
      <div className="card card-tight" style={{ marginTop: 8, background: 'var(--bg-sunken)' }}>
        {sub.text}
      </div>
      <div className="row wrap" style={{ marginTop: 8, gap: 8 }}>
        <span className="pill">AI ball: {sub.ai_score ?? '—'}</span>
        <span className="pill">{sub.word_count} so‘z</span>
      </div>
      {sub.ai_feedback?.summary && <p className="small muted" style={{ marginTop: 8 }}>{sub.ai_feedback.summary}</p>}
      <ApproveForm defaultScore={sub.ai_score ?? 70} onApprove={approve} pending={review.isPending} />
    </Card>
  );
}

function SpeakingReviewCard({ sub }: { sub: SpeakingSubmission }) {
  const review = useReviewSpeaking();
  const approve = async (final_score: number, teacher_comment: string) => {
    try {
      await review.mutateAsync({ id: sub.id, final_score, teacher_comment });
      toast.success('Tasdiqlandi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };
  return (
    <Card>
      <div className="row-between wrap">
        <span className="pill pill-red">🎙️ Speaking</span>
        <span className="faint small">{formatDateTime(sub.created_at)}</span>
      </div>
      {sub.prompt_text && <p className="muted small" style={{ marginTop: 8 }}>🗣️ {sub.prompt_text}</p>}
      <div style={{ marginTop: 8 }}>
        <AudioPlayer mediaId={sub.audio_media_id} />
      </div>
      {sub.transcript && (
        <div className="card card-tight" style={{ marginTop: 8, background: 'var(--bg-sunken)' }}>
          {sub.transcript}
        </div>
      )}
      <div className="row wrap" style={{ marginTop: 8, gap: 8 }}>
        <span className="pill">AI ball: {sub.ai_score ?? '—'}</span>
        {sub.ai_report?.accuracy_percent != null && (
          <span className="pill">Aniqlik: {Math.round(sub.ai_report.accuracy_percent)}%</span>
        )}
      </div>
      <ApproveForm defaultScore={sub.ai_score ?? 70} onApprove={approve} pending={review.isPending} />
    </Card>
  );
}
