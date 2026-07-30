import { useState } from 'react';
import type { ReviewCard } from '@/shared/api/types';
import { ProgressBar, Button, EmptyState } from '@/shared/ui';
import { Confetti } from '@/shared/ui/Confetti';
import { REVIEW_GRADES } from '@/shared/lib/constants';
import { t } from '@/app/i18n';
import { Flashcard } from './Flashcard';
import { useGradeCard } from '../api/vocabApi';
import styles from './vocab.module.css';

interface VocabSessionProps {
  cards: ReviewCard[];
  onDone: () => void;
}

export function VocabSession({ cards, onDone }: VocabSessionProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const grade = useGradeCard();

  if (cards.length === 0) {
    return <EmptyState icon="🎉" title={t('vocab.noDue')} />;
  }

  if (index >= cards.length) {
    return (
      <div className={`${styles.session} text-center animate-slide-up`} style={{ position: 'relative' }}>
        <Confetti burst count={110} />
        <div className="animate-bounce-in" style={{ fontSize: '3.5rem' }}>🎉</div>
        <h2>{t('vocab.sessionDone')}</h2>
        <p className="muted">
          {cards.length} {t('vocab.cardsReviewed')}
        </p>
        <div style={{ marginTop: 'var(--space-4)' }}>
          <Button onClick={onDone}>{t('common.continue')}</Button>
        </div>
      </div>
    );
  }

  const card = cards[index]!;

  const submitGrade = async (quality: number) => {
    try {
      await grade.mutateAsync({ word_id: card.word_id, quality });
    } catch {
      /* xatoni yutamiz — sessiyani to'xtatmaymiz */
    }
    setFlipped(false);
    setIndex((i) => i + 1);
  };

  return (
    <div className={styles.session}>
      <div className={styles.progress}>
        <ProgressBar value={index} max={cards.length} />
        <div className="small muted text-center" style={{ marginTop: 6 }}>
          {index + 1} / {cards.length}
        </div>
      </div>

      <Flashcard card={card} flipped={flipped} onFlip={() => setFlipped((v) => !v)} />

      {flipped ? (
        <div className={styles.grades}>
          {REVIEW_GRADES.map((g) => (
            <button
              key={g.quality}
              className={styles.gradeBtn}
              style={{ background: g.color }}
              onClick={() => submitGrade(g.quality)}
              disabled={grade.isPending}
            >
              {t(g.labelKey)}
            </button>
          ))}
        </div>
      ) : (
        <Button block size="lg" onClick={() => setFlipped(true)}>
          {t('vocab.showAnswer')}
        </Button>
      )}
    </div>
  );
}
