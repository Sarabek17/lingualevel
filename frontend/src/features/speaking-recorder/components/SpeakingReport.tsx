import type { SpeakingReport as Report } from '@/shared/api/types';
import { Card } from '@/shared/ui';
import { pct } from '@/shared/lib/format';
import { t } from '@/app/i18n';
import styles from './speaking.module.css';

export function SpeakingReport({
  report,
  finalScore,
  needsReview,
}: {
  report: Report;
  finalScore: number | null;
  needsReview: boolean;
}) {
  const score = finalScore ?? report.overall_score;
  return (
    <div className="stack">
      <Card>
        <div className="row-between wrap">
          <div>
            <h2>{t('speaking.report')}</h2>
            {needsReview && <span className="pill" style={{ marginTop: 6 }}>⏳ {t('writing.teacherReview')}</span>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '2.6rem', fontWeight: 900, color: 'var(--c-primary-dark)' }}>
              {score}
            </div>
            <div className="small muted">/ 100</div>
          </div>
        </div>
      </Card>

      <div className={styles.metrics}>
        {report.accuracy_percent !== null && report.accuracy_percent !== undefined && (
          <div className={styles.metric}>
            <div className={styles.metricNum} style={{ color: 'var(--c-primary-dark)' }}>
              {pct(report.accuracy_percent)}
            </div>
            <div className="small muted">{t('speaking.accuracy')}</div>
          </div>
        )}
        <div className={styles.metric}>
          <div className={styles.metricNum}>{Math.round(report.words_per_minute)}</div>
          <div className="small muted">{t('speaking.wpm')}</div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricNum} style={{ color: 'var(--c-secondary-dark)' }}>
            {report.fluency_score}
          </div>
          <div className="small muted">{t('speaking.fluency')}</div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricNum}>{Math.round(report.duration_seconds)}s</div>
          <div className="small muted">{t('speaking.duration')}</div>
        </div>
      </div>

      <Card>
        <h3 style={{ marginBottom: 'var(--space-2)' }}>{t('speaking.transcript')}</h3>
        <div className={styles.transcriptBox}>{report.transcript || '—'}</div>
      </Card>

      {report.mispronounced_words.length > 0 && (
        <Card>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>{t('speaking.mispronounced')}</h3>
          <div className={styles.mispron}>
            {report.mispronounced_words.map((w, i) => (
              <span key={i} className={styles.mispronChip}>
                {w}
              </span>
            ))}
          </div>
        </Card>
      )}

      {report.summary && (
        <Card>
          <h3 style={{ marginBottom: 'var(--space-2)' }}>{t('writing.summary')}</h3>
          <p className="muted">{report.summary}</p>
        </Card>
      )}
    </div>
  );
}
