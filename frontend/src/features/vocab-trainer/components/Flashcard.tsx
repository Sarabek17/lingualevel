import { useMediaBlob } from '@/shared/hooks/useMediaBlob';
import type { ReviewCard } from '@/shared/api/types';
import { t } from '@/app/i18n';
import styles from './vocab.module.css';

interface FlashcardProps {
  card: ReviewCard;
  flipped: boolean;
  onFlip: () => void;
}

export function Flashcard({ card, flipped, onFlip }: FlashcardProps) {
  const { url } = useMediaBlob(card.audio_media_id);

  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (url) {
      const audio = new Audio(url);
      void audio.play();
    }
  };

  return (
    <div className={styles.card} onClick={onFlip} role="button" aria-label={t('vocab.flip')}>
      <div className={`${styles.inner} ${flipped ? styles.flipped : ''}`}>
        {/* Old — term */}
        <div className={styles.face}>
          <div className={styles.term}>{card.term}</div>
          {card.transcription && <div className={styles.transcription}>{card.transcription}</div>}
          {card.audio_media_id && (
            <button className={styles.audioBtn} onClick={playAudio} aria-label={t('vocab.playAudio')}>
              🔊
            </button>
          )}
          <div className={styles.hint}>{t('vocab.showAnswer')} ↻</div>
        </div>

        {/* Orqa — translation */}
        <div className={`${styles.face} ${styles.back}`}>
          <div className={styles.translation}>{card.translation}</div>
          {card.example && <div className={styles.example}>“{card.example}”</div>}
        </div>
      </div>
    </div>
  );
}
