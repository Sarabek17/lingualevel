import { useState } from 'react';
import {
  useReviewSession,
  useVocabSets,
  useVocabStats,
} from '@/features/vocab-trainer/api/vocabApi';
import { VocabSession } from '@/features/vocab-trainer/components/VocabSession';
import { Card, Button, CenteredSpinner, EmptyState } from '@/shared/ui';
import { t } from '@/app/i18n';
import styles from '@/features/vocab-trainer/components/vocab.module.css';

export function VocabPage() {
  const [inSession, setInSession] = useState(false);
  const stats = useVocabStats();
  const sets = useVocabSets();
  const session = useReviewSession(20, inSession);

  if (inSession) {
    if (session.isLoading) return <CenteredSpinner label={t('common.loading')} />;
    return (
      <VocabSession
        cards={session.data ?? []}
        onDone={() => {
          setInSession(false);
          void session.refetch();
          void stats.refetch();
        }}
      />
    );
  }

  return (
    <div className="stack">
      <div>
        <h1>{t('vocab.title')}</h1>
        <p className="muted">Spaced repetition (SM-2) bilan so‘z yodlash</p>
      </div>

      {/* Statistika */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{stats.data?.total_words ?? '—'}</div>
          <div className="small muted">{t('vocab.totalWords')}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum} style={{ color: 'var(--c-primary-dark)' }}>
            {stats.data?.learned ?? '—'}
          </div>
          <div className="small muted">{t('vocab.learned')}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum} style={{ color: 'var(--c-flame)' }}>
            {stats.data?.due_today ?? '—'}
          </div>
          <div className="small muted">{t('vocab.dueToday')}</div>
        </div>
      </div>

      <Card>
        <div className="row-between wrap">
          <div>
            <h3>{t('vocab.startReview')}</h3>
            <p className="muted small">
              {stats.data?.due_today
                ? `${stats.data.due_today} ta karta takrorga tayyor`
                : t('vocab.noDue')}
            </p>
          </div>
          <Button size="lg" onClick={() => setInSession(true)}>
            ▶ {t('vocab.startReview')}
          </Button>
        </div>
      </Card>

      {/* To'plamlar */}
      <div>
        <h3 style={{ marginBottom: 'var(--space-3)' }}>{t('vocab.sets')}</h3>
        {sets.isLoading ? (
          <CenteredSpinner />
        ) : !sets.data || sets.data.length === 0 ? (
          <EmptyState icon="📚" title={t('common.empty')} />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 'var(--space-3)',
            }}
          >
            {sets.data.map((s) => (
              <Card key={s.id} tight>
                <div className="strong">{s.title}</div>
                <div className="small muted">{s.description || '—'}</div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
