import type { WritingFeedback } from '@/shared/api/types';
import { Card, ProgressBar } from '@/shared/ui';
import { t } from '@/app/i18n';
import { GrammarHighlightedText } from './GrammarHighlightedText';
import styles from './writing.module.css';

interface FeedbackViewProps {
  feedback: WritingFeedback;
  text: string;
  finalScore: number | null;
  needsReview: boolean;
}

export function FeedbackView({ feedback, text, finalScore, needsReview }: FeedbackViewProps) {
  const score = finalScore ?? feedback.overall_score;

  return (
    <div className="stack">
      <div className={styles.scoreHero}>
        <div className={styles.scoreCircle}>
          <span className={styles.scoreNum}>{score}</span>
          <span className="small">/ 100</span>
        </div>
        <div>
          <h2 style={{ color: '#fff' }}>{t('writing.overallScore')}</h2>
          {needsReview && (
            <span className="pill" style={{ marginTop: 6 }}>
              ⏳ {t('writing.teacherReview')}
            </span>
          )}
        </div>
      </div>

      {/* Rubrika */}
      {feedback.rubric.length > 0 && (
        <Card>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>{t('writing.rubric')}</h3>
          {feedback.rubric.map((r) => (
            <div key={r.criterion} className={styles.rubricRow}>
              <div className={styles.rubricTop}>
                <span>{r.criterion}</span>
                <span className="muted">
                  {r.score} / {r.max_score}
                </span>
              </div>
              <ProgressBar value={r.score} max={r.max_score} height={12} />
              {r.comment && <div className="small muted" style={{ marginTop: 4 }}>{r.comment}</div>}
            </div>
          ))}
        </Card>
      )}

      {/* Grammatik xatolar */}
      <Card>
        <div className="row-between" style={{ marginBottom: 'var(--space-3)' }}>
          <h3>{t('writing.grammarIssues')}</h3>
          <span className={feedback.grammar_issues.length ? 'pill pill-red' : 'pill pill-primary'}>
            {feedback.grammar_issues.length || t('writing.noIssues')}
          </span>
        </div>
        <GrammarHighlightedText text={text} issues={feedback.grammar_issues} />
      </Card>

      {/* Kuchli / yaxshilash */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--space-3)' }}>
        {feedback.strengths.length > 0 && (
          <Card>
            <h3 style={{ marginBottom: 'var(--space-2)' }}>💪 {t('writing.strengths')}</h3>
            <div className={styles.chips}>
              {feedback.strengths.map((s, i) => (
                <div key={i} className={styles.chipGood}>
                  {s}
                </div>
              ))}
            </div>
          </Card>
        )}
        {feedback.improvements.length > 0 && (
          <Card>
            <h3 style={{ marginBottom: 'var(--space-2)' }}>📈 {t('writing.improvements')}</h3>
            <div className={styles.chips}>
              {feedback.improvements.map((s, i) => (
                <div key={i} className={styles.chipImprove}>
                  {s}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {feedback.summary && (
        <Card>
          <h3 style={{ marginBottom: 'var(--space-2)' }}>{t('writing.summary')}</h3>
          <p className="muted">{feedback.summary}</p>
        </Card>
      )}
    </div>
  );
}
