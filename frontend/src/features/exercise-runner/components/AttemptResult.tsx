import type { AttemptResult as AttemptResultType, QuestionPublic } from '@/shared/api/types';
import { Button, StarRating } from '@/shared/ui';
import { t } from '@/app/i18n';
import styles from './exercise.module.css';

interface AttemptResultProps {
  result: AttemptResultType;
  questions: QuestionPublic[];
  onBackToPath: () => void;
  onRetry: () => void;
}

export function AttemptResult({ result, questions, onBackToPath, onRetry }: AttemptResultProps) {
  const prog = result.progression;
  const promptById = new Map(questions.map((q) => [q.id, q.prompt]));

  return (
    <div className={`${styles.result} animate-slide-up`}>
      <div className={`${styles.resultHero} ${result.passed ? styles.resultPass : styles.resultFail}`}>
        <div style={{ fontSize: '2.6rem' }}>{result.passed ? '🎉' : '💪'}</div>
        <h2 style={{ color: '#fff' }}>
          {result.passed ? t('exercise.passed') : t('exercise.failed')}
        </h2>
        <div className={styles.bigScore}>{result.score_percent}%</div>
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }}>
          <StarRating value={result.stars} max={3} size={34} animate />
        </div>
      </div>

      {prog && (
        <div className={styles.rewardRow}>
          <div className={styles.rewardChip}>⚡ +{prog.xp_gained} XP</div>
          <div className={styles.rewardChip}>🔥 {prog.streak_days} {t('gamification.days')}</div>
        </div>
      )}

      {prog?.unlocked_lesson_id && (
        <div className={styles.unlockCard}>
          <div style={{ fontSize: '2rem' }}>🔓</div>
          <h3>{t('exercise.unlockedTitle')}</h3>
          <p>{t('exercise.unlockedBody')}</p>
        </div>
      )}

      {prog && prog.new_badges.length > 0 && (
        <div className="stack-sm" style={{ margin: 'var(--space-4) 0' }}>
          {prog.new_badges.map((b) => (
            <div key={b.code} className="pill pill-gold animate-pop" style={{ padding: '10px 16px', justifyContent: 'center' }}>
              {b.icon || '🏅'} {t('gamification.newBadge')} — {b.title}
            </div>
          ))}
        </div>
      )}

      {/* Savollar bo'yicha tahlil */}
      <div className={styles.reviewList}>
        <h3>{t('exercise.result')}</h3>
        {result.results.map((r, i) => (
          <div key={r.question_id} className={styles.reviewItem}>
            <span className={styles.reviewMark}>
              {r.is_correct === null ? '⏳' : r.is_correct ? '✅' : '❌'}
            </span>
            <div className="grow">
              <div className="strong small">
                {i + 1}. {promptById.get(r.question_id) ?? ''}
              </div>
              <div className="small muted">
                {r.points_awarded} / {r.max_points} ball
              </div>
              {r.explanation && (
                <div className="small" style={{ marginTop: 4 }}>
                  <span className="muted">{t('exercise.explanation')}: </span>
                  {r.explanation}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="row" style={{ marginTop: 'var(--space-5)', justifyContent: 'center' }}>
        {!result.passed && (
          <Button variant="ghost" onClick={onRetry}>
            {t('exercise.tryAgain')}
          </Button>
        )}
        <Button onClick={onBackToPath}>{t('exercise.backToPath')}</Button>
      </div>
    </div>
  );
}
